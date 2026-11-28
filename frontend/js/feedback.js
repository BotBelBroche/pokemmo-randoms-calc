/* =========================================================
   BETA FEEDBACK
   Modal that lets testers report bugs / wrong numbers / ideas.
   The site has no server: a report opens as a pre-filled GitHub issue
   (window.GITHUB_REPO) or opens window.FEEDBACK_FALLBACK_URL
   (Discord / Google Form) with the report copied to the clipboard.

   Team Preview screenshots (category "team-preview") are different: when
   window.INBOX_RELAY_URL is set they are sent PRIVATELY to the owner's inbox
   (Cloudflare Worker -> private GitHub repo -> automatic OCR -> admin review).
   Nothing is published and no GitHub account is needed. If the relay is not set
   or is down, the old GitHub-issue flow is used.
   ========================================================= */
(function () {
    "use strict";

    const META = window.APP_META || { version: "dev", build: "" };
    const MAX_MESSAGE = 2000;
    const MIN_MESSAGE = 10;
    const MAX_SCREENSHOTS = 5;
    const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;
    const CATEGORIES = [
        { value: "wrong-damage", label: "Wrong damage / calculation" },
        { value: "bug", label: "Bug / something is broken" },
        { value: "missing", label: "Missing Pokémon, move, item or ability" },
        { value: "suggestion", label: "Suggestion / new feature" },
        { value: "design", label: "Design / readability" },
        { value: "team-preview", label: "In-game Team Preview submission" },
        { value: "other", label: "Other" }
    ];

    // Remember the last few JS errors so they can be attached to a report.
    const recentErrors = [];
    window.addEventListener("error", (event) => {
        recentErrors.push(`${event.message} @ ${(event.filename || "").split("/").pop()}:${event.lineno}`);
        if (recentErrors.length > 3) recentErrors.shift();
    });
    window.addEventListener("unhandledrejection", (event) => {
        recentErrors.push(`Promise: ${String(event.reason && event.reason.message || event.reason).slice(0, 200)}`);
        if (recentErrors.length > 3) recentErrors.shift();
    });

    function collectCalculatorState() {
        const state = {};

        try {
            if (typeof getCalculatorStateFieldIds === "function" && typeof getCalculatorFieldValue === "function") {
                getCalculatorStateFieldIds().forEach((id) => {
                    const value = getCalculatorFieldValue(id);
                    if (value !== "" && value !== false && value !== null && value !== undefined) {
                        state[id] = value;
                    }
                });
            }
        } catch (error) {
            state._error = "could not read calculator state";
        }

        return state;
    }

    function buildContext(includeCalc) {
        const context = {
            version: META.version,
            build: META.build,
            page: window.location.pathname,
            viewport: `${window.innerWidth}x${window.innerHeight}`,
            language: navigator.language,
            userAgent: navigator.userAgent.slice(0, 250),
            recentErrors: recentErrors.slice()
        };

        if (includeCalc) {
            context.calculator = collectCalculatorState();
        }

        return context;
    }

    function el(tag, attrs = {}, children = []) {
        const node = document.createElement(tag);
        Object.entries(attrs).forEach(([key, value]) => {
            if (key === "class") node.className = value;
            else if (key === "text") node.textContent = value;
            else node.setAttribute(key, value);
        });
        children.forEach((child) => node.appendChild(child));
        return node;
    }

    let overlay = null;
    let lastFocus = null;

    function buildModal() {
        const select = el("select", { id: "fb-category", class: "form-select" });
        CATEGORIES.forEach((c) => select.appendChild(el("option", { value: c.value, text: c.label })));

        const message = el("textarea", {
            id: "fb-message",
            class: "form-control fb-textarea",
            rows: "6",
            maxlength: String(MAX_MESSAGE),
            placeholder: "What happened? What did you expect? Include the Pokémon / moves if it is a wrong number."
        });

        select.addEventListener("change", refreshCategoryUi);
        const counter = el("div", { class: "fb-counter", id: "fb-counter", text: `0 / ${MAX_MESSAGE}` });
        const screenshots = el("input", {
            id: "fb-screenshots", type: "file", accept: "image/*", multiple: "multiple",
            class: "form-control fb-file-input"
        });
        const screenshotHelp = el("p", {
            class: "fb-file-help",
            text: "Choose the real screenshot you took in PokéMMO (Team Preview). We will prepare it for the GitHub submission; if clipboard image upload is unavailable, the screenshot will download so you can attach it."
        });
        const screenshotList = el("div", { id: "fb-screenshot-list", class: "fb-file-list" });
        screenshots.addEventListener("change", () => {
            const files = Array.from(screenshots.files || []);
            const invalid = files.find((file) => !file.type.startsWith("image/") || file.size > MAX_SCREENSHOT_BYTES);
            if (files.length > MAX_SCREENSHOTS || invalid) {
                screenshots.value = "";
                screenshotList.textContent = "Choose up to 5 image files, each no larger than 5 MB.";
                return;
            }
            screenshotList.textContent = files.length ? files.map((file) => `${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)`).join(" · ") : "No screenshots selected.";
        });
        message.addEventListener("input", () => {
            counter.textContent = `${message.value.length} / ${MAX_MESSAGE}`;
            if (message.value.trim().length >= MIN_MESSAGE) setStatus("", "");
        });

        const contact = el("input", {
            id: "fb-contact",
            class: "form-control pokemon-input",
            maxlength: "100",
            placeholder: "Optional: Discord or e-mail if you want a reply",
            autocomplete: "off"
        });

        // Honeypot: real people never see/fill this field, simple bots do.
        const honeypot = el("input", {
            id: "fb-website",
            name: "website",
            class: "fb-honeypot",
            tabindex: "-1",
            autocomplete: "off",
            "aria-hidden": "true"
        });

        const attach = el("input", { id: "fb-attach", type: "checkbox", class: "form-check-input" });
        attach.checked = true;
        const attachLabel = el("label", { class: "check-line fb-attach", for: "fb-attach" }, [
            attach,
            el("span", { text: "Attach my current calculation (Pokémon, moves, field) to help reproduce it" })
        ]);

        const status = el("div", { id: "fb-status", class: "fb-status", role: "status", "aria-live": "polite" });

        const cancel = el("button", { type: "button", class: "mini-action-button", text: "Cancel" });
        const submit = el("button", { type: "submit", class: "mini-action-button fb-submit", id: "fb-submit", text: "Send feedback" });

        const form = el("form", { class: "fb-form", novalidate: "" }, [
            el("label", { for: "fb-category", text: "What is it about?" }),
            select,
            el("label", { for: "fb-message", text: "Details" }),
            message,
            counter,
            el("label", { for: "fb-screenshots", text: "Screenshots (optional)" }),
            screenshots, screenshotHelp, screenshotList,
            el("label", { for: "fb-contact", text: "Contact (optional)" }),
            contact,
            honeypot,
            attachLabel,
            status,
            el("div", { class: "fb-actions" }, [cancel, submit])
        ]);

        const closeButton = el("button", { type: "button", class: "fb-close", "aria-label": "Close", text: "×" });

        const dialog = el("div", {
            class: "fb-dialog",
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "fb-title"
        }, [
            el("div", { class: "fb-header" }, [
                el("h2", { id: "fb-title", text: "Send feedback" }),
                closeButton
            ]),
            el("p", { class: "fb-intro", text: `Beta ${META.version}. Thanks for testing! Wrong numbers are the most useful reports.` }),
            form
        ]);

        const root = el("div", { class: "fb-overlay", id: "feedback-overlay" }, [dialog]);

        closeButton.addEventListener("click", closeModal);
        cancel.addEventListener("click", closeModal);
        root.addEventListener("mousedown", (event) => {
            if (event.target === root) closeModal();
        });
        form.addEventListener("submit", handleSubmit);

        return root;
    }

    function openModal(preset = {}) {
        if (!overlay) {
            overlay = buildModal();
            document.body.appendChild(overlay);
        }

        lastFocus = document.activeElement;
        overlay.classList.add("is-open");
        document.body.classList.add("fb-no-scroll");

        if (preset.category) document.getElementById("fb-category").value = preset.category;
        refreshCategoryUi();
        setStatus("", "");
        document.getElementById("fb-submit").disabled = false;
        document.getElementById("fb-message").focus();
    }

    function closeModal() {
        if (!overlay) return;
        overlay.classList.remove("is-open");
        document.body.classList.remove("fb-no-scroll");
        if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    }

    function setStatus(text, kind) {
        const status = document.getElementById("fb-status");
        if (!status) return;
        status.textContent = text;
        status.className = `fb-status ${kind ? `fb-status-${kind}` : ""}`;
    }

    function formatReportText(payload) {
        return [
            `[PokéMMO Randoms Calc ${META.version}] ${payload.category}`,
            payload.message,
            payload.contact ? `Contact: ${payload.contact}` : "",
            "",
            "--- context ---",
            JSON.stringify(payload.context),
            payload.screenshotNames && payload.screenshotNames.length ? `Player-provided in-game screenshot(s): ${payload.screenshotNames.join(", ")}` : "No screenshots attached."
        ].filter((line, index) => line !== "" || index > 1).join("\n");
    }

    async function copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (error) {
            return false;
        }
    }

    // The site is static (GitHub Pages), so there is no server to receive feedback. Free channels:
    //  - window.FEEDBACK_GITHUB_REPO = "user/repo": opens a pre-filled GitHub issue
    //  - window.FEEDBACK_FALLBACK_URL = "https://discord.gg/..." or a Google Form
    async function fileAsPng(file) {
        if (file.type === "image/png") return file;
        const bitmap = await createImageBitmap(file);
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext("2d").drawImage(bitmap, 0, 0);
        bitmap.close();
        return new Promise((resolve, reject) => {
            canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not prepare screenshot.")), "image/png");
        });
    }

    async function copyScreenshotToClipboard(file) {
        if (!navigator.clipboard || !window.ClipboardItem || !window.isSecureContext) return false;
        try {
            const png = await fileAsPng(file);
            await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
            return true;
        } catch (error) {
            console.warn("Clipboard screenshot upload unavailable:", error);
            return false;
        }
    }

    function downloadScreenshot(file) {
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = file.name || "pokemmo-team-preview.png";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
    }

    const RELAY_TYPES = ["image/png", "image/jpeg", "image/webp"];

    function relayEnabled() {
        return /^https:\/\//.test(window.INBOX_RELAY_URL || "");
    }

    async function uploadToRelay(files) {
        let sent = 0, already = 0;
        for (const file of files) {
            if (!RELAY_TYPES.includes(file.type)) throw new Error(`${file.name}: please use a PNG, JPG or WebP screenshot.`);
            const form = new FormData();
            form.append("image", file, file.name);
            let response;
            try {
                response = await fetch(window.INBOX_RELAY_URL, { method: "POST", body: form });
            } catch (error) {
                const err = new Error("Could not reach the upload service.");
                err.network = true;
                throw err;
            }
            let body = {};
            try { body = await response.json(); } catch (error) { /* ignore */ }
            if (!response.ok) {
                const err = new Error(body.error || `Upload failed (${response.status}).`);
                err.network = response.status >= 500;
                throw err;
            }
            if (body.duplicate) already += 1; else sent += 1;
        }
        return { sent, already };
    }

    async function sendTeamPreviewPrivately(files) {
        setStatus("Uploading…", "");
        try {
            const { sent, already } = await uploadToRelay(files);
            const parts = [];
            if (sent) parts.push(`${sent} screenshot${sent > 1 ? "s were" : " was"} sent`);
            if (already) parts.push(`${already} had already been received`);
            setStatus(`Thank you! ${parts.join(" and ")}. Only the site owner can see it, and any set is checked by hand before it is added.`, "success");
            document.getElementById("fb-screenshots").value = "";
            document.getElementById("fb-screenshot-list").textContent = "";
            return true;
        } catch (error) {
            if (error.network && (window.FEEDBACK_GITHUB_REPO || window.GITHUB_REPO)) return false;   // old flow as a fallback
            setStatus(error.message, "error");
            return true;                                                                              // handled: do not fall back
        }
    }

    function refreshCategoryUi() {
        const category = document.getElementById("fb-category").value;
        const privateMode = category === "team-preview" && relayEnabled();
        const help = document.querySelector(".fb-file-help");
        const submit = document.getElementById("fb-submit");
        const messageLabel = document.querySelector('label[for="fb-message"]');
        if (help) {
            help.textContent = privateMode
                ? "Choose the real full-size screenshot of your Team Preview (PNG, JPG or WebP, up to 5 MB each). It is sent privately; the sets are read automatically and checked by the owner before they are added."
                : "Choose the real screenshot you took in PokéMMO (Team Preview). We will prepare it for the GitHub submission; if clipboard image upload is unavailable, the screenshot will download so you can attach it.";
        }
        if (submit) submit.textContent = privateMode ? "Send screenshot privately" : "Send feedback";
        if (messageLabel) messageLabel.textContent = privateMode ? "Notes (optional)" : "Details";
    }

    async function sendFeedback(payload) {
        const text = formatReportText(payload);
        const repo = window.FEEDBACK_GITHUB_REPO || window.GITHUB_REPO;
        const fallbackUrl = window.FEEDBACK_FALLBACK_URL;
        const screenshots = payload.screenshots || [];

        // Open the issue window immediately during the submit gesture; start image clipboard
        // preparation before any other await so popup/clipboard permissions are less likely to expire.
        const issueWindow = repo ? window.open("about:blank", "_blank") : null;
        if (repo && !issueWindow) {
            setStatus("Allow pop-ups for this site, then send the feedback again.", "error");
            return false;
        }
        if (issueWindow) issueWindow.document.write("<title>Preparing feedback…</title><p style='font:16px Arial;padding:24px'>Preparing your feedback and screenshot…</p>");
        const screenshotPromise = screenshots.length ? copyScreenshotToClipboard(screenshots[0]) : Promise.resolve(false);
        const copied = screenshots.length ? false : await copyToClipboard(text);

        if (repo) {
            let screenshotCopied = false;
            if (screenshots.length) screenshotCopied = await screenshotPromise;
            if (screenshots.length && !screenshotCopied) screenshots.forEach(downloadScreenshot);
            if (screenshotCopied) screenshots.slice(1).forEach(downloadScreenshot);

            const screenshotInstruction = !screenshots.length
                ? "No screenshot attached."
                : screenshotCopied
                    ? (screenshots.length > 1
                        ? "The first real in-game screenshot is copied to your clipboard. Paste it into this issue (Ctrl+V / Cmd+V); the remaining selected images were downloaded and must also be attached."
                        : "The real in-game Team Preview screenshot is copied to your clipboard. Paste it into this issue (Ctrl+V / Cmd+V) before submitting.")
                    : "The screenshot file(s) were downloaded. Attach them to this issue before submitting.";
            const body = [
                text,
                "",
                "--- screenshot upload ---",
                screenshotInstruction,
                screenshots.length > 1 ? `Selected files: ${screenshots.map((file) => file.name).join(", ")}` : ""
            ].filter(Boolean).join("\n").slice(0, 5500);
            const title = `[${payload.category}] ${payload.message.slice(0, 70).replace(/\s+/g, " ")}`;
            const url = `https://github.com/${repo}/issues/new?labels=${encodeURIComponent(payload.category === "team-preview" ? "team-preview-submission" : "beta-feedback")}&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
            issueWindow.location.href = url;
            setStatus(
                screenshots.length
                    ? (screenshotCopied
                        ? "GitHub opened. Paste your in-game screenshot into the issue (Ctrl+V / Cmd+V), then submit it."
                        : "GitHub opened and your screenshot was downloaded. Attach it to the issue, then submit.")
                    : "GitHub opened with your report filled in. Submit the issue there.",
                "success"
            );
            return true;
        }

        if (fallbackUrl) {
            if (screenshots.length) {
                const screenshotCopied = await screenshotPromise;
                if (!screenshotCopied) screenshots.forEach(downloadScreenshot);
            }
            window.open(fallbackUrl, "_blank", "noopener");
            setStatus(copied ? "Your report was copied. Paste it in the page that just opened." : "Please paste your report in the page that just opened.", "success");
            return true;
        }

        if (screenshots.length) {
            const screenshotCopied = await screenshotPromise;
            if (!screenshotCopied) screenshots.forEach(downloadScreenshot);
        }
        setStatus(copied ? "No feedback channel is configured. Your report was copied; send it to the site owner." : "No feedback channel is configured. Please send your report to the site owner.", "error");
        return false;
    }

    async function handleSubmit(event) {
        event.preventDefault();

        const message = document.getElementById("fb-message").value.trim();
        const submit = document.getElementById("fb-submit");

        const chosenCategory = document.getElementById("fb-category").value;
        if (chosenCategory === "team-preview" && relayEnabled()) {
            const files = Array.from(document.getElementById("fb-screenshots").files || []);
            if (!files.length) {
                setStatus("Please select the screenshot you took in the in-game Team Preview first.", "error");
                document.getElementById("fb-screenshots").focus();
                return;
            }
            if (document.getElementById("fb-website").value) { setStatus("Thank you!", "success"); return; }   // honeypot
            submit.disabled = true;
            const handled = await sendTeamPreviewPrivately(files);
            submit.disabled = false;
            if (handled) return;
            setStatus("The private upload service is not reachable right now; using the GitHub issue instead.", "");
        } else if (message.length < MIN_MESSAGE) {
            setStatus(`Please write at least ${MIN_MESSAGE} characters so we can understand it.`, "error");
            document.getElementById("fb-message").focus();
            return;
        }
        if (message.length < MIN_MESSAGE) {
            setStatus(`Please write at least ${MIN_MESSAGE} characters so we can understand it.`, "error");
            document.getElementById("fb-message").focus();
            return;
        }

        const selectedScreenshots = Array.from(document.getElementById("fb-screenshots").files || []);
        const category = document.getElementById("fb-category").value;
        if (category === "team-preview" && !selectedScreenshots.length) {
            setStatus("Please select the screenshot you took in the in-game Team Preview first.", "error");
            document.getElementById("fb-screenshots").focus();
            return;
        }

        const payload = {
            category: category,
            message,
            contact: document.getElementById("fb-contact").value.trim(),
            website: document.getElementById("fb-website").value,
            context: buildContext(document.getElementById("fb-attach").checked),
            screenshots: selectedScreenshots,
            screenshotNames: Array.from(document.getElementById("fb-screenshots").files || []).map((file) => file.name)
        };

        submit.disabled = true;
        await sendFeedback(payload);
        submit.disabled = false;
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && overlay && overlay.classList.contains("is-open")) {
            closeModal();
        }
    });

    function init() {
        const versionLabel = document.getElementById("app-version");
        if (versionLabel) versionLabel.textContent = `v${META.version}`;

        const teamPreviewButton = document.getElementById("send-sets-button");
        if (teamPreviewButton) {
            teamPreviewButton.textContent = "📷 Send Team Preview";
            teamPreviewButton.setAttribute("aria-label", "Send an in-game Team Preview screenshot");
            teamPreviewButton.addEventListener("click", () => openModal({ category: "team-preview" }));
        }

        ["open-feedback-button", "open-feedback-footer"].forEach((id) => {
            const button = document.getElementById(id);
            if (button) button.addEventListener("click", () => openModal());
        });
    }

    window.openFeedbackModal = openModal;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
