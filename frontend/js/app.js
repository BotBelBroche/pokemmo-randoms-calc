/* =========================================================
   SECTION: GLOBAL STATE + DATA CONFIG
   ========================================================= */

let allPokemonData = [];
let allMovesData = [];
let allItemsData = [];
let allRandomSetsData = [];

let movesByName = new Map();
let setOptionsByLabel = new Map();
let setOptionsById = new Map();
let selectedSetIdentityBySide = {
    left: null,
    right: null
};

// The site is 100% static (GitHub Pages): every file lives under frontend/data/.
// frontend/data/sets.json is the ONLY file the owner edits (through the private admin app).
const DATA_FILES = {
    pokemon: "data/pokemon.json",
    moves: "data/moves.json",
    items: "data/items.json",
    sets: "data/sets.json"
};

const PRIORITY_MOVES = {
    "fake-out": 3,
    "extreme-speed": 2,
    "mach-punch": 1,
    "bullet-punch": 1,
    "ice-shard": 1,
    "aqua-jet": 1,
    "quick-attack": 1,
    "vacuum-wave": 1,
    "shadow-sneak": 1,
    "sucker-punch": 1
};

const CONTACT_MOVES = new Set([
    "close-combat", "flare-blitz", "brave-bird", "u-turn", "volt-tackle",
    "drain-punch", "mach-punch", "bullet-punch", "ice-punch", "fire-punch",
    "thunder-punch", "play-rough", "waterfall", "crunch", "bite",
    "poison-jab", "iron-head", "shadow-claw", "x-scissor", "leaf-blade",
    "dragon-claw", "return", "frustration"
]);

const PUNCH_MOVES = new Set([
    "fire-punch", "ice-punch", "thunder-punch", "drain-punch",
    "mach-punch", "bullet-punch", "focus-punch"
]);

const BITE_MOVES = new Set([
    "bite", "crunch", "ice-fang", "fire-fang", "thunder-fang", "psychic-fangs"
]);

const RECOIL_MOVES = new Map([
    ["flare-blitz", 1 / 3],
    ["brave-bird", 1 / 3],
    ["double-edge", 1 / 3],
    ["volt-tackle", 1 / 3],
    ["wood-hammer", 1 / 3],
    ["wild-charge", 1 / 4],
    ["head-smash", 1 / 2]
]);

const DRAIN_MOVES = new Map([
    ["drain-punch", 0.5],
    ["giga-drain", 0.5],
    ["leech-life", 0.5],
    ["horn-leech", 0.5]
]);

const MULTI_HIT_MOVES = new Set([
    "bullet-seed", "icicle-spear", "rock-blast", "tail-slap", "pin-missile"
]);

const HIDDEN_POWER_TYPES = [
    "bug", "dark", "dragon", "electric", "fighting", "fire", "flying", "ghost",
    "grass", "ground", "ice", "poison", "psychic", "rock", "steel", "water"
];

const FIXED_POWER_MOVES = {
    "return": 102,
    "frustration": 102,
    "hidden-power": 60
};

HIDDEN_POWER_TYPES.forEach((type) => { FIXED_POWER_MOVES[`hidden-power-${type}`] = 60; });

const STAGE_MULTIPLIERS = {
    "-6": 2 / 8,
    "-5": 2 / 7,
    "-4": 2 / 6,
    "-3": 2 / 5,
    "-2": 2 / 4,
    "-1": 2 / 3,
    "0": 1,
    "1": 3 / 2,
    "2": 4 / 2,
    "3": 5 / 2,
    "4": 6 / 2,
    "5": 7 / 2,
    "6": 8 / 2
};

// Critical hit damage multiplier. PokéMMO follows the modern mechanics: 1.5 (it was 2.0 in Gen 5 and earlier).
const CRIT_MULTIPLIER = 1.5;
const SNIPER_CRIT_BONUS = 1.5;

// Type-resist berries: halve super-effective damage of that type (Chilan halves Normal regardless).
const RESIST_BERRIES = {
    "chople-berry": "fighting", "occa-berry": "fire", "passho-berry": "water",
    "wacan-berry": "electric", "rindo-berry": "grass", "yache-berry": "ice",
    "shuca-berry": "ground", "coba-berry": "flying", "payapa-berry": "psychic",
    "tanga-berry": "bug", "charti-berry": "rock", "kasib-berry": "ghost",
    "haban-berry": "dragon", "colbur-berry": "dark", "babiri-berry": "steel",
    "chilan-berry": "normal"
};

const TYPE_BOOST_ITEMS = {
    "charcoal": "fire",
    "mystic-water": "water",
    "magnet": "electric",
    "never-melt-ice": "ice",
    "black-belt": "fighting",
    "miracle-seed": "grass",
    "poison-barb": "poison",
    "soft-sand": "ground",
    "sharp-beak": "flying",
    "twisted-spoon": "psychic",
    "silver-powder": "bug",
    "hard-stone": "rock",
    "spell-tag": "ghost",
    "dragon-fang": "dragon",
    "blackglasses": "dark",
    "metal-coat": "steel",
    "silk-scarf": "normal"
};


const PLATE_BOOST_ITEMS = {
    "flame-plate": "fire",
    "splash-plate": "water",
    "zap-plate": "electric",
    "meadow-plate": "grass",
    "icicle-plate": "ice",
    "fist-plate": "fighting",
    "toxic-plate": "poison",
    "earth-plate": "ground",
    "sky-plate": "flying",
    "mind-plate": "psychic",
    "insect-plate": "bug",
    "stone-plate": "rock",
    "spooky-plate": "ghost",
    "draco-plate": "dragon",
    "dread-plate": "dark",
    "iron-plate": "steel"
};

const GEM_BOOST_ITEMS = {
    "normal-gem": "normal",
    "fire-gem": "fire",
    "water-gem": "water",
    "electric-gem": "electric",
    "grass-gem": "grass",
    "ice-gem": "ice",
    "fighting-gem": "fighting",
    "poison-gem": "poison",
    "ground-gem": "ground",
    "flying-gem": "flying",
    "psychic-gem": "psychic",
    "bug-gem": "bug",
    "rock-gem": "rock",
    "ghost-gem": "ghost",
    "dragon-gem": "dragon",
    "dark-gem": "dark",
    "steel-gem": "steel"
};

const EXTRA_TYPE_BOOST_ITEMS = {
    "sea-incense": "water",
    "wave-incense": "water",
    "rose-incense": "grass",
    "odd-incense": "psychic",
    "rock-incense": "rock"
};

function formatDisplayName(text) {
    if (!text) return "";

    return String(text)
        .split("-")
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function normalizeText(text) {
    if (!text) return "";

    return String(text)
        .trim()
        .toLowerCase()
        .replaceAll(" ", "-");
}

function getItemDataName(item) {
    if (!item) return "";

    if (typeof item === "string") {
        return item;
    }

    return item.name || item.identifier || item.value || "";
}


function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function normalizeLevelValue(value) {
    const level = Number(value);

    if (Number.isNaN(level)) {
        return 100;
    }

    return clamp(Math.floor(level), 1, 100);
}

function normalizePercentValue(value, fallback = 100) {
    if (value === "" || value === null || value === undefined) {
        return fallback;
    }

    const normalizedValue = String(value).replace(",", ".");
    const percent = Number(normalizedValue);

    if (Number.isNaN(percent)) {
        return fallback;
    }

    return clamp(percent, 0, 100);
}



/*
==================================================
SECTION: RANDOMS FIXED SPREAD
==================================================
PokeMMO Randoms uses a neutral nature with fixed IVs/EVs.
Keep these values centralized so future changes are easy.
*/

const RANDOMS_IV = 31;
const RANDOMS_EV = 85;

function calculateRandomsStat(baseStat, level) {
    return calculateStat(baseStat, RANDOMS_IV, RANDOMS_EV, level);
}

function calculateRandomsHP(baseHp, level) {
    return calculateHP(baseHp, RANDOMS_IV, RANDOMS_EV, level);
}


async function fetchWithTimeout(url, options = {}, timeoutMs = 20000) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
        return await fetch(url, {
            ...options,
            cache: "no-cache",
            signal: controller.signal
        });
    }
    finally {
        clearTimeout(timeout);
    }
}


async function fetchJsonWithRetry(endpoint, options = {}) {
    const {
        retries = 6,
        delayMs = 1500,
        required = true
    } = options;

    let lastError = null;

    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            return await fetchJson(endpoint);
        }
        catch (error) {
            lastError = error;
            console.warn(`Failed to load ${endpoint}. Attempt ${attempt}/${retries}`, error);

            if (attempt < retries) {
                await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
            }
        }
    }

    if (required) {
        throw lastError;
    }

    return [];
}


// PokéMMO shows Hidden Power with its type ("Hidden Power Grass"). Every Pokémon that learns Hidden Power
// can use any of the 16 typed versions, so they are added to its move list here (in memory only).
function addTypedHiddenPowerToLearnsets() {
    if (!allPokemonData.length || !movesByName.has("hidden-power-grass")) return;

    allPokemonData.forEach((pokemon) => {
        if (!Array.isArray(pokemon.moves) || !pokemon.moves.includes("hidden-power")) return;

        HIDDEN_POWER_TYPES.forEach((type) => {
            const name = `hidden-power-${type}`;
            if (!pokemon.moves.includes(name)) pokemon.moves.push(name);
        });
    });
}


async function loadPokemonList() {
    allPokemonData = await fetchJsonWithRetry("pokemon", {
        required: true,
        retries: 5,
        delayMs: 700
    });

    addTypedHiddenPowerToLearnsets();
}


async function loadMovesData() {
    allMovesData = await fetchJsonWithRetry("moves", {
        required: true,
        retries: 5,
        delayMs: 700
    });

    movesByName = new Map(allMovesData.map(move => [move.name, move]));

    addTypedHiddenPowerToLearnsets();
}


async function loadItemList() {
    allItemsData = await fetchJsonWithRetry("items", {
        required: true,
        retries: 5,
        delayMs: 700
    });

    const datalist = document.getElementById("item-list");

    if (!datalist) return;

    datalist.innerHTML = "";

    allItemsData.forEach(item => {
        const itemName = getItemDataName(item);

        if (!itemName) return;

        const option = document.createElement("option");
        option.value = formatDisplayName(itemName);
        datalist.appendChild(option);
    });
}


async function loadRandomSetsData() {
    try {
        allRandomSetsData = await fetchJsonWithRetry("sets", {
            required: false,
            retries: 3,
            delayMs: 700
        });
    }
    catch (error) {
        console.warn("Sets unavailable. Continuing with manual Pokémon only.", error);
        allRandomSetsData = [];
        showGlobalWarning("Sets could not be loaded. Manual calculator is available.");
    }

    buildPokemonSetList();
}

async function fetchJson(name) {
    const path = DATA_FILES[name];

    if (!path) {
        return [];
    }

    // "no-cache" = always revalidate: players get new sets right after you publish them,
    // while unchanged files (pokemon.json is 2.5 MB) are answered with a tiny 304.
    const response = await fetchWithTimeout(path, { cache: "no-cache" });

    if (!response.ok) {
        throw new Error(`Failed to load ${path}: ${response.status}`);
    }

    return response.json();
}


/* =========================================================
   SECTION: MAIN CALCULATOR SET VALIDATION
   Validates saved sets before they appear in the main selector.
   ========================================================= */

function showGlobalWarning(message) {
    let warning = document.getElementById("global-warning");

    if (!warning) {
        warning = document.createElement("div");
        warning.id = "global-warning";
        warning.className = "global-warning";
        document.querySelector(".calc-wrapper")?.prepend(warning);
    }

    warning.textContent = message;
    warning.classList.remove("d-none");
}

function clearGlobalWarning() {
    const warning = document.getElementById("global-warning");

    if (!warning) return;

    warning.textContent = "";
    warning.classList.add("d-none");
}


function getMoveArrayFromSet(set) {
    return (set.moves || [
        set.move1,
        set.move2,
        set.move3,
        set.move4
    ])
        .map(normalizeText)
        .filter(Boolean);
}

function normalizeSetName(name) {
    return String(name || "")
        .trim()
        .slice(0, 32);
}

function getPokemonByName(name) {
    const normalizedName = normalizeText(name);

    return allPokemonData.find((pokemon) => pokemon.name === normalizedName);
}

function getValidMoveSetIdentity(moves) {
    return (moves || [])
        .map(normalizeText)
        .filter(Boolean)
        .sort()
        .join("|");
}

function getSavedSetIdentity(set) {
    return [
        normalizeText(set.pokemon),
        normalizeText(set.item),
        normalizeText(set.ability),
        getValidMoveSetIdentity(getMoveArrayFromSet(set))
    ].join("::");
}

function validateSavedRandomSet(set) {
    if (!set || !set.pokemon) {
        return { valid: false, reason: "Missing Pokémon." };
    }

    const pokemon = getPokemonByName(set.pokemon);

    if (!pokemon) {
        return { valid: false, reason: `Unknown Pokémon: ${set.pokemon}` };
    }

    if (!normalizeText(set.item)) {
        return { valid: false, reason: `Missing item for ${formatDisplayName(set.pokemon)}.` };
    }

    if (!normalizeText(set.ability)) {
        return { valid: false, reason: `Missing ability for ${formatDisplayName(set.pokemon)}.` };
    }

    const validAbilities = new Set((pokemon.abilities || []).map(normalizeText));

    if (!validAbilities.has(normalizeText(set.ability))) {
        return {
            valid: false,
            reason: `Invalid ability for ${formatDisplayName(set.pokemon)}: ${formatDisplayName(set.ability)}`
        };
    }

    const moves = getMoveArrayFromSet(set);

    if (moves.length !== 4) {
        return {
            valid: false,
            reason: `Set must have exactly 4 moves: ${formatDisplayName(set.pokemon)}`
        };
    }

    if (new Set(moves).size !== moves.length) {
        return {
            valid: false,
            reason: `Duplicate move inside set: ${buildSetDisplayName(set)}`
        };
    }

    const validMoves = new Set((pokemon.moves || []).map(normalizeText));
    const invalidMove = moves.find((move) => !validMoves.has(move));

    if (invalidMove) {
        return {
            valid: false,
            reason: `Invalid move for ${formatDisplayName(set.pokemon)}: ${formatDisplayName(invalidMove)}`
        };
    }

    return { valid: true };
}

function getCleanRandomSets() {
    const setsByIdentity = new Map();

    allRandomSetsData.forEach((set) => {
        const validation = validateSavedRandomSet(set);

        if (!validation.valid) {
            console.warn("Skipping invalid randoms set:", validation.reason, set);
            return;
        }

        const normalizedSet = {
            ...set,
            pokemon: normalizeText(set.pokemon),
            item: normalizeText(set.item),
            ability: normalizeText(set.ability),
            name: normalizeSetName(set.name || set.setName || ""),
            moves: getMoveArrayFromSet(set)
        };

        const identity = getSavedSetIdentity(normalizedSet);
        const existingSet = setsByIdentity.get(identity);

        if (!existingSet) {
            setsByIdentity.set(identity, normalizedSet);
            return;
        }
    });

    return [...setsByIdentity.values()];
}

function showFieldWarning(side, message) {
    const output = document.getElementById(`${side}-damage-info`);

    if (!output) return;

    output.innerHTML = `
        <div class="damage-card">
            <div class="damage-ko immune">${message}</div>
        </div>
    `;
}


function buildPokemonSetList() {
    const datalist = document.getElementById("pokemon-list");

    if (datalist) {
        datalist.innerHTML = "";
    }

    setOptionsByLabel = new Map();
    setOptionsById = new Map();

    /*
        Manual Pokémon options.
        These appear even if the Pokémon has no saved set.
    */
    allPokemonData.forEach((pokemon) => {
        const label = formatDisplayName(pokemon.name);

        if (datalist) {
            const option = document.createElement("option");
            option.value = label;
            option.label = "Manual Pokémon";
            datalist.appendChild(option);
        }

        const optionData = {
            type: "pokemon",
            pokemon: pokemon.name,
            label
        };

        setOptionsByLabel.set(normalizeText(label), optionData);
        setOptionsById.set(`pokemon:${pokemon.name}`, optionData);
    });

    /*
        Saved Randoms sets.
        Invalid or duplicated sets are skipped before reaching the UI.
        Duplicates are detected ignoring move slot order.
    */
    const cleanSets = getCleanRandomSets();

    cleanSets.forEach((set, index) => {
        const label = set.displayName || buildSetDisplayName(set);
        const optionId = `set:${set.id || index}:${getSavedSetIdentity(set)}`;

        if (datalist) {
            const option = document.createElement("option");
            option.value = label;
            option.label = "Saved Set";
            datalist.appendChild(option);
        }

        const optionData = {
            type: "set",
            set,
            label,
            id: optionId
        };

        setOptionsByLabel.set(normalizeText(label), optionData);
        setOptionsById.set(optionId, optionData);
    });
}

function buildSetDisplayName(set) {
    const pokemonName = formatDisplayName(set.pokemon);
    const itemName = set.item ? formatDisplayName(set.item) : "No Item";
    const customName = normalizeSetName(set.name || set.setName || "");

    if (customName) {
        return `${pokemonName} @ ${itemName} — ${customName}`;
    }

    return `${pokemonName} @ ${itemName}`;
}


function getPokemonSetOptions() {
    const options = [];

    getCleanRandomSets().forEach((set, index) => {
        const optionId = `set:${set.id || index}:${getSavedSetIdentity(set)}`;

        options.push({
            id: optionId,
            type: "set",
            label: set.displayName || buildSetDisplayName(set),
            pokemon: set.pokemon,
            set,
            subtitle: buildSetSubtitle(set)
        });
    });

    allPokemonData.forEach((pokemon) => {
        options.push({
            id: `pokemon:${pokemon.name}`,
            type: "pokemon",
            label: formatDisplayName(pokemon.name),
            pokemon: pokemon.name,
            subtitle: "Manual Pokémon"
        });
    });

    return options.sort((a, b) => {
        const pokemonCompare = normalizeText(a.pokemon).localeCompare(
            normalizeText(b.pokemon)
        );

        if (pokemonCompare !== 0) return pokemonCompare;

        /*
            Saved sets should appear before the manual Pokémon option.
        */
        if (a.type !== b.type) {
            return a.type === "set" ? -1 : 1;
        }

        return normalizeText(a.label).localeCompare(normalizeText(b.label));
    });
}


function buildSetSubtitle(set) {
    const item = set.item ? formatDisplayName(set.item) : "No Item";
    const ability = set.ability ? formatDisplayName(set.ability) : "No Ability";
    const setName = normalizeSetName(set.name || set.setName || "");

    const moves = getMoveArrayFromSet(set)
        .filter(Boolean)
        .map(formatDisplayName)
        .join(" / ");

    return `${setName ? `${setName} · ` : ""}${item} · ${ability}${moves ? ` · ${moves}` : ""}`;
}

function openPokemonSetDropdown(side) {
    renderPokemonSetDropdown(side);
}

function handlePokemonSearchInput(side) {
    renderPokemonSetDropdown(side);
}

function renderPokemonSetDropdown(side) {
    const input = document.getElementById(`${side}-pokemon`);
    const dropdown = document.getElementById(`${side}-set-dropdown`);

    if (!input || !dropdown) return;


    const search = normalizeText(input.value);
    const allOptions = getPokemonSetOptions();

    const filteredOptions = allOptions
        .filter((option) => {
            const pokemon = normalizeText(option.pokemon || "");
            const label = normalizeText(option.label || "");

            /*
                Search focuses on Pokémon name.
                This avoids showing Charizard just because it has Dragon Pulse.
            */
            return !search || pokemon.includes(search) || label.startsWith(search);
        })
        .slice(0, 120);

    dropdown.innerHTML = "";

    if (filteredOptions.length === 0) {
        dropdown.innerHTML = `<div class="set-empty-message">No Pokémon or set found</div>`;
        dropdown.classList.add("is-open");
        return;
    }

    filteredOptions.forEach((option) => {
        const element = document.createElement("div");
        element.className = "set-option";
        element.dataset.optionId = option.id || "";

        element.innerHTML = `
            <div>
                <div class="set-option-title"></div>
                <div class="set-option-subtitle"></div>
            </div>
        `;

        element.querySelector(".set-option-title").textContent = option.label;
        element.querySelector(".set-option-subtitle").textContent = option.subtitle || "";

        element.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();

            const optionFromMap = option.id ? setOptionsById.get(option.id) : null;

            selectPokemonSetOption(side, optionFromMap || option);
        });

        dropdown.appendChild(element);
    });

    dropdown.classList.add("is-open");
}

function selectPokemonSetOption(side, option) {
    const input = document.getElementById(`${side}-pokemon`);

    if (option?.type === "set") {
        const validation = validateSavedRandomSet(option.set);

        if (!validation.valid) {
            showFieldWarning(side, validation.reason);
        }
        else {
            applyRandomSet(side, option.set);
        }
    }
    else if (option?.type === "pokemon") {
        if (input) {
            input.value = formatDisplayName(option.pokemon);
        }

        clearSetFieldsForManualPokemon(side);

        updatePokemonPanel(side, {
            preserveAbility: false,
            preserveMoves: false,
            autoFillDefaultMoves: false
        });

        updateSelectedSetInfo(side, null);
        updateBattleCalc();
    }

    closePokemonSetDropdown(side, { clear: true });
}

function closePokemonSetDropdown(side, options = {}) {
    const dropdown = document.getElementById(`${side}-set-dropdown`);

    if (!dropdown) return;

    dropdown.classList.remove("is-open");

    if (options.clear) {
        dropdown.innerHTML = "";
    }
}

function closePokemonSetDropdowns() {
    ["left", "right"].forEach((side) => {
        closePokemonSetDropdown(side);
    });
}


function initializeBoostSelectors() {
    const boostIds = [
        "left-atk-boost", "left-def-boost", "left-spa-boost", "left-spd-boost", "left-spe-boost",
        "right-atk-boost", "right-def-boost", "right-spa-boost", "right-spd-boost", "right-spe-boost"
    ];

    boostIds.forEach(id => {
        const select = document.getElementById(id);
        select.innerHTML = "";

        for (let i = 6; i >= -6; i--) {
            const option = document.createElement("option");
            option.value = i;
            option.textContent = i > 0 ? `+${i}` : String(i);

            if (i === 0) {
                option.selected = true;
            }

            select.appendChild(option);
        }
    });
}

function initializeLevelListeners() {
    ["left", "right"].forEach(side => {
        const levelInput = document.getElementById(`${side}-level`);

        levelInput.addEventListener("input", () => {
            updatePokemonPanel(side, { preserveMoves: true, preserveAbility: true });
            updateBattleCalc({ refreshPanels: false });
        });
    });
}

function getBoostStage(side, stat) {
    const element = document.getElementById(`${side}-${stat}-boost`);

    if (!element) return 0;

    let stage = Number(element.value || 0);
    const ability = normalizeText(document.getElementById(`${side}-ability`).value);

    if (ability === "simple") {
        stage *= 2;
    }

    if (ability === "contrary") {
        stage *= -1;
    }

    return clamp(stage, -6, 6);
}

function getBoostMultiplier(side, stat) {
    return STAGE_MULTIPLIERS[String(getBoostStage(side, stat))] || 1;
}

function getBoostedStatValue(baseValue, side, statKey) {
    return Math.floor(baseValue * getBoostMultiplier(side, statKey));
}

function getBoostDisplayLabel(stage) {
    const numericStage = Number(stage || 0);

    if (numericStage > 0) {
        return `+${numericStage}`;
    }

    return String(numericStage);
}

function getBoostedStatHtml(baseValue, side, statKey) {
    const stage = getBoostStage(side, statKey);

    if (stage === 0) {
        return `<span class="stat-base-value">${baseValue}</span>`;
    }

    const boostedValue = getBoostedStatValue(baseValue, side, statKey);
    const boostClass = stage > 0 ? "is-positive" : "is-negative";

    return `
        <span class="stat-base-value">${baseValue}</span>
        <span class="stat-effective-value ${boostClass}">
            (${boostedValue})
        </span>
    `;
}

function getActiveStatBoostNotes(side, role = "") {
    const boostLabels = {
        atk: "Atk",
        def: "Def",
        spa: "SpA",
        spd: "SpD",
        spe: "Spe"
    };

    return ["atk", "def", "spa", "spd", "spe"]
        .map((statKey) => {
            const stage = getBoostStage(side, statKey);

            if (stage === 0) return "";

            const prefix = role ? `${role} ` : "";

            return `${prefix}${boostLabels[statKey]} ${getBoostDisplayLabel(stage)}`;
        })
        .filter(Boolean);
}

function getStatBoostNote(side, statKey, role = "") {
    const boostLabels = {
        atk: "Atk",
        def: "Def",
        spa: "SpA",
        spd: "SpD",
        spe: "Spe"
    };

    const stage = getBoostStage(side, statKey);

    if (stage === 0) return "";

    const prefix = role ? `${role} ` : "";

    return `${prefix}${boostLabels[statKey]} ${getBoostDisplayLabel(stage)}`;
}

function getStoredPowerBoostNotes(side) {
    return ["atk", "def", "spa", "spd", "spe"]
        .map((statKey) => {
            const stage = getBoostStage(side, statKey);

            if (stage <= 0) return "";

            return getStatBoostNote(side, statKey, "Attacker");
        })
        .filter(Boolean);
}

function getDamageRelevantStatBoostNotes(context) {
    const {
        move,
        attackerSide,
        defenderSide
    } = context;

    const notes = [];
    const moveName = normalizeText(move.name);
    const moveCategory = normalizeText(move.damage_class);

    /*
        Only show stat boosts that actually affect this specific damage calculation.
        Physical: Attacker Atk + Defender Def.
        Special: Attacker SpA + Defender SpD.
        Speed: only Electro Ball / Gyro Ball.
        Stored Power: positive attacker boosts increase BP.
    */
    if (moveCategory === "physical") {
        addUniqueNote(notes, getStatBoostNote(attackerSide, "atk", "Attacker"));
        addUniqueNote(notes, getStatBoostNote(defenderSide, "def", "Defender"));
    }

    if (moveCategory === "special") {
        addUniqueNote(notes, getStatBoostNote(attackerSide, "spa", "Attacker"));
        addUniqueNote(notes, getStatBoostNote(defenderSide, "spd", "Defender"));
    }

    if (["electro-ball", "gyro-ball"].includes(moveName)) {
        addUniqueNote(notes, getStatBoostNote(attackerSide, "spe", "Attacker"));
        addUniqueNote(notes, getStatBoostNote(defenderSide, "spe", "Defender"));
    }

    if (moveName === "stored-power") {
        getStoredPowerBoostNotes(attackerSide).forEach((note) => {
            addUniqueNote(notes, note);
        });
    }

    return notes.filter(Boolean);
}

function getWeatherDamageModifierNotes(context) {
    const {
        moveCategory,
        effectiveType,
        defender,
        defenderAbility
    } = context;

    const notes = [];
    const weather = getWeather();

    if (weather === "rain" && effectiveType === "water") {
        addUniqueNote(notes, "Rain boosts Water");
    }

    if (weather === "rain" && effectiveType === "fire") {
        addUniqueNote(notes, "Rain weakens Fire");
    }

    if (weather === "sun" && effectiveType === "fire") {
        addUniqueNote(notes, "Sun boosts Fire");
    }

    if (weather === "sun" && effectiveType === "water") {
        addUniqueNote(notes, "Sun weakens Water");
    }

    if (
        weather === "sandstorm" &&
        moveCategory === "special" &&
        defender?.types?.includes("rock")
    ) {
        addUniqueNote(notes, "Sandstorm Rock SpD boost");
    }

    if (weather === "rain" && defenderAbility === "dry-skin" && effectiveType === "water") {
        addUniqueNote(notes, "Defender Dry Skin absorbs Water");
    }

    return notes;
}

function getFieldDamageModifierNotes(context) {
    const {
        move,
        attackerSide,
        defenderSide,
        attackerAbility,
        defenderField,
        moveCategory,
        criticalHit
    } = context;

    const notes = [];
    const moveName = normalizeText(move.name);
    const attackerField = getSideField(attackerSide);
    const defenderSideField = defenderField || getSideField(defenderSide);

    if (criticalHit) {
        addUniqueNote(notes, "Critical hit active");
    }

    if (moveCategory === "physical" && defenderSideField.reflect) {
        addUniqueNote(
            notes,
            criticalHit ? "Critical hit ignores Reflect" : "Reflect active"
        );
    }

    if (moveCategory === "special" && defenderSideField.lightScreen) {
        addUniqueNote(
            notes,
            criticalHit ? "Critical hit ignores Light Screen" : "Light Screen active"
        );
    }

    if (defenderSideField.auroraVeil) {
        addUniqueNote(
            notes,
            criticalHit ? "Critical hit ignores Aurora Veil" : "Aurora Veil active"
        );
    }

    if (["electro-ball", "gyro-ball"].includes(moveName)) {
        if (attackerField.tailwind) {
            addUniqueNote(notes, "Attacker Tailwind affects Speed");
        }

        if (defenderSideField.tailwind) {
            addUniqueNote(notes, "Defender Tailwind affects Speed");
        }
    }

    if (
        attackerAbility === "wind-rider" &&
        attackerField.tailwind &&
        moveCategory === "physical"
    ) {
        addUniqueNote(notes, "Wind Rider Tailwind Atk +1");
    }

    return notes;
}

function getHazardDamageNote(hazardDamage, defenderHP) {
    if (!hazardDamage || hazardDamage <= 0 || !defenderHP) {
        return "";
    }

    const hazardPercent = hazardDamage / defenderHP * 100;

    return `Hazards: -${hazardDamage} HP (${hazardPercent.toFixed(1)}%)`;
}




function getPokemon(inputId) {
    const name = normalizeText(document.getElementById(inputId).value);
    return allPokemonData.find(pokemon => pokemon.name === name);
}

function getCurrentHpPercent(side) {
    const input = document.getElementById(`${side}-current-hp`);

    if (!input) return 100;

    /*
        While the user is typing, do not write back to the input.
        This keeps these actions possible:
        - temporarily clearing the field
        - typing 0
        - typing decimals such as 0.5 or 33.3

        The value used in calculations is still protected:
        - empty/invalid value -> 100
        - negative value -> 0
        - above 100 -> 100
    */
    return normalizePercentValue(input.value, 100);
}

function formatPercentInputValue(value) {
    const normalizedValue = normalizePercentValue(value, 100);

    if (Number.isInteger(normalizedValue)) {
        return String(normalizedValue);
    }

    return String(Number(normalizedValue.toFixed(2)));
}

function normalizeCurrentHpInput(side) {
    const input = document.getElementById(`${side}-current-hp`);

    if (!input) return;

    input.value = formatPercentInputValue(input.value);
    updateBattleCalc();
}

function initializeCurrentHpListeners() {
    ["left", "right"].forEach((side) => {
        const input = document.getElementById(`${side}-current-hp`);

        if (!input) return;

        input.addEventListener("blur", () => {
            normalizeCurrentHpInput(side);
        });
    });
}




function getStatus(side) {
    const input = document.getElementById(`${side}-status`);

    if (!input) return "healthy";

    return input.value || "healthy";
}

function getToxicCounter(side) {
    const input = document.getElementById(`${side}-toxic-counter`);

    if (!input) return 1;

    const value = Number(input.value || 1);

    return clamp(value, 1, 15);
}

function updateToxicCounterVisibility() {
    ["left", "right"].forEach((side) => {
        const status = getStatus(side);
        const row = document.getElementById(`${side}-toxic-counter-row`);

        if (!row) return;

        if (status === "badly-poisoned") {
            row.classList.add("is-visible");
        }
        else {
            row.classList.remove("is-visible");
        }
    });
}

function getMoveFromInput(inputId) {
    const moveName = normalizeText(document.getElementById(inputId).value);
    return movesByName.get(moveName);
}

function updateLeftPokemon() {
    handlePokemonSelection("left");
}

function updateRightPokemon() {
    handlePokemonSelection("right");
}

function handlePokemonSelection(side) {
    const input = document.getElementById(`${side}-pokemon`);
    const selectedValue = normalizeText(input.value);
    const selectedOption = setOptionsByLabel.get(selectedValue);

    if (selectedOption?.type === "set") {
        const validation = validateSavedRandomSet(selectedOption.set);

        if (!validation.valid) {
            showFieldWarning(side, validation.reason);
            return;
        }

        applyRandomSet(side, selectedOption.set);
        return;
    }

    if (selectedOption?.type === "pokemon") {
        input.value = formatDisplayName(selectedOption.pokemon);
    }

    /*
        Manual Pokémon must stay blank:
        - no item
        - no ability selected
        - no moves selected
    */
    clearSetFieldsForManualPokemon(side);

    updatePokemonPanel(side, {
        preserveAbility: false,
        preserveMoves: false,
        autoFillDefaultMoves: false
    });

    updateSelectedSetInfo(side, null);
    updateBattleCalc();
}

function applyRandomSet(side, set) {
    clearCalculatorFieldErrors(side);
    clearCalculatorValidationWarning(side);

    const validation = validateSavedRandomSet(set);

    if (!validation.valid) {
        showFieldWarning(side, validation.reason);
        return;
    }

    const normalizedSet = {
        ...set,
        pokemon: normalizeText(set.pokemon),
        item: normalizeText(set.item),
        ability: normalizeText(set.ability),
        moves: getMoveArrayFromSet(set)
    };

    const pokemonInput = document.getElementById(`${side}-pokemon`);
    const itemInput = document.getElementById(`${side}-item`);
    const abilityInput = document.getElementById(`${side}-ability`);
    const levelInput = document.getElementById(`${side}-level`);
    const currentHpInput = document.getElementById(`${side}-current-hp`);

    pokemonInput.value = formatDisplayName(normalizedSet.pokemon);

    clearSetFieldsForManualPokemon(side);

    /*
        This must be set after clearSetFieldsForManualPokemon().
        That function clears manual state and resets selectedSetIdentityBySide[side].
    */
    selectedSetIdentityBySide[side] = getSavedSetIdentity(normalizedSet);

    if (itemInput) {
        itemInput.value = formatDisplayName(normalizedSet.item);
    }

    if (abilityInput) {
        abilityInput.value = formatDisplayName(normalizedSet.ability);
    }

    if (levelInput) {
        levelInput.value = normalizeLevelValue(normalizedSet.level || 100);
    }

    if (currentHpInput) {
        currentHpInput.value = 100;
    }

    updatePokemonPanel(side, {
        preserveAbility: true,
        preserveMoves: true
    });

    for (let i = 1; i <= 4; i++) {
        const moveInput = document.getElementById(`${side}-move${i}`);
        const moveName = normalizedSet.moves?.[i - 1];

        if (moveInput) {
            moveInput.value = moveName ? formatDisplayName(moveName) : "";
        }
    }

    updateSelectedSetInfo(side, normalizedSet);
    updateBattleCalc();
}


function refreshSelectedSetInfoPanels() {
    ["left", "right"].forEach((side) => {
        const selectedIdentity = selectedSetIdentityBySide[side];

        if (!selectedIdentity) {
            updateSelectedSetInfo(side, null);
            return;
        }

        const updatedSet = getCleanRandomSets().find((set) => {
            return getSavedSetIdentity(set) === selectedIdentity;
        });

        if (updatedSet) {
            updateSelectedSetInfo(side, updatedSet);
            return;
        }

        selectedSetIdentityBySide[side] = null;
        updateSelectedSetInfo(side, null);
    });
}

function refreshSetUiAfterDataChange() {
    refreshSelectedSetInfoPanels();

    ["left", "right"].forEach((side) => {
        const dropdown = document.getElementById(`${side}-set-dropdown`);

        if (dropdown?.classList.contains("is-open")) {
            renderPokemonSetDropdown(side);
        }
    });
}


function updateSelectedSetInfo(side, set = null) {
    const info = document.getElementById(`${side}-selected-set-info`);

    if (!info) return;

    if (!set) {
        info.textContent = "";
        info.classList.remove("is-set");
        return;
    }

    const setName = normalizeSetName(set.name || set.setName || "");

    info.textContent = `SET: ${setName || "Saved Set"}`;
    info.classList.add("is-set");
}

function syncSelectedSetInfoFromCurrentFields(side) {
    const currentSet = {
        pokemon: normalizeText(document.getElementById(`${side}-pokemon`)?.value),
        item: normalizeText(document.getElementById(`${side}-item`)?.value),
        ability: normalizeText(document.getElementById(`${side}-ability`)?.value),
        moves: [1, 2, 3, 4].map((index) => {
            return normalizeText(document.getElementById(`${side}-move${index}`)?.value);
        })
    };

    if (
        !currentSet.pokemon ||
        !currentSet.item ||
        !currentSet.ability ||
        currentSet.moves.some((move) => !move)
    ) {
        selectedSetIdentityBySide[side] = null;
        updateSelectedSetInfo(side, null);
        return;
    }

    const currentIdentity = getSavedSetIdentity(currentSet);
    const matchingSet = getCleanRandomSets().find((set) => {
        return getSavedSetIdentity(set) === currentIdentity;
    });

    if (!matchingSet) {
        selectedSetIdentityBySide[side] = null;
        updateSelectedSetInfo(side, null);
        return;
    }

    selectedSetIdentityBySide[side] = getSavedSetIdentity(matchingSet);
    updateSelectedSetInfo(side, matchingSet);
}


function getDefaultMovesForPokemon(pokemon) {
    if (!pokemon || !Array.isArray(pokemon.moves)) return [];

    const damagingMoves = pokemon.moves
        .map(moveName => movesByName.get(moveName))
        .filter(move => move && move.damage_class !== "status")
        .filter(move => getMovePower(move) > 0)
        .sort((a, b) => getMovePower(b) - getMovePower(a));

    return damagingMoves.slice(0, 4).map(move => move.name);
}

/* =========================================================
   SECTION: POKÉMON PANEL UPDATE
   Updates stats table, abilities and default moves.
   ========================================================= */


function clearSetFieldsForManualPokemon(side) {
    const itemInput = document.getElementById(`${side}-item`);
    const abilityInput = document.getElementById(`${side}-ability`);

    if (itemInput) {
        itemInput.value = "";
    }

    if (abilityInput) {
        abilityInput.value = "";
    }

    for (let i = 1; i <= 4; i++) {
        const moveInput = document.getElementById(`${side}-move${i}`);

        if (moveInput) {
            moveInput.value = "";
        }
    }
    selectedSetIdentityBySide[side] = null;
}

function clearBattleField(options = {}) {
    const weatherInput = document.getElementById("weather");

    if (weatherInput) {
        weatherInput.value = "none";
    }

    const trickRoomInput = document.getElementById("trick-room");

    if (trickRoomInput) {
        trickRoomInput.checked = false;
    }

    const criticalHitInput = document.getElementById("critical-hit");

    if (criticalHitInput) {
        criticalHitInput.checked = false;
    }

    ["left", "right"].forEach((side) => {
        [
            `${side}-tailwind`,
            `${side}-reflect`,
            `${side}-light-screen`,
            `${side}-aurora-veil`,
            `${side}-stealth-rock`
        ].forEach((id) => {
            const checkbox = document.getElementById(id);

            if (checkbox) {
                checkbox.checked = false;
            }
        });

        const spikesInput = document.getElementById(`${side}-spikes-layer`);

        if (spikesInput) {
            spikesInput.value = "0";
        }

        const toxicSpikesInput = document.getElementById(`${side}-toxic-spikes-layer`);

        if (toxicSpikesInput) {
            toxicSpikesInput.value = "0";
        }
    });

    if (options.update !== false) {
        updateBattleCalc();
    }
}


function getCalculatorStateStorageKey() {
    return "pokemmo-randoms-calculator-state";
}

function getCalculatorFieldValue(id) {
    const field = document.getElementById(id);

    if (!field) return null;

    if (field.type === "checkbox") {
        return field.checked;
    }

    return field.value;
}

function setCalculatorFieldValue(id, value) {
    const field = document.getElementById(id);

    if (!field || value === null || value === undefined) return;

    if (field.type === "checkbox") {
        field.checked = Boolean(value);
        return;
    }

    field.value = value;
}

function getCalculatorStateFieldIds() {
    return [
        "weather",
        "trick-room",
        "critical-hit",

        "left-pokemon",
        "left-item",
        "left-ability",
        "left-level",
        "left-current-hp",
        "left-status",
        "left-toxic-counter",
        "left-move1",
        "left-move2",
        "left-move3",
        "left-move4",
        "left-atk-boost",
        "left-def-boost",
        "left-spa-boost",
        "left-spd-boost",
        "left-spe-boost",
        "left-tailwind",
        "left-reflect",
        "left-light-screen",
        "left-aurora-veil",
        "left-stealth-rock",
        "left-spikes-layer",
        "left-toxic-spikes-layer",

        "right-pokemon",
        "right-item",
        "right-ability",
        "right-level",
        "right-current-hp",
        "right-status",
        "right-toxic-counter",
        "right-move1",
        "right-move2",
        "right-move3",
        "right-move4",
        "right-atk-boost",
        "right-def-boost",
        "right-spa-boost",
        "right-spd-boost",
        "right-spe-boost",
        "right-tailwind",
        "right-reflect",
        "right-light-screen",
        "right-aurora-veil",
        "right-stealth-rock",
        "right-spikes-layer",
        "right-toxic-spikes-layer"
    ];
}

function saveCalculatorState() {
    const state = {};

    getCalculatorStateFieldIds().forEach((id) => {
        state[id] = getCalculatorFieldValue(id);
    });

    try {
        localStorage.setItem(
            getCalculatorStateStorageKey(),
            JSON.stringify(state)
        );
    }
    catch (error) {
        console.warn("Could not save calculator state.", error);
    }
}

function loadCalculatorState() {
    try {
        const rawState = localStorage.getItem(getCalculatorStateStorageKey());

        if (!rawState) return false;

        const state = JSON.parse(rawState);

        if (!state || typeof state !== "object") {
            return false;
        }

        getCalculatorStateFieldIds().forEach((id) => {
            setCalculatorFieldValue(id, state[id]);
        });

        updateToxicCounterVisibility();

        ["left", "right"].forEach((side) => {
            updatePokemonPanel(side, {
                preserveAbility: true,
                preserveMoves: true
            });

            syncSelectedSetInfoFromCurrentFields(side);
        });

        updateBattleCalc();

        return true;
    }
    catch (error) {
        console.warn("Could not load calculator state.", error);
        return false;
    }
}


function clearSavedCalculatorState() {
    localStorage.removeItem(getCalculatorStateStorageKey());
}

function swapFieldValues(leftId, rightId) {
    const leftField = document.getElementById(leftId);
    const rightField = document.getElementById(rightId);

    if (!leftField || !rightField) return;

    if (leftField.type === "checkbox" && rightField.type === "checkbox") {
        const temporaryChecked = leftField.checked;
        leftField.checked = rightField.checked;
        rightField.checked = temporaryChecked;
        return;
    }

    const temporaryValue = leftField.value;
    leftField.value = rightField.value;
    rightField.value = temporaryValue;
}

function swapCalculatorSides() {
    const sideFieldSuffixes = [
        "pokemon",
        "item",
        "ability",
        "level",
        "current-hp",
        "status",
        "toxic-counter",

        "move1",
        "move2",
        "move3",
        "move4",

        "atk-boost",
        "def-boost",
        "spa-boost",
        "spd-boost",
        "spe-boost",

        "tailwind",
        "reflect",
        "light-screen",
        "aurora-veil",
        "stealth-rock",
        "spikes-layer",
        "toxic-spikes-layer"
    ];

    sideFieldSuffixes.forEach((suffix) => {
        swapFieldValues(`left-${suffix}`, `right-${suffix}`);
    });

    const temporarySetIdentity = selectedSetIdentityBySide.left;
    selectedSetIdentityBySide.left = selectedSetIdentityBySide.right;
    selectedSetIdentityBySide.right = temporarySetIdentity;

    clearCalculatorFieldErrors("left");
    clearCalculatorFieldErrors("right");
    clearCalculatorValidationWarning("left");
    clearCalculatorValidationWarning("right");

    ["left", "right"].forEach((side) => {
        updatePokemonPanel(side, {
            preserveAbility: true,
            preserveMoves: true
        });
    });

    refreshSelectedSetInfoPanels();
    updateToxicCounterVisibility();
    closePokemonSetDropdowns();

    if (typeof closeMainInputAutocomplete === "function") {
        closeMainInputAutocomplete();
    }

    updateBattleCalc();
}

function clearAllCalculator() {
    const shouldClear = window.confirm(
        "Clear all calculator data? This will reset both Pokémon and the field."
    );

    if (!shouldClear) {
        return;
    }

    clearPokemonSide("left", { update: false });
    clearPokemonSide("right", { update: false });
    clearBattleField({ update: false });
    clearSavedCalculatorState();

    closePokemonSetDropdowns();

    if (typeof closeMainInputAutocomplete === "function") {
        closeMainInputAutocomplete();
    }

    updateToxicCounterVisibility();
    updateBattleCalc();
}


function clearPokemonSide(side, options = {}) {
    renderTypeChips(side, null);
    const fieldsToClear = [
        `${side}-pokemon`,
        `${side}-item`,
        `${side}-ability`,
        `${side}-move1`,
        `${side}-move2`,
        `${side}-move3`,
        `${side}-move4`
    ];

    fieldsToClear.forEach((id) => {
        const input = document.getElementById(id);

        if (!input) return;

        input.value = "";
    });

    const levelInput = document.getElementById(`${side}-level`);

    if (levelInput) {
        levelInput.value = 100;
    }

    const currentHpInput = document.getElementById(`${side}-current-hp`);

    if (currentHpInput) {
        currentHpInput.value = 100;
    }

    const statusInput = document.getElementById(`${side}-status`);

    if (statusInput) {
        statusInput.value = "healthy";
    }

    const toxicCounterInput = document.getElementById(`${side}-toxic-counter`);

    if (toxicCounterInput) {
        toxicCounterInput.value = "1";
    }

    ["atk", "def", "spa", "spd", "spe"].forEach((stat) => {
        const boostInput = document.getElementById(`${side}-${stat}-boost`);

        if (boostInput) {
            boostInput.value = "0";
        }
    });

    [
        `${side}-tailwind`,
        `${side}-reflect`,
        `${side}-light-screen`,
        `${side}-aurora-veil`,
        `${side}-stealth-rock`
    ].forEach((id) => {
        const checkbox = document.getElementById(id);

        if (checkbox) {
            checkbox.checked = false;
        }
    });

    const spikesInput = document.getElementById(`${side}-spikes-layer`);

    if (spikesInput) {
        spikesInput.value = "0";
    }

    const toxicSpikesInput = document.getElementById(`${side}-toxic-spikes-layer`);

    if (toxicSpikesInput) {
        toxicSpikesInput.value = "0";
    }

    const statsTable = document.getElementById(`${side}-stats-table`);
    const damageInfo = document.getElementById(`${side}-damage-info`);
    const abilityList = document.getElementById(`${side}-ability-list`);
    const moveList = document.getElementById(`${side}-move-list`);

    if (statsTable) {
        statsTable.innerHTML = "";
    }

    if (damageInfo) {
        damageInfo.innerHTML = "";
    }

    if (abilityList) {
        abilityList.innerHTML = "";
    }

    if (moveList) {
        moveList.innerHTML = "";
    }

    closePokemonSetDropdown(side, { clear: true });

    if (typeof closeMainInputAutocomplete === "function") {
        closeMainInputAutocomplete();
    }

    selectedSetIdentityBySide[side] = null;
    updateSelectedSetInfo(side, null);

    clearCalculatorFieldErrors(side);
    clearCalculatorValidationWarning(side);

    updateToxicCounterVisibility();

    if (options.update !== false) {
        updateBattleCalc();
    }
}


function renderTypeChips(side, pokemon) {
    const container = document.getElementById(`${side}-type-chips`);
    if (!container) return;

    container.innerHTML = "";

    (pokemon?.types || []).forEach((type) => {
        const chip = document.createElement("span");
        const safeType = normalizeText(type).replace(/[^a-z-]/g, "");
        chip.className = `type-chip type-${safeType}`;
        chip.textContent = formatDisplayName(type);
        container.appendChild(chip);
    });
}

function getStatBarStyle(baseStat) {
    const base = clamp(Number(baseStat) || 0, 0, 255);
    const width = Math.max(4, Math.round(base / 255 * 100));
    const hue = Math.round(clamp(base, 0, 180) / 180 * 120);

    return `--bar:${width}%;--bar-color:hsl(${hue} 65% 42%)`;
}

function updatePokemonPanel(side, options = {}) {
    const pokemon = getPokemon(`${side}-pokemon`);

    renderTypeChips(side, pokemon);

    if (!pokemon) return;

    const levelInput = document.getElementById(`${side}-level`);
    const level = normalizeLevelValue(levelInput?.value || 100);

    if (levelInput) {
        levelInput.value = level;
    }

    const statsTable = document.getElementById(`${side}-stats-table`);
    statsTable.innerHTML = "";

    const stats = [
        {
            label: "HP",
            value: calculateRandomsHP(pokemon.stats.hp, level),
            boostKey: null
        },
        {
            label: "Attack",
            value: calculateRandomsStat(pokemon.stats.attack, level),
            boostKey: "atk"
        },
        {
            label: "Defense",
            value: calculateRandomsStat(pokemon.stats.defense, level),
            boostKey: "def"
        },
        {
            label: "Sp. Atk",
            value: calculateRandomsStat(pokemon.stats["special-attack"], level),
            boostKey: "spa"
        },
        {
            label: "Sp. Def",
            value: calculateRandomsStat(pokemon.stats["special-defense"], level),
            boostKey: "spd"
        },
        {
            label: "Speed",
            value: calculateRandomsStat(pokemon.stats.speed, level),
            boostKey: "spe"
        }
    ];

    const baseStatByLabel = {
        "HP": pokemon.stats.hp,
        "Attack": pokemon.stats.attack,
        "Defense": pokemon.stats.defense,
        "Sp. Atk": pokemon.stats["special-attack"],
        "Sp. Def": pokemon.stats["special-defense"],
        "Speed": pokemon.stats.speed
    };

    stats.forEach((stat) => {
        const row = document.createElement("tr");
        row.className = "stat-row";
        row.setAttribute("style", getStatBarStyle(baseStatByLabel[stat.label]));
        row.title = `Base ${baseStatByLabel[stat.label]}`;
        const valueHtml = stat.boostKey
            ? getBoostedStatHtml(stat.value, side, stat.boostKey)
            : `<span class="stat-base-value">${stat.value}</span>`;

        row.innerHTML = `<td>${stat.label}</td><td>${valueHtml}</td>`;
        statsTable.appendChild(row);
    });

    const abilityList = document.getElementById(`${side}-ability-list`);
    abilityList.innerHTML = "";

    pokemon.abilities.forEach(ability => {
        const option = document.createElement("option");
        option.value = formatDisplayName(ability);
        abilityList.appendChild(option);
    });

    const abilityInput = document.getElementById(`${side}-ability`);
    const validAbilities = new Set((pokemon.abilities || []).map(normalizeText));

    if (!options.preserveAbility) {
        abilityInput.value = "";
    }
    else if (abilityInput.value && !validAbilities.has(normalizeText(abilityInput.value))) {
        abilityInput.value = "";
    }

    const moveList = document.getElementById(`${side}-move-list`);
    moveList.innerHTML = "";

    pokemon.moves.forEach(move => {
        const option = document.createElement("option");
        option.value = formatDisplayName(move);
        moveList.appendChild(option);
    });

    /*
        Important for Randoms:
        Manual Pokémon options should not auto-fill moves.
        Saved sets fill moves through applyRandomSet().
        Auto-fill is only used if a future feature explicitly passes:
        { autoFillDefaultMoves: true }.
    */
    if (!options.preserveMoves) {
        for (let i = 1; i <= 4; i++) {
            const moveInput = document.getElementById(`${side}-move${i}`);

            if (moveInput) {
                moveInput.value = "";
            }
        }

        if (options.autoFillDefaultMoves === true) {
            const defaultMoves = getDefaultMovesForPokemon(pokemon);

            for (let i = 1; i <= 4; i++) {
                const moveInput = document.getElementById(`${side}-move${i}`);

                if (moveInput && defaultMoves[i - 1]) {
                    moveInput.value = formatDisplayName(defaultMoves[i - 1]);
                }
            }
        }
    }
}


function getWeather() {
    return document.getElementById("weather").value;
}

function getSideField(side) {
    return {
        tailwind: document.getElementById(`${side}-tailwind`).checked,
        reflect: document.getElementById(`${side}-reflect`).checked,
        lightScreen: document.getElementById(`${side}-light-screen`).checked,
        auroraVeil: document.getElementById(`${side}-aurora-veil`).checked,
        stealthRock: document.getElementById(`${side}-stealth-rock`).checked,
        spikes: Number(document.getElementById(`${side}-spikes-layer`).value || 0),
        toxicSpikes: Number(document.getElementById(`${side}-toxic-spikes-layer`).value || 0)
    };
}

function isGrounded(pokemon, side) {
    const ability = normalizeText(document.getElementById(`${side}-ability`).value);
    const item = normalizeText(document.getElementById(`${side}-item`).value);

    if (item === "iron-ball") return true;
    if (item === "air-balloon") return false;
    if (pokemon.types.includes("flying")) return false;
    if (ability === "levitate") return false;

    return true;
}

function isImmuneByAbility(attackerSide, defenderSide, moveOrType) {
    const attackerAbility = normalizeText(document.getElementById(`${attackerSide}-ability`).value);
    const defenderAbility = normalizeText(document.getElementById(`${defenderSide}-ability`).value);
    const defenderItem = normalizeText(document.getElementById(`${defenderSide}-item`).value);

    const moveType = typeof moveOrType === "string"
        ? moveOrType
        : moveOrType?.type;

    if (defenderItem === "air-balloon" && moveType === "ground") {
        return true;
    }

    if (attackerAbility === "mold-breaker") {
        return false;
    }

    const immunityMap = {
        "levitate": "ground",
        "flash-fire": "fire",
        "water-absorb": "water",
        "storm-drain": "water",
        "dry-skin": "water",
        "volt-absorb": "electric",
        "lightning-rod": "electric",
        "motor-drive": "electric",
        "sap-sipper": "grass"
    };

    return immunityMap[defenderAbility] === moveType;
}

/* =========================================================
   SECTION: SPEED CALCULATION
   ========================================================= */

function getSpeedStat(pokemon, side) {
    const level = normalizeLevelValue(document.getElementById(`${side}-level`)?.value || 100);
    const ability = normalizeText(document.getElementById(`${side}-ability`).value);
    const item = normalizeText(document.getElementById(`${side}-item`).value);
    const sideField = getSideField(side);

    let speed = calculateRandomsStat(pokemon.stats.speed, level);
    speed = Math.floor(speed * getBoostMultiplier(side, "spe"));

    if (item === "choice-scarf") {
        speed = Math.floor(speed * 1.5);
    }

    if (ability === "swift-swim" && getWeather() === "rain") {
        speed *= 2;
    }

    if (ability === "chlorophyll" && getWeather() === "sun") {
        speed *= 2;
    }

    const isParalyzed = getStatus(side) === "paralyzed";

    if (isParalyzed && ability !== "quick-feet") {
        speed = Math.floor(speed * 0.25);
    }

    if (isParalyzed && ability === "quick-feet") {
        speed = Math.floor(speed * 1.5);
    }

    if (sideField.tailwind) {
        speed *= 2;
    }

    return speed;
}

function getMovePriority(move) {
    if (!move) return 0;

    return Number(move.priority ?? PRIORITY_MOVES[move.name] ?? 0);
}

function getEffectiveMovePower(context) {
    const {
        move,
        power: basePower,
        attacker,
        defender,
        attackerItem,
        defenderItem,
        attackerSide,
        defenderSide,
        defenderHP,
        remainingHP
    } = context;

    const moveName = normalizeText(move.name);
    const weather = getWeather();

    let power = Number(basePower || move.power || 0);

    if (moveName === "facade" && getStatus(attackerSide) !== "healthy") {
        power = 140;
    }

    if (
        moveName === "brine" &&
        defenderHP &&
        remainingHP <= Math.floor(defenderHP / 2)
    ) {
        power = 130;
    }

    if (
        moveName === "venoshock" &&
        ["poisoned", "badly-poisoned"].includes(getStatus(defenderSide))
    ) {
        power = 130;
    }

    if (moveName === "acrobatics" && !attackerItem) {
        power = 110;
    }

    if (moveName === "knock-off" && defenderItem) {
        power = Math.floor(power * 1.5);
    }

    if (moveName === "weather-ball") {
        power = weather === "none" ? 50 : 100;
    }

    if (["flail", "reversal"].includes(moveName)) {
        power = getLowHpMovePower(attackerSide);
    }

    if (["grass-knot", "low-kick"].includes(moveName)) {
        power = getWeightBasedMovePower(getPokemonWeightKg(defender) * 10);
    }

    if (["heavy-slam", "heat-crash"].includes(moveName)) {
        power = getWeightRatioMovePower(attacker, defender);
    }

    if (moveName === "electro-ball") {
        power = getElectroBallPower(attacker, defender, attackerSide, defenderSide);
    }

    if (moveName === "stored-power") {
        power = getStoredPowerBasePower(attackerSide);
    }

    if (["eruption", "water-spout"].includes(moveName)) {
        const attackerLevel = normalizeLevelValue(
            document.getElementById(`${attackerSide}-level`)?.value || 100
        );
        const attackerMaxHP = calculateRandomsHP(attacker.stats.hp, attackerLevel);
        const attackerCurrentHP = Math.max(
            1,
            Math.floor(attackerMaxHP * getCurrentHpPercent(attackerSide) / 100)
        );

        power = getCurrentHpScaledPower(attackerCurrentHP, attackerMaxHP);
    }

    if (["wring-out", "crush-grip"].includes(moveName)) {
        power = getTargetHpScaledPower(remainingHP, defenderHP);
    }

    return power;
}

function getLowHpMovePower(side) {
    const hpPercent = getCurrentHpPercent(side);

    if (hpPercent <= 4.17) return 200;
    if (hpPercent <= 10.42) return 150;
    if (hpPercent <= 20.83) return 100;
    if (hpPercent <= 35.42) return 80;
    if (hpPercent <= 68.75) return 40;

    return 20;
}

function getPokemonWeightKg(pokemon) {
    if (!pokemon) return 0;

    if (typeof pokemon.weightKg === "number") return pokemon.weightKg;
    if (typeof pokemon.weight_kg === "number") return pokemon.weight_kg;

    if (typeof pokemon.weight === "number") {
        return pokemon.weight / 10;
    }

    return 0;
}

function getWeightBasedMovePower(weight) {
    /*
        Low Kick / Grass Knot Gen 5 power table.
        Most Pokémon datasets based on PokéAPI store weight in hectograms,
        so "905" means 90.5 kg. If a dataset already uses kg, weightKg/weight_kg
        should be used instead by getPokemonWeightKg().
    */
    const kg = getPokemonWeightKg({ weight });

    if (kg >= 200) return 120;
    if (kg >= 100) return 100;
    if (kg >= 50) return 80;
    if (kg >= 25) return 60;
    if (kg >= 10) return 40;

    return 20;
}

function getWeightRatioMovePower(attacker, defender) {
    /*
        Heavy Slam / Heat Crash power table.
        Power depends on attacker weight compared to defender weight.
    */
    const attackerWeight = getPokemonWeightKg(attacker);
    const defenderWeight = Math.max(1, getPokemonWeightKg(defender));

    const ratio = attackerWeight / defenderWeight;

    if (ratio >= 5) return 120;
    if (ratio >= 4) return 100;
    if (ratio >= 3) return 80;
    if (ratio >= 2) return 60;

    return 40;
}

function getElectroBallPower(attacker, defender, attackerSide, defenderSide) {
    const attackerSpeed = Math.max(1, getSpeedStat(attacker, attackerSide));
    const defenderSpeed = Math.max(1, getSpeedStat(defender, defenderSide));
    const ratio = attackerSpeed / defenderSpeed;

    if (ratio >= 4) return 150;
    if (ratio >= 3) return 120;
    if (ratio >= 2) return 80;
    if (ratio >= 1) return 60;

    return 40;
}

function getStoredPowerBasePower(side) {
    const positiveBoosts = ["atk", "def", "spa", "spd", "spe"]
        .map((stat) => Math.max(0, getBoostStage(side, stat)))
        .reduce((total, stage) => total + stage, 0);

    return 20 + positiveBoosts * 20;
}

function getCurrentHpScaledPower(currentHp, maxHp) {
    /*
        Eruption / Water Spout:
        BP = floor(150 * current HP / max HP), minimum 1.
    */
    if (!maxHp) return 1;

    return Math.max(1, Math.floor(150 * currentHp / maxHp));
}

function getTargetHpScaledPower(currentHp, maxHp) {
    /*
        Wring Out / Crush Grip style:
        BP scales with target current HP.
    */
    if (!maxHp) return 1;

    return Math.max(1, Math.floor(120 * currentHp / maxHp));
}


function getEffectiveMoveType(move) {
    const moveName = normalizeText(move.name);
    const weather = getWeather();

    if (moveName !== "weather-ball") {
        return move.type;
    }

    if (weather === "rain") return "water";
    if (weather === "sun") return "fire";
    if (weather === "sandstorm") return "rock";
    if (weather === "hail") return "ice";

    return move.type;
}

function determineMoveOrder() {
    const leftPokemon = getPokemon("left-pokemon");
    const rightPokemon = getPokemon("right-pokemon");
    const output = document.getElementById("speed-info");

    if (!leftPokemon || !rightPokemon) {
        output.innerHTML = "Select both Pokémon to compare speed.";
        return;
    }

    const leftMove = getMoveFromInput("left-move1");
    const rightMove = getMoveFromInput("right-move1");
    const leftPriority = getMovePriority(leftMove);
    const rightPriority = getMovePriority(rightMove);
    const leftSpeed = getSpeedStat(leftPokemon, "left");
    const rightSpeed = getSpeedStat(rightPokemon, "right");
    const trickRoom = document.getElementById("trick-room").checked;

    let result = "Speed tie";

    if (leftPriority > rightPriority) {
        result = "Left moves first (Priority)";
    }
    else if (rightPriority > leftPriority) {
        result = "Right moves first (Priority)";
    }
    else if (!trickRoom) {
        if (leftSpeed > rightSpeed) result = "Left moves first";
        if (rightSpeed > leftSpeed) result = "Right moves first";
    }
    else {
        if (leftSpeed < rightSpeed) result = "Left moves first (Trick Room)";
        if (rightSpeed < leftSpeed) result = "Right moves first (Trick Room)";
    }

    output.innerHTML = `
        <strong>Move Order</strong><br><br>
        Left Speed: ${leftSpeed}<br>
        Right Speed: ${rightSpeed}<br><br>
        ${result}
    `;
}

function updateBattleCalc(options = {}) {
    if (options.refreshPanels !== false) {
        ["left", "right"].forEach((side) => {
            updatePokemonPanel(side, {
                preserveAbility: true,
                preserveMoves: true
            });
        });
    }

    determineMoveOrder();

    const leftValidationError = validateCalculatorSideFields("left");
    const rightValidationError = validateCalculatorSideFields("right");

    if (leftValidationError) {
        showCalculatorValidationWarning("left", leftValidationError);
    }
    else {
        clearCalculatorValidationWarning("left");
    }

    if (rightValidationError) {
        showCalculatorValidationWarning("right", rightValidationError);
    }
    else {
        clearCalculatorValidationWarning("right");
    }

    if (leftValidationError || rightValidationError) {
        saveCalculatorState();
        return;
    }

    calculateSideDamage("left", "right");
    calculateSideDamage("right", "left");

    saveCalculatorState();
}



function getMovePower(move, attacker = null, defender = null, attackerSide = null, defenderSide = null) {
    if (!move) return 0;

    const moveName = normalizeText(move.name);

    if (FIXED_POWER_MOVES[moveName]) {
        return FIXED_POWER_MOVES[moveName];
    }

    if (typeof move.power === "number" && move.power > 0) {
        return move.power;
    }

    if (["flail", "reversal"].includes(moveName)) {
        return attackerSide ? getLowHpMovePower(attackerSide) : 80;
    }

    if (["grass-knot", "low-kick"].includes(moveName)) {
        return defender ? getWeightBasedMovePower(getPokemonWeightKg(defender) * 10) : 60;
    }

    if (["heavy-slam", "heat-crash"].includes(moveName)) {
        return attacker && defender ? getWeightRatioMovePower(attacker, defender) : 60;
    }

    if (moveName === "electro-ball") {
        if (attacker && defender && attackerSide && defenderSide) {
            return getElectroBallPower(attacker, defender, attackerSide, defenderSide);
        }

        return 60;
    }

    if (moveName === "stored-power") {
        return attackerSide ? getStoredPowerBasePower(attackerSide) : 20;
    }

    if (["eruption", "water-spout"].includes(moveName)) {
        return 150;
    }

    if (["wring-out", "crush-grip"].includes(moveName)) {
        return 120;
    }

    if (moveName === "gyro-ball" && attacker && defender && attackerSide && defenderSide) {
        const attackerSpeed = Math.max(1, getSpeedStat(attacker, attackerSide));
        const defenderSpeed = getSpeedStat(defender, defenderSide);

        return clamp(Math.floor(25 * defenderSpeed / attackerSpeed) + 1, 1, 150);
    }

    return 0;
}

function getHazardDamage(pokemon, side, maxHP) {
    const field = getSideField(side);
    const ability = normalizeText(document.getElementById(`${side}-ability`).value);
    let damage = 0;

    if (field.stealthRock) {
        const rockEffectiveness = getTypeEffectiveness("rock", pokemon.types);
        damage += Math.floor(maxHP * 0.125 * rockEffectiveness);
    }

    if (isGrounded(pokemon, side) && field.spikes > 0) {
        if (field.spikes === 1) damage += Math.floor(maxHP / 8);
        if (field.spikes === 2) damage += Math.floor(maxHP / 6);
        if (field.spikes === 3) damage += Math.floor(maxHP / 4);
    }

    if (ability === "magic-guard") {
        return 0;
    }

    return damage;
}

/* =========================================================
   SECTION: SIDE DAMAGE FLOW
   Collects selected moves and builds damage cards.
   ========================================================= */

function calculateSideDamage(attackerSide, defenderSide) {
    const output = document.getElementById(`${attackerSide}-damage-info`);

    if (!output) return;

    output.innerHTML = "";

    const attacker = getPokemon(`${attackerSide}-pokemon`);
    const defender = getPokemon(`${defenderSide}-pokemon`);

    if (!attacker || !defender) return;

    if (hasRepeatedMovesInCalculator(attackerSide)) {
        showCalculatorValidationWarning(
            attackerSide,
            "A set cannot use the same move twice. Please remove the repeated move."
        );
        return;
    }

    const moveResults = [];

    const attackerLevel = normalizeLevelValue(
        document.getElementById(`${attackerSide}-level`)?.value || 100
    );

    const defenderLevel = normalizeLevelValue(
        document.getElementById(`${defenderSide}-level`)?.value || 100
    );

    const defenderHP = calculateRandomsHP(defender.stats.hp, defenderLevel);

    const defenderCurrentHP = Math.max(
        1,
        Math.floor(defenderHP * getCurrentHpPercent(defenderSide) / 100)
    );

    const attackerAbility = normalizeText(document.getElementById(`${attackerSide}-ability`).value);
    const defenderAbility = normalizeText(document.getElementById(`${defenderSide}-ability`).value);
    const attackerItem = normalizeText(document.getElementById(`${attackerSide}-item`).value);
    const defenderItem = normalizeText(document.getElementById(`${defenderSide}-item`).value);

    const defenderField = getSideField(defenderSide);
    const criticalHit = document.getElementById("critical-hit").checked;

    const hazardDamage = getHazardDamage(
        defender,
        defenderSide,
        defenderHP
    );

    const endTurnRecovery = calculateEndTurnRecovery(defender, defenderSide, defenderHP);

    /*
        HP used for the incoming attack:
        - Current HP is applied first.
        - Entry hazards happen before the hit.
        - End-turn recovery/residual damage happens after the hit.
    */
    const remainingHP = Math.max(
        1,
        defenderCurrentHP - hazardDamage
    );

    for (let i = 1; i <= 4; i++) {
        const move = getMoveFromInput(`${attackerSide}-move${i}`);

        if (!move || normalizeText(move.damage_class) === "status") continue;

        const effectiveType = getEffectiveMoveType(move);
        const basePower = getMovePower(move, attacker, defender, attackerSide, defenderSide);

        const effectivePower = getEffectiveMovePower({
            attacker,
            defender,
            move,
            power: basePower,
            attackerItem,
            defenderItem,
            attackerSide,
            defenderSide,
            defenderHP,
            remainingHP
        });

        if (!effectivePower || effectivePower <= 0) {
            moveResults.push({
                damage: -1,
                html: buildUnsupportedMoveCard(move, effectiveType)
            });
            continue;
        }

        let effectiveness = getTypeEffectiveness(effectiveType, defender.types);
        const abilityImmune = isImmuneByAbility(attackerSide, defenderSide, effectiveType);

        if (abilityImmune) {
            effectiveness = 0;
        }

        if (
            defenderAbility === "wonder-guard" &&
            effectiveness <= 1
        ) {
            effectiveness = 0;
        }

        if (effectiveness > 1 && ["filter", "solid-rock"].includes(defenderAbility)) {
            effectiveness *= 0.75;
        }

        const damage = effectiveness === 0
            ? { min: 0, max: 0, rolls: Array(16).fill(0) }
            : calculateMoveDamage({
                attacker,
                defender,
                move,
                power: effectivePower,
                effectiveType,
                attackerSide,
                defenderSide,
                attackerLevel,
                defenderLevel,
                attackerAbility,
                defenderAbility,
                attackerItem,
                defenderItem,
                defenderField,
                criticalHit,
                effectiveness,
                defenderHP,
                remainingHP
            });

        moveResults.push({
            damage: damage.max,
            html: buildDamageCard({
                move,
                damage,
                remainingHP,
                defenderHP,
                hazardDamage,
                endTurnRecovery,
                effectiveness,
                abilityImmune,
                attacker,
                defender,
                attackerSide,
                defenderSide,
                attackerItem,
                defenderItem,
                defenderAbility,
                defenderField,
                criticalHit,
                effectiveType,
                effectivePower
            })
        });
    }

    moveResults.sort((a, b) => b.damage - a.damage);
    output.innerHTML = moveResults.map(result => result.html).join("");
}


function validateCalculatorSideFields(side) {
    clearCalculatorFieldErrors(side);

    const pokemon = getPokemon(`${side}-pokemon`);

    if (!pokemon) {
        return "";
    }

    const itemValue = normalizeText(document.getElementById(`${side}-item`)?.value);
    const abilityValue = normalizeText(document.getElementById(`${side}-ability`)?.value);

    const validItems = new Set(
        allItemsData
            .map(getItemDataName)
            .map(normalizeText)
            .filter(Boolean)
    );

    if (itemValue && validItems.size > 0 && !validItems.has(itemValue)) {
        markCalculatorFieldInvalid(`${side}-item`);
        return `Invalid item: ${formatDisplayName(itemValue)}`;
    }

    const validAbilities = new Set((pokemon.abilities || []).map(normalizeText));

    if (abilityValue && !validAbilities.has(abilityValue)) {
        markCalculatorFieldInvalid(`${side}-ability`);
        return `Invalid ability for ${formatDisplayName(pokemon.name)}: ${formatDisplayName(abilityValue)}`;
    }

    const validMoves = new Set((pokemon.moves || []).map(normalizeText));

    for (let i = 1; i <= 4; i++) {
        const moveValue = normalizeText(document.getElementById(`${side}-move${i}`)?.value);

        if (moveValue && !validMoves.has(moveValue)) {
            markCalculatorFieldInvalid(`${side}-move${i}`);
            return `Invalid move for ${formatDisplayName(pokemon.name)}: ${formatDisplayName(moveValue)}`;
        }
    }

    return "";
}


function markCalculatorFieldInvalid(fieldId) {
    const field = document.getElementById(fieldId);

    if (!field) return;

    field.classList.add("is-invalid-field");
}

function clearCalculatorFieldErrors(side) {
    const fieldIds = [
        `${side}-item`,
        `${side}-ability`,
        `${side}-move1`,
        `${side}-move2`,
        `${side}-move3`,
        `${side}-move4`
    ];

    fieldIds.forEach((fieldId) => {
        document.getElementById(fieldId)?.classList.remove("is-invalid-field");
    });
}

/* =========================================================
   SECTION: SINGLE MOVE DAMAGE CALCULATION
   Main place to edit items, abilities, weather and damage rules.
   ========================================================= */


function getTypeBoostItemType(item) {
    return (
        TYPE_BOOST_ITEMS[item] ||
        PLATE_BOOST_ITEMS[item] ||
        GEM_BOOST_ITEMS[item] ||
        EXTRA_TYPE_BOOST_ITEMS[item] ||
        null
    );
}


function getItemDamageModifier({ attackerItem, effectiveType, damageClass, effectiveness }) {
    let modifier = 1;

    if (attackerItem === "life-orb") {
        modifier *= 1.3;
    }

    if (getTypeBoostItemType(attackerItem) === effectiveType) {
        modifier *= 1.2;
    }

    if (GEM_BOOST_ITEMS[attackerItem] === effectiveType) {
        modifier *= 1.5;
    }

    if (attackerItem === "expert-belt" && effectiveness > 1) {
        modifier *= 1.2;
    }

    if (attackerItem === "muscle-band" && damageClass === "physical") {
        modifier *= 1.1;
    }

    if (attackerItem === "wise-glasses" && damageClass === "special") {
        modifier *= 1.1;
    }

    return modifier;
}

function isAtLowHp(side) {
    return getCurrentHpPercent(side) <= 33.34;
}

function getAbilityDamageModifier({
    attackerAbility,
    defenderAbility,
    attackerSide,
    defenderSide,
    move,
    effectiveType,
    power,
    effectiveness,
    criticalHit,
    remainingHP,
    defenderHP,
    damageClass
}) {
    let modifier = 1;

    if (attackerAbility === "technician" && power <= 60) modifier *= 1.5;
    if (attackerAbility === "tough-claws" && CONTACT_MOVES.has(move.name)) modifier *= 1.3;
    if (attackerAbility === "iron-fist" && PUNCH_MOVES.has(move.name)) modifier *= 1.2;
    if (attackerAbility === "strong-jaw" && BITE_MOVES.has(move.name)) modifier *= 1.5;
    if (attackerAbility === "sheer-force" && hasLikelySecondaryEffect(move.name)) modifier *= 1.3;
    if (attackerAbility === "reckless" && RECOIL_MOVES.has(move.name)) modifier *= 1.2;

    if (
        attackerAbility === "sand-force" &&
        getWeather() === "sandstorm" &&
        ["rock", "ground", "steel"].includes(effectiveType)
    ) {
        modifier *= 1.3;
    }

    if (
        attackerAbility === "solar-power" &&
        getWeather() === "sun" &&
        damageClass === "special"
    ) {
        modifier *= 1.5;
    }

    if (attackerAbility === "blaze" && effectiveType === "fire" && isAtLowHp(attackerSide)) {
        modifier *= 1.5;
    }

    if (attackerAbility === "torrent" && effectiveType === "water" && isAtLowHp(attackerSide)) {
        modifier *= 1.5;
    }

    if (attackerAbility === "overgrow" && effectiveType === "grass" && isAtLowHp(attackerSide)) {
        modifier *= 1.5;
    }

    if (attackerAbility === "swarm" && effectiveType === "bug" && isAtLowHp(attackerSide)) {
        modifier *= 1.5;
    }

    if (attackerAbility === "tinted-lens" && effectiveness < 1 && effectiveness > 0) {
        modifier *= 2;
    }

    if (defenderAbility === "thick-fat" && ["fire", "ice"].includes(effectiveType)) {
        modifier *= 0.5;
    }

    if (defenderAbility === "heatproof" && effectiveType === "fire") {
        modifier *= 0.5;
    }

    if (defenderAbility === "dry-skin" && effectiveType === "fire") {
        modifier *= 1.25;
    }

    if (
        defenderAbility === "multiscale" &&
        remainingHP >= defenderHP
    ) {
        modifier *= 0.5;
    }

    return modifier;
}

function calculateMoveDamage(context) {
    const {
        attacker,
        defender,
        move,
        power: basePower,
        effectiveType = getEffectiveMoveType(move),
        attackerSide,
        defenderSide,
        attackerLevel,
        defenderLevel,
        attackerAbility,
        defenderAbility,
        attackerItem,
        defenderItem,
        defenderField,
        criticalHit,
        effectiveness,
        defenderHP,
        remainingHP
    } = context;

    const damageClass = normalizeText(move.damage_class);
    const attackerField = getSideField(attackerSide);

    const power = getEffectiveMovePower({
        ...context,
        power: basePower,
        effectiveType,
        defenderHP,
        remainingHP
    });

    if (!power || power <= 0) {
        return null;
    }

    let attack;
    let defense;

    if (damageClass === "physical") {
        attack = calculateRandomsStat(attacker.stats.attack, attackerLevel);
        defense = calculateRandomsStat(defender.stats.defense, defenderLevel);

        if (
            getStatus(attackerSide) === "burned" &&
            attackerAbility !== "guts"
        ) {
            attack = Math.floor(attack / 2);
        }

        attack = Math.floor(attack * getRelevantBoostMultiplier(attackerSide, "atk", criticalHit, "attack"));
        defense = Math.floor(defense * getRelevantBoostMultiplier(defenderSide, "def", criticalHit, "defense"));

        if (["huge-power", "pure-power"].includes(attackerAbility)) {
            attack = Math.floor(attack * 2);
        }

        if (
            attackerAbility === "guts" &&
            getStatus(attackerSide) !== "healthy"
        ) {
            attack = Math.floor(attack * 1.5);
        }

        if (attackerAbility === "hustle") {
            attack = Math.floor(attack * 1.5);
        }

        if (attackerItem === "choice-band") {
            attack = Math.floor(attack * 1.5);
        }

        if (
            attackerAbility === "wind-rider" &&
            attackerField.tailwind
        ) {
            attack = Math.floor(attack * STAGE_MULTIPLIERS["1"]);
        }

        if (
            defenderAbility === "marvel-scale" &&
            getStatus(defenderSide) !== "healthy"
        ) {
            defense = Math.floor(defense * 1.5);
        }

        if (defenderField.reflect && !criticalHit) {
            defense = Math.floor(defense * 2);
        }
    }
    else {
        attack = calculateRandomsStat(attacker.stats["special-attack"], attackerLevel);
        defense = calculateRandomsStat(defender.stats["special-defense"], defenderLevel);

        attack = Math.floor(attack * getRelevantBoostMultiplier(attackerSide, "spa", criticalHit, "attack"));
        defense = Math.floor(defense * getRelevantBoostMultiplier(defenderSide, "spd", criticalHit, "defense"));

        if (attackerItem === "choice-specs") {
            attack = Math.floor(attack * 1.5);
        }

        if (getWeather() === "sandstorm" && defender.types.includes("rock")) {
            defense = Math.floor(defense * 1.5);
        }

        if (defenderField.lightScreen && !criticalHit) {
            defense = Math.floor(defense * 2);
        }
    }

    if (defenderField.auroraVeil && !criticalHit) {
        defense = Math.floor(defense * 1.5);
    }

    if (defenderItem === "eviolite") {
        defense = Math.floor(defense * 1.5);
    }
    if (defenderItem === "assault-vest" && damageClass === "special") {
    defense = Math.floor(defense * 1.5);
}

    let finalModifier = 1;

    finalModifier *= getAbilityDamageModifier({
        attackerAbility,
        defenderAbility,
        attackerSide,
        defenderSide,
        move,
        effectiveType,
        power,
        effectiveness,
        criticalHit,
        remainingHP,
        defenderHP,
        damageClass
    });

    finalModifier *= getItemDamageModifier({
        attackerItem,
        effectiveType,
        damageClass,
        effectiveness
    });

    const weather = getWeather();

    if (weather === "rain") {
        if (effectiveType === "water") finalModifier *= 1.5;
        if (effectiveType === "fire") finalModifier *= 0.5;
    }

    if (weather === "sun") {
        if (effectiveType === "fire") finalModifier *= 1.5;
        if (effectiveType === "water") finalModifier *= 0.5;
    }

    const resistBerryType = RESIST_BERRIES[defenderItem];
    if (
        resistBerryType &&
        resistBerryType === effectiveType &&
        (effectiveness > 1 || resistBerryType === "normal")
    ) {
        finalModifier *= 0.5;
    }

    let critMultiplier = 1;
    if (criticalHit) {
        critMultiplier = CRIT_MULTIPLIER;
        if (attackerAbility === "sniper") critMultiplier *= SNIPER_CRIT_BONUS;
    }

    return calculateDamage({
        level: attackerLevel,
        power,
        attack: Math.max(1, attack),
        defense: Math.max(1, defense),
        stab: getSTAB(attacker.types, effectiveType, attackerAbility),
        effectiveness,
        finalModifier,
        critMultiplier
    });
}

function getRelevantBoostMultiplier(side, stat, criticalHit, role) {
    if (!criticalHit) return getBoostMultiplier(side, stat);

    const stage = getBoostStage(side, stat);

    if (role === "attack" && stage < 0) return 1;
    if (role === "defense" && stage > 0) return 1;

    return STAGE_MULTIPLIERS[String(stage)] || 1;
}

function hasLikelySecondaryEffect(moveName) {
    return [
        "flamethrower", "fire-blast", "ice-beam", "thunderbolt", "psychic",
        "shadow-ball", "sludge-bomb", "rock-slide", "crunch", "iron-head",
        "air-slash", "waterfall", "body-slam"
    ].includes(moveName);
}

function calculateEndTurnRecovery(pokemon, side, hp) {
    const item = normalizeText(document.getElementById(`${side}-item`).value);
    const ability = normalizeText(document.getElementById(`${side}-ability`).value);
    const weather = getWeather();
    const status = getStatus(side);

    let recovery = 0;

    if (item === "leftovers") {
        recovery += Math.floor(hp / 16);
    }

    if (item === "black-sludge") {
        recovery += pokemon.types.includes("poison")
            ? Math.floor(hp / 16)
            : -Math.floor(hp / 8);
    }

    if (ability === "rain-dish" && weather === "rain") {
        recovery += Math.floor(hp / 16);
    }

    if (ability === "dry-skin" && weather === "rain") {
        recovery += Math.floor(hp / 8);
    }

    if (ability === "dry-skin" && weather === "sun") {
        recovery -= Math.floor(hp / 8);
    }

    if (ability === "solar-power" && weather === "sun") {
        recovery -= Math.floor(hp / 8);
    }

    /*
        Magic Guard blocks residual/indirect damage, but keeps recovery
        already calculated above.
    */
    if (ability === "magic-guard") {
        return recovery;
    }

    if (status === "burned") {
        recovery -= Math.floor(hp / 8);
    }

    if (status === "poisoned") {
        if (ability === "poison-heal") {
            recovery += Math.floor(hp / 8);
        }
        else {
            recovery -= Math.floor(hp / 8);
        }
    }

    if (status === "badly-poisoned") {
        if (ability === "poison-heal") {
            recovery += Math.floor(hp / 8);
        }
        else {
            const toxicCounter = getToxicCounter(side);
            recovery -= Math.floor((hp * toxicCounter) / 16);
        }
    }

    if (weather === "sandstorm") {
        const immune = pokemon.types.includes("rock") ||
            pokemon.types.includes("ground") ||
            pokemon.types.includes("steel") ||
            ["sand-veil", "sand-rush", "sand-force", "overcoat", "magic-guard"].includes(ability);

        if (!immune) {
            recovery -= Math.floor(hp / 16);
        }
    }

    if (weather === "hail") {
        const immune = pokemon.types.includes("ice") ||
            ["ice-body", "snow-cloak", "overcoat", "magic-guard"].includes(ability);

        if (!immune) {
            recovery -= Math.floor(hp / 16);
        }

        if (ability === "ice-body") {
            recovery += Math.floor(hp / 16);
        }
    }

    return recovery;
}

function buildUnsupportedMoveCard(move, effectiveType = null) {
    const displayedType = effectiveType || getEffectiveMoveType(move);

    return `
        <div class="damage-card damage-card-compact">
            <div class="damage-header">
                <div>
                    <strong>${formatDisplayName(move.name)}</strong>
                </div>
                <div class="damage-move-type">${formatDisplayName(displayedType)}</div>
            </div>

            <div class="damage-detail-row">
                <span>${formatDisplayName(move.damage_class || "unknown")}</span>
                <span>BP: ${move.power && move.power > 0 ? move.power : "Var"}</span>
                <span>Acc: ${move.accuracy && move.accuracy > 0 ? `${move.accuracy}%` : "—"}</span>
                <span>Prio: ${getMovePriority(move)}</span>
            </div>

            <div class="damage-output-row">
                <strong>—</strong>
                <span class="damage-percent">Unsupported move</span>
                <span class="damage-ko immune">Needs custom logic</span>
            </div>

            <div class="damage-bar-wrapper">
                <div class="damage-bar damage-bar-low" style="width: 0%;"></div>
            </div>

            ${buildDamageNotesRow([])}
        </div>
    `;
}



function addUniqueNote(notes, note) {
    if (!note || notes.includes(note)) return;

    notes.push(note);
}

function getAppliedDamageModifierNotes(context) {
    const {
        move,
        damage,
        attacker,
        defender,
        attackerSide,
        defenderSide,
        attackerAbility,
        defenderAbility,
        attackerItem,
        defenderItem,
        effectiveType,
        effectivePower,
        effectiveness,
        criticalHit,
        defenderField
    } = context;

    const notes = [];
const moveName = normalizeText(move.name);
    const moveCategory = normalizeText(move.damage_class);
    const movePower = Number(move.power || 0);
    const weather = getWeather();

    const attackerCurrentHpPercent = getCurrentHpPercent(attackerSide);
    const defenderCurrentHpPercent = getCurrentHpPercent(defenderSide);

    getWeatherDamageModifierNotes({
        moveCategory,
        effectiveType,
        defender,
        defenderAbility
    }).forEach((note) => {
        addUniqueNote(notes, note);
    });

    getFieldDamageModifierNotes({
        move,
        attackerSide,
        defenderSide,
        attackerAbility,
        defenderField,
        moveCategory,
        criticalHit
    }).forEach((note) => {
        addUniqueNote(notes, note);
    });


    getDamageRelevantStatBoostNotes({
        move,
        attackerSide,
        defenderSide
    }).forEach((note) => {
        addUniqueNote(notes, note);
    });


    const attackerLevel = normalizeLevelValue(
        document.getElementById(`${attackerSide}-level`)?.value || 100
    );
    const attackerMaxHP = calculateRandomsHP(attacker.stats.hp, attackerLevel);

    /*
        Offensive item modifiers.
        These mirror getItemDamageModifier().
    */
    if (attackerItem === "life-orb" && damage.max > 0) {
        addUniqueNote(notes, `Life Orb: -${Math.floor(attackerMaxHP / 10)} HP`);
    }

    if (attackerItem === "choice-band" && moveCategory === "physical") {
        addUniqueNote(notes, "Choice Band active");
    }

    if (attackerItem === "choice-specs" && moveCategory === "special") {
        addUniqueNote(notes, "Choice Specs active");
    }

    if (attackerItem === "expert-belt" && effectiveness > 1) {
        addUniqueNote(notes, "Expert Belt active");
    }

    if (attackerItem === "muscle-band" && moveCategory === "physical") {
        addUniqueNote(notes, "Muscle Band active");
    }

    if (attackerItem === "wise-glasses" && moveCategory === "special") {
        addUniqueNote(notes, "Wise Glasses active");
    }

    const boostedItemType = getTypeBoostItemType(attackerItem);

    if (boostedItemType && boostedItemType === effectiveType) {
        addUniqueNote(notes, `${formatDisplayName(attackerItem)} active`);
    }

    /*
        Defensive item modifiers.
    */
    if (defenderItem === "assault-vest" && moveCategory === "special") {
        addUniqueNote(notes, "Defender Assault Vest active");
    }

    if (defenderItem === "eviolite") {
        addUniqueNote(notes, "Defender Eviolite active");
    }

    if (defenderItem === "air-balloon" && effectiveType === "ground") {
        addUniqueNote(notes, "Defender Air Balloon active");
    }

    const resistBerryByType = {
        "fire": "occa-berry",
        "water": "passho-berry",
        "electric": "wacan-berry",
        "grass": "rindo-berry",
        "ice": "yache-berry",
        "fighting": "chople-berry",
        "poison": "kebia-berry",
        "ground": "shuca-berry",
        "flying": "coba-berry",
        "psychic": "payapa-berry",
        "bug": "tanga-berry",
        "rock": "charti-berry",
        "ghost": "kasib-berry",
        "dragon": "haban-berry",
        "dark": "colbur-berry",
        "steel": "babiri-berry"
    };

    if (resistBerryByType[effectiveType] === defenderItem && effectiveness > 1) {
        addUniqueNote(notes, `${formatDisplayName(defenderItem)} active`);
    }

    /*
        Offensive ability modifiers.
        These mirror getAbilityDamageModifier() and other calc helpers.
    */
    if (attackerAbility === "technician" && movePower > 0 && movePower <= 60) {
        addUniqueNote(notes, "Technician active");
    }

    if (attackerAbility === "tough-claws" && CONTACT_MOVES.has(moveName)) {
        addUniqueNote(notes, "Tough Claws active");
    }

    if (attackerAbility === "iron-fist" && PUNCH_MOVES.has(moveName)) {
        addUniqueNote(notes, "Iron Fist active");
    }

    if (attackerAbility === "strong-jaw" && BITE_MOVES.has(moveName)) {
        addUniqueNote(notes, "Strong Jaw active");
    }

    if (attackerAbility === "reckless" && RECOIL_MOVES.has(moveName)) {
        addUniqueNote(notes, "Reckless active");
    }

    if (attackerAbility === "sheer-force" && move.secondary_effect_chance) {
        addUniqueNote(notes, "Sheer Force active");
    }

    if (attackerAbility === "sand-force" && weather === "sandstorm" && ["rock", "ground", "steel"].includes(effectiveType)) {
        addUniqueNote(notes, "Sand Force active");
    }

    if (attackerAbility === "solar-power" && weather === "sun" && moveCategory === "special") {
        addUniqueNote(notes, "Solar Power active");
    }

    if (attackerAbility === "hustle" && moveCategory === "physical") {
        addUniqueNote(notes, "Hustle active");
    }

    if (attackerAbility === "guts" && moveCategory === "physical" && getStatus(attackerSide) !== "healthy") {
        addUniqueNote(notes, "Guts active");
    }

    if (attackerAbility === "adaptability" && attacker.types.includes(effectiveType)) {
        addUniqueNote(notes, "Adaptability STAB");
    }

    if (attackerAbility === "tinted-lens" && effectiveness < 1 && effectiveness > 0) {
        addUniqueNote(notes, "Tinted Lens active");
    }

    if (attackerAbility === "sniper" && criticalHit) {
        addUniqueNote(notes, "Sniper active");
    }

    if (attackerAbility === "blaze" && effectiveType === "fire" && attackerCurrentHpPercent <= 33) {
        addUniqueNote(notes, "Blaze active");
    }

    if (attackerAbility === "torrent" && effectiveType === "water" && attackerCurrentHpPercent <= 33) {
        addUniqueNote(notes, "Torrent active");
    }

    if (attackerAbility === "overgrow" && effectiveType === "grass" && attackerCurrentHpPercent <= 33) {
        addUniqueNote(notes, "Overgrow active");
    }

    if (attackerAbility === "swarm" && effectiveType === "bug" && attackerCurrentHpPercent <= 33) {
        addUniqueNote(notes, "Swarm active");
    }

    if (attackerAbility === "flash-fire" && effectiveType === "fire") {
        addUniqueNote(notes, "Flash Fire may apply");
    }

    /*
        Attack/stat modifiers that are applied before the final damage modifier.
    */
    if (attackerAbility === "huge-power" && moveCategory === "physical") {
        addUniqueNote(notes, "Huge Power active");
    }

    if (attackerAbility === "pure-power" && moveCategory === "physical") {
        addUniqueNote(notes, "Pure Power active");
    }

    if (
        (attackerAbility === "swift-swim" && weather === "rain") ||
        (attackerAbility === "chlorophyll" && weather === "sun") ||
        (attackerAbility === "quick-feet" && getStatus(attackerSide) !== "healthy")
    ) {
        addUniqueNote(notes, `${formatDisplayName(attackerAbility)} affects Speed`);
    }

    /*
        Defensive ability modifiers.
    */
    if (defenderAbility === "thick-fat" && ["fire", "ice"].includes(effectiveType)) {
        addUniqueNote(notes, "Defender Thick Fat active");
    }

    if (defenderAbility === "heatproof" && effectiveType === "fire") {
        addUniqueNote(notes, "Defender Heatproof active");
    }

    if (defenderAbility === "dry-skin" && effectiveType === "fire") {
        addUniqueNote(notes, "Defender Dry Skin active");
    }

    if (defenderAbility === "solid-rock" && effectiveness > 1) {
        addUniqueNote(notes, "Defender Solid Rock active");
    }

    if (defenderAbility === "filter" && effectiveness > 1) {
        addUniqueNote(notes, "Defender Filter active");
    }

    if (defenderAbility === "multiscale" && defenderCurrentHpPercent >= 100) {
        addUniqueNote(notes, "Defender Multiscale active");
    }

    if (defenderAbility === "marvel-scale" && moveCategory === "physical" && getStatus(defenderSide) !== "healthy") {
        addUniqueNote(notes, "Defender Marvel Scale active");
    }

    if (defenderAbility === "wonder-guard" && effectiveness <= 1) {
        addUniqueNote(notes, "Defender Wonder Guard active");
    }

    /*
        Variable base power modifiers.
    */
    if (effectivePower !== movePower && movePower > 0) {
        addUniqueNote(notes, `Adjusted BP: ${effectivePower}`);
    }

    return notes;
}

function getRelevantModifierNotes(context) {
    return getAppliedDamageModifierNotes(context);
}











function buildDamageNotesRow(notes) {
    const noteText = Array.isArray(notes) && notes.length > 0
        ? notes.join(" · ")
        : "";

    return `
        <div class="damage-extra compact-extra ${noteText ? "" : "is-empty"}">
            ${noteText || "&nbsp;"}
        </div>
    `;
}





function buildDamageCard(data) {
    const {
        move,
        damage,
        remainingHP,
        defenderHP,
        hazardDamage,
        endTurnRecovery,
        effectiveness,
        abilityImmune,
        attacker,
        attackerSide,
        attackerItem,
        effectiveType = move.type,
        effectivePower
    } = data;

    const minPercentNumber = damage.min / remainingHP * 100;
    const maxPercentNumber = damage.max / remainingHP * 100;
    const averageDamage = damage.rolls.reduce((total, roll) => total + roll, 0) / damage.rolls.length;
    const averagePercent = averageDamage / remainingHP * 100;

    const priority = getMovePriority(move);
    const priorityText = priority > 0 ? `<span class="priority-badge">+${priority}</span>` : "";

    const attackerAbility = normalizeText(
        document.getElementById(`${attackerSide}-ability`).value
    );

    const stabMultiplier = getSTAB(
        attacker.types,
        effectiveType,
        attackerAbility
    );

    const stabText = stabMultiplier > 1
        ? `<span class="stab-badge">STAB ×${stabMultiplier}</span>`
        : "";

    const category = formatDisplayName(move.damage_class || "unknown");

    const powerText = effectivePower && effectivePower > 0
        ? effectivePower
        : "Var";

    const accuracyText = move.accuracy && move.accuracy > 0
        ? `${move.accuracy}%`
        : "—";

    const priorityInfo = priority !== 0
        ? `${priority > 0 ? "+" : ""}${priority}`
        : "0";

    let barClass = "damage-bar-low";

    if (maxPercentNumber >= 100) barClass = "damage-bar-ohko";
    else if (maxPercentNumber >= 70) barClass = "damage-bar-high";
    else if (maxPercentNumber >= 40) barClass = "damage-bar-medium";

    const ohkoRolls = damage.rolls.filter(roll => roll >= remainingHP).length;
    const twoHkoRolls = damage.rolls.filter(roll => roll * 2 >= remainingHP).length;

    let koText = "Possible 3HKO";
    let koClass = "threehko";

    if (damage.max === 0) {
        koText = "No damage";
        koClass = "immune";
    }
    else if (ohkoRolls === 16) {
        koText = "Guaranteed OHKO";
        koClass = "ohko";
    }
    else if (ohkoRolls > 0) {
        koText = `${(ohkoRolls / 16 * 100).toFixed(1)}% chance to OHKO`;
        koClass = "ohko";
    }
    else if (twoHkoRolls === 16) {
        koText = "Guaranteed 2HKO";
        koClass = "twohko";
    }
    else if (twoHkoRolls > 0) {
        koText = `${(twoHkoRolls / 16 * 100).toFixed(1)}% chance to 2HKO`;
        koClass = "twohko";
    }

    let typeText = `Neutral ×${effectiveness}`;
    let effectivenessClass = "neutral-effective";

    if (abilityImmune || effectiveness === 0) {
        typeText = abilityImmune ? "Immune by ability" : "Immune ×0";
        effectivenessClass = "immune";
    }
    else if (effectiveness >= 2) {
        typeText = `Super effective ×${effectiveness}`;
        effectivenessClass = "super-effective";
    }
    else if (effectiveness < 1) {
        typeText = `Not very effective ×${effectiveness}`;
        effectivenessClass = "not-effective";
    }

    const extraNotes = getAppliedDamageModifierNotes({
        move,
        damage,
        attacker,
        defender: data.defender,
        attackerSide,
        defenderSide: data.defenderSide,
        attackerAbility,
        defenderAbility: data.defenderAbility,
        attackerItem,
        defenderItem: data.defenderItem,
        effectiveType,
        effectivePower,
        effectiveness,
        criticalHit: Boolean(data.criticalHit),
        defenderField: data.defenderField
    });

    if (hazardDamage > 0) {
        const hazardNote = getHazardDamageNote(hazardDamage, defenderHP);

        if (hazardNote) {
            extraNotes.push(hazardNote);
        }
    }

    if (endTurnRecovery > 0) {
        extraNotes.push(`Recovery: +${endTurnRecovery} HP`);
    }
    else if (endTurnRecovery < 0) {
        extraNotes.push(`Residual: ${endTurnRecovery} HP`);
    }

    const recoilRatio = RECOIL_MOVES.get(move.name);

    if (recoilRatio && damage.max > 0) {
        extraNotes.push(`Recoil: -${Math.floor(damage.max * recoilRatio)} HP`);
    }

    const drainRatio = DRAIN_MOVES.get(move.name);

    if (drainRatio && damage.max > 0) {
        extraNotes.push(`Drain: +${Math.floor(damage.max * drainRatio)} HP`);
    }

    if (MULTI_HIT_MOVES.has(move.name)) {
        extraNotes.push("Multi-hit calculated as one hit");
    }

    const extraHtml = buildDamageNotesRow(extraNotes);

    return `
        <div class="damage-card damage-card-compact">
            <div class="damage-header">
                <div>
                    <strong>${formatDisplayName(move.name)}</strong>
                    ${priorityText}
                    ${stabText}
                </div>
                <div class="damage-move-type"><span class="type-chip type-${normalizeText(effectiveType).replace(/[^a-z-]/g, "")}">${formatDisplayName(effectiveType)}</span></div>
            </div>

            <div class="damage-detail-row">
                <span class="effectiveness-badge ${effectivenessClass}">${typeText}</span>
                <span>${category}</span>
                <span>BP: ${powerText}</span>
                <span>Acc: ${accuracyText}</span>
                <span>Prio: ${priorityInfo}</span>
            </div>

            <div class="damage-output-row">
                <strong>${damage.min} - ${damage.max}</strong>
                <span class="damage-percent">(${minPercentNumber.toFixed(1)}% - ${maxPercentNumber.toFixed(1)}%)</span>
                <span>Avg: ${averagePercent.toFixed(1)}%</span>
                <span class="damage-ko ${koClass}">${koText}</span>
            </div>

            <div class="damage-bar-wrapper" title="Solid = minimum roll, light = maximum roll">
                <div class="damage-bar-range ${barClass}" style="width: ${clamp(maxPercentNumber, 0, 100)}%;"></div>
                <div class="damage-bar ${barClass}" style="width: ${clamp(minPercentNumber, 0, 100)}%;"></div>
            </div>

            ${extraHtml}
        </div>
    `;
}



/* =========================================================
   SECTION: CORE DAMAGE FORMULA
   Gen-style 16 damage rolls.
   ========================================================= */

function calculateDamage({ level, power, attack, defense, stab, effectiveness, finalModifier, critMultiplier = 1 }) {
    const baseDamage = Math.floor(
        Math.floor(
            Math.floor((2 * level) / 5 + 2) * power * attack / defense
        ) / 50
    ) + 2;

    // Same order as the games: critical -> random roll -> STAB -> type -> other modifiers,
    // flooring after every step (avoids the +-1 drift of multiplying everything at once).
    const rolls = [];
    const afterCrit = Math.floor(baseDamage * critMultiplier);

    for (let random = 85; random <= 100; random++) {
        let damage = Math.floor(afterCrit * random / 100);
        damage = Math.floor(damage * stab);
        damage = Math.floor(damage * effectiveness);
        damage = Math.floor(damage * finalModifier);

        if (effectiveness > 0 && finalModifier > 0) {
            damage = Math.max(1, damage);
        }

        rolls.push(damage);
    }

    return {
        min: Math.min(...rolls),
        max: Math.max(...rolls),
        rolls
    };
}

function getSTAB(attackerTypes, moveType, ability) {
    if (!attackerTypes.includes(moveType)) return 1;
    return ability === "adaptability" ? 2 : 1.5;
}

function getTypeEffectiveness(moveType, defenderTypes) {
    let multiplier = 1;

    defenderTypes.forEach(type => {
        const effectiveness = TYPE_CHART[moveType]?.[type];

        if (effectiveness !== undefined) {
            multiplier *= effectiveness;
        }
    });

    return multiplier;
}

function calculateHP(base, iv, ev, level) {
    return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
}

function calculateStat(base, iv, ev, level) {
    return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + 5;
}


function injectMainCalculatorDropdownStyles() {
    if (document.getElementById("main-calculator-dropdown-styles")) return;

    const style = document.createElement("style");
    style.id = "main-calculator-dropdown-styles";
    style.textContent = `
        .main-autocomplete-dropdown {
            display: none;
            position: fixed;
            z-index: 40000;
            max-height: 240px;
            overflow-y: auto;
            background: #111111;
            border: 1px solid #3a3a3a;
            border-radius: 5px;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
        }

        .main-autocomplete-dropdown.is-open {
            display: block;
        }

        .main-autocomplete-option {
            padding: 5px 7px;
            cursor: pointer;
            border-bottom: 1px solid #222;
            font-size: 12px;
            color: #f0f0f0;
        }

        .main-autocomplete-option:hover {
            background: #242424;
        }

        .main-autocomplete-option:last-child {
            border-bottom: none;
        }

        .main-autocomplete-empty {
            padding: 8px;
            color: #999999;
            font-size: 12px;
        }
    `;

    document.head.appendChild(style);
}

/* =========================================================
   SECTION: MAIN CALCULATOR INPUT DROPDOWNS
   Replaces native datalist behaviour for item/ability/moves so clicking
   a filled input still shows the full available list.
   ========================================================= */

function getMainInputAutocompleteOptions(inputId) {
    const side = inputId.startsWith("left-") ? "left" : "right";
    const pokemon = getPokemon(`${side}-pokemon`);

    if (inputId === `${side}-item`) {
        return allItemsData.map((item) => ({
            value: formatDisplayName(item.name),
            normalized: normalizeText(item.name)
        }));
    }

    if (inputId === `${side}-ability`) {
        /*
            Always return every ability of the selected Pokémon.
            The openMainInputAutocomplete(..., true) call ignores the current input
            value on click/focus, so clicking an already selected ability shows
            the full ability list again.
        */
        return (pokemon?.abilities || []).map((ability) => ({
            value: formatDisplayName(ability),
            normalized: normalizeText(ability)
        }));
    }

    if (inputId.startsWith(`${side}-move`)) {
        const currentSlot = getMoveSlotIndexFromInputId(inputId);

        const alreadyUsedMoves = new Set(
            getCalculatorSideMoves(side)
                .filter((entry) => entry.slot !== currentSlot)
                .map((entry) => entry.value)
                .filter(Boolean)
        );

        return (pokemon?.moves || [])
            .map((move) => ({
                value: formatDisplayName(move),
                normalized: normalizeText(move)
            }))
            .filter((option) => !alreadyUsedMoves.has(option.normalized));
    }

    return [];
}

function getMainAutocompleteDropdown() {
    let dropdown = document.getElementById("main-autocomplete-dropdown");

    if (dropdown) return dropdown;

    dropdown = document.createElement("div");
    dropdown.id = "main-autocomplete-dropdown";
    dropdown.className = "main-autocomplete-dropdown";

    document.body.appendChild(dropdown);

    return dropdown;
}

function openMainInputAutocomplete(inputId, showFullList = true) {
    const input = document.getElementById(inputId);
    const dropdown = getMainAutocompleteDropdown();

    if (!input || !dropdown) return;

    /*
        showFullList=true on focus/click:
        - Ability: shows all abilities of the selected Pokémon
        - Item: shows all items
        - Move: shows all legal moves except moves already used in other slots
    */
    const allOptions = getMainInputAutocompleteOptions(inputId);
    const search = showFullList ? "" : normalizeText(input.value);

    const filteredOptions = allOptions
        .filter((option) => {
            if (!search) return true;

            return option.normalized.includes(search) ||
                normalizeText(option.value).includes(search);
        })
        .slice(0, 180);

    dropdown.innerHTML = "";

    if (filteredOptions.length === 0) {
        dropdown.innerHTML = `<div class="main-autocomplete-empty">No options available</div>`;
    }
    else {
        filteredOptions.forEach((option) => {
            const optionElement = document.createElement("div");
            optionElement.className = "main-autocomplete-option";
            optionElement.textContent = option.value;

            optionElement.addEventListener("mousedown", (event) => {
                event.preventDefault();

                input.value = option.value;
                closeMainInputAutocomplete();

                if (inputId.includes("-move")) {
                    enforceNoRepeatedMoveInCalculator(inputId);
                }

                updateBattleCalc();
            });

            dropdown.appendChild(optionElement);
        });
    }

    const rect = input.getBoundingClientRect();

    dropdown.style.left = `${rect.left}px`;
    dropdown.style.top = `${rect.bottom + 3}px`;
    dropdown.style.width = `${rect.width}px`;

    dropdown.classList.add("is-open");
}

function closeMainInputAutocomplete() {
    const dropdown = document.getElementById("main-autocomplete-dropdown");

    if (dropdown) {
        dropdown.classList.remove("is-open");
    }
}

function attachMainInputAutocomplete(inputId) {
    const input = document.getElementById(inputId);

    if (!input) return;

    /*
        Always remove the native datalist. This is intentional:
        native datalist filters by the current value and often shows only the
        selected ability/move. Our custom dropdown controls the full list.
    */
    input.removeAttribute("list");
    input.setAttribute("autocomplete", "off");

    if (input.dataset.mainAutocompleteAttached === "true") return;

    input.dataset.mainAutocompleteAttached = "true";

    input.addEventListener("focus", () => openMainInputAutocomplete(inputId, true));
    input.addEventListener("click", () => openMainInputAutocomplete(inputId, true));

    input.addEventListener("input", () => {
        openMainInputAutocomplete(inputId, false);

        if (inputId.includes("-move")) {
            enforceNoRepeatedMoveInCalculator(inputId);
        }
    });

    input.addEventListener("change", () => {
        if (inputId.includes("-move")) {
            enforceNoRepeatedMoveInCalculator(inputId);
        }

        updateBattleCalc();
    });
}


function getSideFromInputId(inputId) {
    if (inputId.startsWith("left-")) return "left";
    if (inputId.startsWith("right-")) return "right";

    return "";
}

function getMoveSlotIndexFromInputId(inputId) {
    const match = inputId.match(/move(\d)$/);

    return match ? Number(match[1]) : 0;
}

function getCalculatorSideMoves(side) {
    const moves = [];

    for (let i = 1; i <= 4; i++) {
        const input = document.getElementById(`${side}-move${i}`);

        moves.push({
            id: `${side}-move${i}`,
            slot: i,
            value: normalizeText(input?.value || "")
        });
    }

    return moves;
}

function findRepeatedMoveOnSide(side, changedInputId = "") {
    const moves = getCalculatorSideMoves(side)
        .filter((entry) => entry.value);

    const changedSlot = getMoveSlotIndexFromInputId(changedInputId);
    const repeated = moves.find((entry) =>
        moves.some((other) =>
            other.id !== entry.id &&
            other.value === entry.value &&
            (!changedSlot || entry.slot === changedSlot)
        )
    );

    if (repeated) return repeated;

    return moves.find((entry, index) =>
        moves.findIndex((other) => other.value === entry.value) !== index
    );
}

function clearCalculatorValidationWarning(side) {
    const output = document.getElementById(`${side}-damage-info`);

    if (!output) return;

    output.innerHTML = "";
}

function showCalculatorValidationWarning(side, message) {
    const output = document.getElementById(`${side}-damage-info`);

    if (!output) return;

    output.innerHTML = `
        <div class="damage-card">
            <div class="damage-ko immune">${message}</div>
        </div>
    `;
}

function enforceNoRepeatedMoveInCalculator(changedInputId) {
    const side = getSideFromInputId(changedInputId);

    if (!side) return true;

    const changedInput = document.getElementById(changedInputId);
    const repeatedMove = findRepeatedMoveOnSide(side, changedInputId);

    if (!repeatedMove) return true;

    if (changedInput && repeatedMove.id === changedInputId) {
        const repeatedName = changedInput.value;

        changedInput.value = "";
        showCalculatorValidationWarning(
            side,
            `Repeated move removed: ${repeatedName}. A set cannot use the same move twice.`
        );
    }
    else {
        showCalculatorValidationWarning(
            side,
            "A set cannot use the same move twice."
        );
    }

    return false;
}

function hasRepeatedMovesInCalculator(side) {
    return Boolean(findRepeatedMoveOnSide(side));
}


function initializeMainCalculatorInputDropdowns() {
    injectMainCalculatorDropdownStyles();

    ["left", "right"].forEach((side) => {
        attachMainInputAutocomplete(`${side}-item`);
        attachMainInputAutocomplete(`${side}-ability`);

        for (let i = 1; i <= 4; i++) {
            attachMainInputAutocomplete(`${side}-move${i}`);
        }
    });
}


/* =========================================================
   SECTION: ADD RANDOMS SET UI
   Creates the set submission UI dynamically to avoid requiring
   manual HTML/CSS edits for this feature.
   ========================================================= */

async function initializeApp() {
    initializeBoostSelectors();
    initializeLevelListeners();
    initializeCurrentHpListeners();

    try {
        showGlobalWarning("Loading calculator data...");

        await Promise.all([
            loadMovesData(),
            loadPokemonList(),
            loadItemList()
        ]);

        await loadRandomSetsData();

        initializeMainCalculatorInputDropdowns();
        updateToxicCounterVisibility();

        const restoredState = loadCalculatorState();

        const speedInfo = document.getElementById("speed-info");

        if (speedInfo && !restoredState) {
            speedInfo.innerHTML = "Select both Pokémon to start calculating.";
        }

        clearGlobalWarning();
    }
    catch (error) {
        console.error("Failed to load application data:", error);

        showGlobalWarning(
            "Could not load calculator data. Check if the backend is running and refresh the page."
        );

        const speedInfo = document.getElementById("speed-info");

        if (speedInfo) {
            speedInfo.innerHTML = `
                <strong>Data loading error</strong><br>
                Check if the Flask backend is running or open this project through Live Server instead of opening the HTML file directly.
            `;
        }
    }
}


document.addEventListener("click", (event) => {
    if (!event.target.closest(".set-search-wrapper")) {
        closePokemonSetDropdowns();
    }
});

document.addEventListener("DOMContentLoaded", () => {
    updateToxicCounterVisibility();
});

initializeApp();

document.addEventListener("click", (event) => {
    if (!event.target.closest("#main-autocomplete-dropdown") &&
        !event.target.closest(".pokemon-input")) {
        closeMainInputAutocomplete();
    }
});

/* =========================================================
   SECTION: DEV-ONLY DAMAGE TESTS
   =========================================================
   Console usage:
   runDamageTestCases()

   These tests are intentionally not shown in the UI.
   They only write results to the browser console.
*/

function getDevTestElementValue(id) {
    const element = document.getElementById(id);

    if (!element) return null;

    if (element.type === "checkbox") {
        return element.checked;
    }

    return element.value;
}

function setDevTestElementValue(id, value) {
    const element = document.getElementById(id);

    if (!element) return;

    if (element.type === "checkbox") {
        element.checked = Boolean(value);
        return;
    }

    element.value = value;
}

function captureDevTestCalculatorState() {
    const state = {};

    getCalculatorStateFieldIds().forEach((id) => {
        state[id] = getDevTestElementValue(id);
    });

    return state;
}

function restoreDevTestCalculatorState(state) {
    Object.entries(state).forEach(([id, value]) => {
        setDevTestElementValue(id, value);
    });

    updateToxicCounterVisibility();

    ["left", "right"].forEach((side) => {
        updatePokemonPanel(side, {
            preserveAbility: true,
            preserveMoves: true
        });

        syncSelectedSetInfoFromCurrentFields(side);
    });

    updateBattleCalc();
}

function getFirstAvailablePokemonName(excludeName = "") {
    const excluded = normalizeText(excludeName);

    return allPokemonData.find((pokemon) => {
        return pokemon?.name && pokemon.name !== excluded;
    })?.name || "";
}

function getFirstPokemonWithMove(moveName) {
    const normalizedMove = normalizeText(moveName);

    return allPokemonData.find((pokemon) => {
        return Array.isArray(pokemon.moves) && pokemon.moves.includes(normalizedMove);
    });
}

function getFirstPokemonWithAbility(abilityName) {
    const normalizedAbility = normalizeText(abilityName);

    return allPokemonData.find((pokemon) => {
        return Array.isArray(pokemon.abilities) &&
            pokemon.abilities.map(normalizeText).includes(normalizedAbility);
    });
}

function setupDevTestSide(side, config = {}) {
    const {
        pokemon,
        item = "",
        ability = "",
        moves = [],
        level = 100,
        hp = 100,
        status = "healthy",
        boosts = {}
    } = config;

    const pokemonInput = document.getElementById(`${side}-pokemon`);

    if (pokemonInput) {
        pokemonInput.value = formatDisplayName(pokemon);
    }

    updatePokemonPanel(side, {
        preserveAbility: true,
        preserveMoves: true
    });

    setDevTestElementValue(`${side}-item`, item ? formatDisplayName(item) : "");
    setDevTestElementValue(`${side}-ability`, ability ? formatDisplayName(ability) : "");
    setDevTestElementValue(`${side}-level`, level);
    setDevTestElementValue(`${side}-current-hp`, hp);
    setDevTestElementValue(`${side}-status`, status);

    ["atk", "def", "spa", "spd", "spe"].forEach((stat) => {
        setDevTestElementValue(`${side}-${stat}-boost`, boosts[stat] || 0);
    });

    for (let index = 1; index <= 4; index++) {
        const move = moves[index - 1] || "";

        setDevTestElementValue(
            `${side}-move${index}`,
            move ? formatDisplayName(move) : ""
        );
    }

    selectedSetIdentityBySide[side] = null;
    updateSelectedSetInfo(side, null);
}

function resetDevTestField() {
    clearBattleField({ update: false });

    ["left", "right"].forEach((side) => {
        ["tailwind", "reflect", "light-screen", "aurora-veil", "stealth-rock"].forEach((field) => {
            setDevTestElementValue(`${side}-${field}`, false);
        });

        setDevTestElementValue(`${side}-spikes-layer`, "0");
        setDevTestElementValue(`${side}-toxic-spikes-layer`, "0");
    });

    setDevTestElementValue("weather", "none");
    setDevTestElementValue("critical-hit", false);
    setDevTestElementValue("trick-room", false);
}

function prepareDevDamageScenario(config = {}) {
    const attackerPokemon = normalizeText(config.attackerPokemon);
    const defenderPokemon = normalizeText(config.defenderPokemon);

    setupDevTestSide("left", {
        pokemon: attackerPokemon,
        item: config.attackerItem || "",
        ability: config.attackerAbility || "",
        moves: [config.move],
        level: config.attackerLevel || 100,
        hp: config.attackerHp ?? 100,
        status: config.attackerStatus || "healthy",
        boosts: config.attackerBoosts || {}
    });

    setupDevTestSide("right", {
        pokemon: defenderPokemon,
        item: config.defenderItem || "",
        ability: config.defenderAbility || "",
        moves: [config.defenderMove || config.move],
        level: config.defenderLevel || 100,
        hp: config.defenderHp ?? 100,
        status: config.defenderStatus || "healthy",
        boosts: config.defenderBoosts || {}
    });

    resetDevTestField();

    if (config.weather) {
        setDevTestElementValue("weather", config.weather);
    }

    if (config.criticalHit !== undefined) {
        setDevTestElementValue("critical-hit", Boolean(config.criticalHit));
    }

    if (config.reflect !== undefined) {
        setDevTestElementValue("right-reflect", Boolean(config.reflect));
    }

    if (config.lightScreen !== undefined) {
        setDevTestElementValue("right-light-screen", Boolean(config.lightScreen));
    }

    if (config.auroraVeil !== undefined) {
        setDevTestElementValue("right-aurora-veil", Boolean(config.auroraVeil));
    }

    if (config.stealthRock !== undefined) {
        setDevTestElementValue("right-stealth-rock", Boolean(config.stealthRock));
    }

    if (config.rightTailwind !== undefined) {
        setDevTestElementValue("right-tailwind", Boolean(config.rightTailwind));
    }

    if (config.leftTailwind !== undefined) {
        setDevTestElementValue("left-tailwind", Boolean(config.leftTailwind));
    }

    updatePokemonPanel("left", {
        preserveAbility: true,
        preserveMoves: true
    });

    updatePokemonPanel("right", {
        preserveAbility: true,
        preserveMoves: true
    });
}

function getDevScenarioDamage(config = {}) {
    prepareDevDamageScenario(config);

    const attacker = getPokemon("left-pokemon");
    const defender = getPokemon("right-pokemon");
    const move = getMoveFromInput("left-move1");

    if (!attacker || !defender || !move) {
        return null;
    }

    const attackerLevel = normalizeLevelValue(
        document.getElementById("left-level")?.value || 100
    );

    const defenderLevel = normalizeLevelValue(
        document.getElementById("right-level")?.value || 100
    );

    const defenderHP = calculateRandomsHP(defender.stats.hp, defenderLevel);
    const defenderCurrentHP = Math.max(
        1,
        Math.floor(defenderHP * getCurrentHpPercent("right") / 100)
    );

    const attackerAbility = normalizeText(document.getElementById("left-ability").value);
    const defenderAbility = normalizeText(document.getElementById("right-ability").value);
    const attackerItem = normalizeText(document.getElementById("left-item").value);
    const defenderItem = normalizeText(document.getElementById("right-item").value);
    const defenderField = getSideField("right");
    const criticalHit = document.getElementById("critical-hit").checked;
    const hazardDamage = getHazardDamage(defender, "right", defenderHP);
    const remainingHP = Math.max(1, defenderCurrentHP - hazardDamage);
    const effectiveType = getEffectiveMoveType(move);
    let effectiveness = getTypeEffectiveness(effectiveType, defender.types);
    const abilityImmune = isImmuneByAbility("left", "right", effectiveType);

    if (abilityImmune) {
        effectiveness = 0;
    }

    if (
        defenderAbility === "wonder-guard" &&
        effectiveness <= 1
    ) {
        effectiveness = 0;
    }

    if (effectiveness > 1 && ["filter", "solid-rock"].includes(defenderAbility)) {
        effectiveness *= 0.75;
    }

    const basePower = getMovePower(move, attacker, defender, "left", "right");
    const effectivePower = getEffectiveMovePower({
        attacker,
        defender,
        move,
        power: basePower,
        attackerItem,
        defenderItem,
        attackerSide: "left",
        defenderSide: "right",
        defenderHP,
        remainingHP
    });

    const damage = effectiveness === 0
        ? { min: 0, max: 0, rolls: Array(16).fill(0) }
        : calculateMoveDamage({
            attacker,
            defender,
            move,
            power: effectivePower,
            effectiveType,
            attackerSide: "left",
            defenderSide: "right",
            attackerLevel,
            defenderLevel,
            attackerAbility,
            defenderAbility,
            attackerItem,
            defenderItem,
            defenderField,
            criticalHit,
            effectiveness,
            defenderHP,
            remainingHP
        });

    return {
        damage,
        attacker,
        defender,
        move,
        defenderHP,
        remainingHP,
        hazardDamage,
        effectivePower,
        effectiveness
    };
}

function compareDevDamageModifier(test) {
    const baseResult = getDevScenarioDamage(test.base);
    const modifiedResult = getDevScenarioDamage(test.modified);

    if (!baseResult?.damage || !modifiedResult?.damage) {
        return {
            name: test.name,
            passed: false,
            baseMax: null,
            modifiedMax: null,
            message: "Could not calculate one of the scenarios."
        };
    }

    const baseMax = baseResult.damage.max;
    const modifiedMax = modifiedResult.damage.max;
    const relation = test.relation || "greater";

    let passed = false;

    if (relation === "greater") {
        passed = modifiedMax > baseMax;
    }
    else if (relation === "lower") {
        passed = modifiedMax < baseMax;
    }
    else if (relation === "equal") {
        passed = modifiedMax === baseMax;
    }

    return {
        name: test.name,
        passed,
        baseMax,
        modifiedMax,
        message: passed
            ? "OK"
            : `Expected modified damage to be ${relation} than base damage.`
    };
}

function runDamageTestCases() {
    if (!allPokemonData.length || !allMovesData.length) {
        console.warn("Damage tests cannot run yet. Wait until calculator data finishes loading.");
        return [];
    }

    const originalState = captureDevTestCalculatorState();

    const attacker = getFirstPokemonWithMove("body-slam") || allPokemonData[0];
    const defender = allPokemonData.find((pokemon) => pokemon.name !== attacker.name) || allPokemonData[1];
    const specialAttacker = getFirstPokemonWithMove("water-gun") || getFirstPokemonWithMove("surf") || attacker;
    const fireAttacker = getFirstPokemonWithMove("flamethrower") || getFirstPokemonWithMove("fire-blast") || attacker;
    const electroBallAttacker = getFirstPokemonWithMove("electro-ball");
    const windRiderAttacker = getFirstPokemonWithAbility("wind-rider");

    const physicalMove = (attacker.moves || []).includes("body-slam") ? "body-slam" : attacker.moves?.[0];
    const waterMove = (specialAttacker.moves || []).includes("water-gun") ? "water-gun" : ((specialAttacker.moves || []).includes("surf") ? "surf" : specialAttacker.moves?.[0]);
    const fireMove = (fireAttacker.moves || []).includes("flamethrower") ? "flamethrower" : ((fireAttacker.moves || []).includes("fire-blast") ? "fire-blast" : fireAttacker.moves?.[0]);

    const tests = [
        {
            name: "Choice Band increases physical damage",
            relation: "greater",
            base: {
                attackerPokemon: attacker.name,
                defenderPokemon: defender.name,
                move: physicalMove
            },
            modified: {
                attackerPokemon: attacker.name,
                defenderPokemon: defender.name,
                move: physicalMove,
                attackerItem: "choice-band"
            }
        },
        {
            name: "Reflect lowers physical damage",
            relation: "lower",
            base: {
                attackerPokemon: attacker.name,
                defenderPokemon: defender.name,
                move: physicalMove
            },
            modified: {
                attackerPokemon: attacker.name,
                defenderPokemon: defender.name,
                move: physicalMove,
                reflect: true
            }
        },
        {
            name: "Critical hit ignores Reflect",
            relation: "greater",
            base: {
                attackerPokemon: attacker.name,
                defenderPokemon: defender.name,
                move: physicalMove,
                reflect: true
            },
            modified: {
                attackerPokemon: attacker.name,
                defenderPokemon: defender.name,
                move: physicalMove,
                reflect: true,
                criticalHit: true
            }
        },
        {
            name: "Atk +2 increases physical damage",
            relation: "greater",
            base: {
                attackerPokemon: attacker.name,
                defenderPokemon: defender.name,
                move: physicalMove
            },
            modified: {
                attackerPokemon: attacker.name,
                defenderPokemon: defender.name,
                move: physicalMove,
                attackerBoosts: { atk: 2 }
            }
        },
        {
            name: "Def +2 lowers physical damage",
            relation: "lower",
            base: {
                attackerPokemon: attacker.name,
                defenderPokemon: defender.name,
                move: physicalMove
            },
            modified: {
                attackerPokemon: attacker.name,
                defenderPokemon: defender.name,
                move: physicalMove,
                defenderBoosts: { def: 2 }
            }
        },
        {
            name: "Rain boosts Water damage",
            relation: "greater",
            base: {
                attackerPokemon: specialAttacker.name,
                defenderPokemon: defender.name,
                move: waterMove
            },
            modified: {
                attackerPokemon: specialAttacker.name,
                defenderPokemon: defender.name,
                move: waterMove,
                weather: "rain"
            }
        },
        {
            name: "Sun weakens Water damage",
            relation: "lower",
            base: {
                attackerPokemon: specialAttacker.name,
                defenderPokemon: defender.name,
                move: waterMove
            },
            modified: {
                attackerPokemon: specialAttacker.name,
                defenderPokemon: defender.name,
                move: waterMove,
                weather: "sun"
            }
        },
        {
            name: "Sun boosts Fire damage",
            relation: "greater",
            base: {
                attackerPokemon: fireAttacker.name,
                defenderPokemon: defender.name,
                move: fireMove
            },
            modified: {
                attackerPokemon: fireAttacker.name,
                defenderPokemon: defender.name,
                move: fireMove,
                weather: "sun"
            }
        }
    ];

    if (electroBallAttacker) {
        tests.push({
            name: "Tailwind affects Electro Ball damage",
            relation: "greater",
            base: {
                attackerPokemon: electroBallAttacker.name,
                defenderPokemon: defender.name,
                move: "electro-ball"
            },
            modified: {
                attackerPokemon: electroBallAttacker.name,
                defenderPokemon: defender.name,
                move: "electro-ball",
                leftTailwind: true
            }
        });
    }

    if (windRiderAttacker) {
        const windRiderPhysicalMove = (windRiderAttacker.moves || [])
            .find((moveName) => {
                const move = movesByName.get(moveName);

                return move && normalizeText(move.damage_class) === "physical";
            });

        if (windRiderPhysicalMove) {
            tests.push({
                name: "Wind Rider + Tailwind increases physical damage",
                relation: "greater",
                base: {
                    attackerPokemon: windRiderAttacker.name,
                    defenderPokemon: defender.name,
                    move: windRiderPhysicalMove,
                    attackerAbility: "wind-rider"
                },
                modified: {
                    attackerPokemon: windRiderAttacker.name,
                    defenderPokemon: defender.name,
                    move: windRiderPhysicalMove,
                    attackerAbility: "wind-rider",
                    leftTailwind: true
                }
            });
        }
    }

    let results = [];

    try {
        results = tests.map(compareDevDamageModifier);

        const displayResults = results.map((result) => ({
            Test: result.name,
            Status: result.passed ? "✅ PASS" : "❌ FAIL",
            "Base Max": result.baseMax,
            "Modified Max": result.modifiedMax,
            Message: result.message
        }));

        console.table(displayResults);

        const failedResults = results.filter((result) => !result.passed);

        if (failedResults.length === 0) {
            console.info(`✅ All ${results.length} damage tests passed.`);
        }
        else {
            console.warn(`❌ ${failedResults.length}/${results.length} damage tests failed.`, failedResults);
        }
    }
    finally {
        restoreDevTestCalculatorState(originalState);
    }

    return results;
}

/* =========================================================
   SECTION: DEV-ONLY MODIFIER COVERAGE REPORT
   =========================================================
   Console usage:
   runModifierCoverageReport()

   This does not appear in the UI.
   It only reports support/coverage in the browser console.
*/

function getModifierCoverageRows() {
    return [
        /*
            Items
        */
        { category: "Item", name: "Life Orb", status: "supported", area: "damage + recoil note" },
        { category: "Item", name: "Choice Band", status: "supported", area: "physical attack modifier" },
        { category: "Item", name: "Choice Specs", status: "supported", area: "special attack modifier" },
        { category: "Item", name: "Choice Scarf", status: "supported", area: "speed modifier" },
        { category: "Item", name: "Expert Belt", status: "supported", area: "super-effective damage modifier" },
        { category: "Item", name: "Muscle Band", status: "supported", area: "physical damage modifier" },
        { category: "Item", name: "Wise Glasses", status: "supported", area: "special damage modifier" },
        { category: "Item", name: "Type Boost Items", status: "supported", area: "type damage modifier" },
        { category: "Item", name: "Plates", status: "supported", area: "type damage modifier" },
        { category: "Item", name: "Gems", status: "supported", area: "type damage modifier" },
        { category: "Item", name: "Incenses", status: "supported", area: "type damage modifier" },
        { category: "Item", name: "Assault Vest", status: "supported", area: "special defense modifier" },
        { category: "Item", name: "Eviolite", status: "supported", area: "defensive stat modifier" },
        { category: "Item", name: "Air Balloon", status: "supported", area: "ground immunity / grounded logic" },
        { category: "Item", name: "Iron Ball", status: "supported", area: "grounded logic" },
        { category: "Item", name: "Resist Berries", status: "supported", area: "super-effective damage reduction" },

        /*
            Abilities - offensive
        */
        { category: "Ability", name: "Technician", status: "supported", area: "base power <= 60 damage modifier" },
        { category: "Ability", name: "Tough Claws", status: "supported", area: "contact move damage modifier" },
        { category: "Ability", name: "Iron Fist", status: "supported", area: "punch move damage modifier" },
        { category: "Ability", name: "Strong Jaw", status: "supported", area: "bite move damage modifier" },
        { category: "Ability", name: "Reckless", status: "supported", area: "recoil move damage modifier" },
        { category: "Ability", name: "Sheer Force", status: "supported", area: "secondary effect damage modifier" },
        { category: "Ability", name: "Sand Force", status: "supported", area: "sandstorm rock/ground/steel modifier" },
        { category: "Ability", name: "Solar Power", status: "supported", area: "sun special attack modifier" },
        { category: "Ability", name: "Blaze", status: "supported", area: "low HP fire damage modifier" },
        { category: "Ability", name: "Torrent", status: "supported", area: "low HP water damage modifier" },
        { category: "Ability", name: "Overgrow", status: "supported", area: "low HP grass damage modifier" },
        { category: "Ability", name: "Swarm", status: "supported", area: "low HP bug damage modifier" },
        { category: "Ability", name: "Guts", status: "supported", area: "status physical attack modifier" },
        { category: "Ability", name: "Hustle", status: "supported", area: "physical attack modifier" },
        { category: "Ability", name: "Huge Power", status: "supported", area: "physical attack modifier" },
        { category: "Ability", name: "Pure Power", status: "supported", area: "physical attack modifier" },
        { category: "Ability", name: "Adaptability", status: "supported", area: "STAB modifier" },
        { category: "Ability", name: "Tinted Lens", status: "supported", area: "not very effective damage modifier" },
        { category: "Ability", name: "Sniper", status: "supported", area: "critical damage modifier" },
        { category: "Ability", name: "Wind Rider", status: "supported", area: "Tailwind Atk +1 modifier" },

        /*
            Abilities - defensive / immunity
        */
        { category: "Ability", name: "Thick Fat", status: "supported", area: "fire/ice defensive modifier" },
        { category: "Ability", name: "Heatproof", status: "supported", area: "fire defensive modifier" },
        { category: "Ability", name: "Dry Skin", status: "supported", area: "fire/weather/water interaction" },
        { category: "Ability", name: "Solid Rock", status: "supported", area: "super-effective damage reduction" },
        { category: "Ability", name: "Filter", status: "supported", area: "super-effective damage reduction" },
        { category: "Ability", name: "Multiscale", status: "supported", area: "full HP defensive modifier" },
        { category: "Ability", name: "Marvel Scale", status: "supported", area: "status defense modifier" },
        { category: "Ability", name: "Wonder Guard", status: "supported", area: "immunity logic" },
        { category: "Ability", name: "Levitate", status: "supported", area: "ground immunity" },
        { category: "Ability", name: "Flash Fire", status: "partial", area: "fire immunity supported; prior activation state not tracked" },
        { category: "Ability", name: "Water Absorb", status: "supported", area: "water immunity" },
        { category: "Ability", name: "Storm Drain", status: "supported", area: "water immunity" },
        { category: "Ability", name: "Volt Absorb", status: "supported", area: "electric immunity" },
        { category: "Ability", name: "Lightning Rod", status: "supported", area: "electric immunity" },
        { category: "Ability", name: "Motor Drive", status: "supported", area: "electric immunity" },
        { category: "Ability", name: "Sap Sipper", status: "supported", area: "grass immunity" },
        { category: "Ability", name: "Mold Breaker", status: "supported", area: "ignores defensive immunity abilities" },

        /*
            Speed / order
        */
        { category: "Speed", name: "Swift Swim", status: "supported", area: "rain speed modifier" },
        { category: "Speed", name: "Chlorophyll", status: "supported", area: "sun speed modifier" },
        { category: "Speed", name: "Quick Feet", status: "supported", area: "status speed modifier" },
        { category: "Speed", name: "Tailwind", status: "supported", area: "speed modifier; affects Electro Ball/Gyro Ball damage" },
        { category: "Speed", name: "Trick Room", status: "supported", area: "move order only, not damage" },
        { category: "Speed", name: "Priority Moves", status: "supported", area: "move order" },

        /*
            Field / Weather / Critical
        */
        { category: "Field", name: "Reflect", status: "supported", area: "physical damage reduction" },
        { category: "Field", name: "Light Screen", status: "supported", area: "special damage reduction" },
        { category: "Field", name: "Aurora Veil", status: "supported", area: "damage reduction" },
        { category: "Field", name: "Critical Hit", status: "supported", area: "critical damage + ignores screens" },
        { category: "Weather", name: "Rain", status: "supported", area: "water/fire modifier + speed abilities" },
        { category: "Weather", name: "Sun", status: "supported", area: "fire/water modifier + speed abilities" },
        { category: "Weather", name: "Sandstorm", status: "supported", area: "rock SpD + Sand Force" },
        { category: "Weather", name: "Hail", status: "partial", area: "residual weather damage not fully modeled" },

        /*
            Hazards / HP
        */
        { category: "Hazard", name: "Stealth Rock", status: "supported", area: "HP loss + percentage note" },
        { category: "Hazard", name: "Spikes", status: "supported", area: "grounded HP loss" },
        { category: "Hazard", name: "Toxic Spikes", status: "partial", area: "field state exists; poison application on switch-in not fully modeled" },
        { category: "HP", name: "Current HP %", status: "supported", area: "supports empty typing, 0, decimals, blur normalization" },

        /*
            Variable BP / special move logic
        */
        { category: "Move", name: "Facade", status: "supported", area: "status BP modifier" },
        { category: "Move", name: "Brine", status: "supported", area: "target low HP BP modifier" },
        { category: "Move", name: "Venoshock", status: "supported", area: "poisoned target BP modifier" },
        { category: "Move", name: "Acrobatics", status: "supported", area: "no item BP modifier" },
        { category: "Move", name: "Knock Off", status: "supported", area: "target item BP modifier" },
        { category: "Move", name: "Weather Ball", status: "supported", area: "weather type/BP modifier" },
        { category: "Move", name: "Flail / Reversal", status: "supported", area: "user HP BP modifier" },
        { category: "Move", name: "Grass Knot / Low Kick", status: "supported", area: "target weight BP modifier" },
        { category: "Move", name: "Heavy Slam / Heat Crash", status: "supported", area: "weight ratio BP modifier" },
        { category: "Move", name: "Electro Ball", status: "supported", area: "speed ratio BP modifier" },
        { category: "Move", name: "Gyro Ball", status: "supported", area: "speed ratio BP modifier" },
        { category: "Move", name: "Stored Power", status: "supported", area: "positive boosts BP modifier" },
        { category: "Move", name: "Eruption / Water Spout", status: "supported", area: "user HP BP modifier" },
        { category: "Move", name: "Wring Out / Crush Grip", status: "supported", area: "target HP BP modifier" },
        { category: "Move", name: "Return / Frustration", status: "supported", area: "fixed BP" },
        { category: "Move", name: "Hidden Power", status: "supported", area: "fixed BP" },
        { category: "Move", name: "Multi-hit moves", status: "partial", area: "currently calculated as one hit" },

        /*
            Known gaps
        */
        { category: "Known Gap", name: "Flash Fire boosted state", status: "not implemented", area: "requires tracking prior activation" },
        { category: "Known Gap", name: "Gem consumption", status: "not implemented", area: "damage boost exists; one-time consumption is not tracked" },
        { category: "Known Gap", name: "Resist Berry consumption", status: "not implemented", area: "damage reduction exists; one-time consumption is not tracked" },
        { category: "Known Gap", name: "Multi-hit full damage total", status: "partial", area: "needs 2-5 hit distribution / Skill Link support" }
    ];
}

function runModifierCoverageReport(options = {}) {
    const {
        status = "all",
        category = "all"
    } = options;

    const rows = getModifierCoverageRows()
        .filter((row) => {
            const statusMatches = status === "all" || row.status === status;
            const categoryMatches = category === "all" || normalizeText(row.category) === normalizeText(category);

            return statusMatches && categoryMatches;
        })
        .map((row) => ({
            Category: row.category,
            Name: row.name,
            Status: row.status,
            Area: row.area
        }));

    console.table(rows);

    const summary = getModifierCoverageRows().reduce((totals, row) => {
        totals[row.status] = (totals[row.status] || 0) + 1;

        return totals;
    }, {});

    console.info("Modifier coverage summary:", summary);
    console.info("Filters:", { status, category });
    console.info("Examples:");
    console.info("runModifierCoverageReport({ status: 'partial' })");
    console.info("runModifierCoverageReport({ category: 'Move' })");
    console.info("runModifierCoverageReport({ status: 'not implemented' })");

    return rows;
}

/*
=========================================================
OPTIONAL FEATURE - DAMAGE BREAKDOWN - CURRENTLY DISABLED
=========================================================

This feature was tested but intentionally left inactive.

Purpose:
- Add a closed "Breakdown" section inside each damage card.
- Show the real values used by the calculation:
  Category, Type, Base Power, Attack/Sp. Atk used,
  Defense/Sp. Def used, STAB, Type modifier,
  Final modifier, Random range, Critical, Target HP,
  Hazards and active modifiers.

Files previously generated with this active feature:
- app_damage_breakdown_feature.txt
- style_damage_breakdown_feature.txt
- index_damage_breakdown_feature.txt

To activate later:
1. Add helper functions:
   - formatBreakdownNumber()
   - formatBreakdownMultiplier()
   - buildDamageBreakdownRow()
   - buildDamageBreakdownHtml()

2. Update calculateMoveDamage() so the returned damage object includes:
   damage.breakdown = {
       level,
       power,
       attack,
       defense,
       stab,
       effectiveness,
       finalModifier,
       criticalHit,
       damageClass,
       effectiveType
   };

3. Update buildDamageCard() to render:
   const breakdownHtml = buildDamageBreakdownHtml(data, extraNotes);

   and add inside the damage-card:
   ${breakdownHtml}

4. Add the CSS block:
   DAMAGE BREAKDOWN

Reason disabled for now:
- It is useful for auditing calculations.
- But it increases card height and visual complexity.
- We may revisit after the main UI/calculation flow is fully stable.
*/
