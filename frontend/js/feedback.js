/* =========================================================
   BETA FEEDBACK
   Modal that lets testers report bugs / wrong numbers / ideas.
   The site has no server: a report opens as a pre-filled GitHub issue
   (window.GITHUB_REPO) or opens window.FEEDBACK_FALLBACK_URL
   (Discord / Google Form) with the report copied to the clipboard.
   ========================================================= */
(function () {
    "use strict";

    const META = window.APP_META || { version: "dev", build: "" };
    const MAX_MESSAGE = 2000;
    const MIN_MESSAGE = 10;
    const CATEGORIES = [
        { value: "wrong-damage", label: "Wrong damage / calculation" },
        { value: "bug", label: "Bug / something is broken" },
        { value: "missing", label: "Missing Pokémon, move, item or ability" },
        { value: "suggestion", label: "Suggestion / new feature" },
        { value: "design", label: "Design / readability" },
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

        const counter = el("div", { class: "fb-counter", id: "fb-counter", text: `0 / ${MAX_MESSAGE}` });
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
            JSON.stringify(payload.context)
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
    async function sendFeedback(payload) {
        const text = formatReportText(payload);
        const copied = await copyToClipboard(text);
        const repo = window.FEEDBACK_GITHUB_REPO || window.GITHUB_REPO;
        const fallbackUrl = window.FEEDBACK_FALLBACK_URL;

        if (repo) {
            const title = `[${payload.category}] ${payload.message.slice(0, 70).replace(/\s+/g, " ")}`;
            const body = text.slice(0, 5500);
            const url = `https://github.com/${repo}/issues/new?labels=${encodeURIComponent("beta-feedback")}&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
            window.open(url, "_blank", "noopener");
            setStatus("GitHub opened with your report filled in. Press “Submit new issue” there to send it.", "success");
            return true;
        }

        if (fallbackUrl) {
            window.open(fallbackUrl, "_blank", "noopener");
            setStatus(
                copied
                    ? "Your report was copied. Paste it in the page that just opened."
                    : "Please copy your text and paste it in the page that just opened.",
                "success"
            );
            return true;
        }

        setStatus(
            copied
                ? "No feedback channel is configured. Your report was copied to the clipboard; please send it to the site owner."
                : "No feedback channel is configured. Please copy your text and send it to the site owner.",
            "error"
        );
        return false;
    }

    async function handleSubmit(event) {
        event.preventDefault();

        const message = document.getElementById("fb-message").value.trim();
        const submit = document.getElementById("fb-submit");

        if (message.length < MIN_MESSAGE) {
            setStatus(`Please write at least ${MIN_MESSAGE} characters so we can understand it.`, "error");
            document.getElementById("fb-message").focus();
            return;
        }

        const payload = {
            category: document.getElementById("fb-category").value,
            message,
            contact: document.getElementById("fb-contact").value.trim(),
            website: document.getElementById("fb-website").value,
            context: buildContext(document.getElementById("fb-attach").checked)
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
