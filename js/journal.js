// ===========================================================
// Echoes - journal.js (AI-enabled)
// AI mood/theme tagging on save + semantic search (press Enter)
// ===========================================================

// ---------- Helpers ----------

function readJSON(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
        return fallback;
    }
}

function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

// Local date as YYYY-MM-DD (NOT toISOString, which is UTC and breaks in IST)
function localDateKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function newId() {
    return (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

const DATE_OPTIONS = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
const MAX_CHARS = 500;
const MIN_MATCH_SCORE = 0.5; // semantic search cut-off, tune after testing

const moodEmojis = {
    Happy: "😊",
    Calm: "😌",
    Excited: "🤩",
    Okay: "🙂",
    Sad: "😔"
};

// ---------- Auth guard ----------

const currentUser = readJSON("currentUser", null);

if (!currentUser || !currentUser.email) {
    window.location.href = "login.html";
    throw new Error("Not logged in"); // stop the rest of the script
}

const entriesKey = `entries_${currentUser.email}`;
const moodKey = `mood_${currentUser.email}`;
const aiKey = `aiEnabled_${currentUser.email}`;

// ---------- Storage layer ----------

function loadEntries() {
    const raw = readJSON(entriesKey, []);
    let changed = false;

    // Migrate old entries (no id) so edit/delete can use ids
    const entries = raw.map(e => {
        if (!e.id) {
            changed = true;
            const dateKey = e.fullDate || localDateKey();
            return {
                id: newId(),
                createdAt: new Date(dateKey + "T12:00:00").toISOString(),
                dateKey: dateKey,
                text: e.text || "",
                mood: e.mood || "None"
            };
        }
        return e;
    });

    if (changed) saveEntries(entries);
    return entries;
}

function saveEntries(entries) {
    try {
        localStorage.setItem(entriesKey, JSON.stringify(entries));
        return true;
    } catch (e) {
        alert("Browser storage is full. Delete some old entries and try again.");
        return false;
    }
}

// ---------- Welcome + date ----------

document.getElementById("welcome").textContent = `Welcome, ${currentUser.name} 🌸`;
document.getElementById("todayDate").textContent =
    new Date().toLocaleDateString("en-US", DATE_OPTIONS);

// ---------- Logout (single handler) ----------

document.getElementById("logoutBtn").addEventListener("click", function () {
    if (confirm("Are you sure you want to logout?")) {
        localStorage.removeItem("currentUser");
        window.location.href = "login.html";
    }
});

// ---------- AI opt-in ----------

let aiEnabled = localStorage.getItem(aiKey) === "true" && typeof AI !== "undefined";

const aiToggle = document.getElementById("aiToggle");
if (aiToggle) {
    aiToggle.checked = aiEnabled;
    aiToggle.addEventListener("change", function () {
        aiEnabled = aiToggle.checked && typeof AI !== "undefined";
        localStorage.setItem(aiKey, String(aiEnabled));
    });
}

function setStatus(msg) {
    const el = document.getElementById("aiStatus");
    if (el) el.textContent = msg;
    else console.warn(msg);
}

// Runs mood/theme analysis and embedding in parallel.
// Each can fail independently; the entry is always saved.
async function enrich(text) {
    if (!aiEnabled) return { ai: null, embedding: null };

    const [a, e] = await Promise.allSettled([
        AI.analyze(text),
        AI.embed(text, "document")
    ]);

    return {
        ai: a.status === "fulfilled" ? a.value : null,
        embedding: e.status === "fulfilled" ? e.value.embedding : null
    };
}

// ---------- Mood selection (resets every day) ----------

const moodCards = document.querySelectorAll(".mood-card");
const moodText = document.getElementById("selectedMood");

let selectedMood = "None";

function renderMood() {
    moodCards.forEach(c =>
        c.classList.toggle("selectedMood", c.dataset.mood === selectedMood)
    );
    moodText.textContent = selectedMood === "None"
        ? "Today's Mood : None"
        : `Today's Mood : ${moodEmojis[selectedMood]} ${selectedMood}`;
}

// Stored as { date, mood }. Old format was a plain string -> ignored.
const savedMood = readJSON(moodKey, null);
if (savedMood && typeof savedMood === "object" && savedMood.date === localDateKey()) {
    selectedMood = savedMood.mood;
}
renderMood();

moodCards.forEach(card => {
    card.addEventListener("click", function () {
        selectedMood = this.dataset.mood;
        localStorage.setItem(moodKey, JSON.stringify({
            date: localDateKey(),
            mood: selectedMood
        }));
        renderMood();
    });
});

// ---------- Textarea + counter ----------

const textarea = document.getElementById("journalText");
const counter = document.getElementById("charCount");
const saveBtn = document.getElementById("saveBtn");

textarea.maxLength = MAX_CHARS;

function updateCounter() {
    counter.textContent = `${textarea.value.length} / ${MAX_CHARS} characters`;
}
textarea.addEventListener("input", updateCounter);
updateCounter();

// ---------- Save / Update entry ----------

let editingId = null;

function resetForm() {
    textarea.value = "";
    editingId = null;
    saveBtn.textContent = "Save Entry ✨";
    updateCounter();
}

saveBtn.addEventListener("click", async function () {
    const text = textarea.value.trim();

    if (text === "") {
        alert("Please write something.");
        return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = aiEnabled ? "Analyzing… ✨" : "Saving…";
    setStatus("");

    try {
        const { ai, embedding } = await enrich(text);

        if (aiEnabled && !ai && !embedding) {
            setStatus("AI is unavailable right now. Entry saved without insights.");
        }

        const entries = loadEntries();

        if (editingId) {
            // Edit in place: nothing is deleted if the user walks away
            const entry = entries.find(e => e.id === editingId);
            if (entry) {
                entry.text = text;
                entry.updatedAt = new Date().toISOString();
                entry.ai = ai;
                entry.embedding = embedding; // old vector no longer matches the new text
                if (entry.moodSource === "ai" && ai) entry.mood = ai.mood;
            }
        } else {
            const now = new Date();
            const userPicked = selectedMood !== "None";

            entries.unshift({
                id: newId(),
                createdAt: now.toISOString(),
                dateKey: localDateKey(now),
                text: text,
                mood: userPicked ? selectedMood : (ai ? ai.mood : "None"),
                moodSource: userPicked ? "user" : (ai ? "ai" : "none"),
                ai: ai,
                embedding: embedding
            });
        }

        if (saveEntries(entries)) {
            resetForm();
            showEntries();
            updateStats();
            showCalendarEntry();
        }
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = editingId ? "Update Entry ✨" : "Save Entry ✨";
    }
});

// ---------- Render entries ----------

function entryCardHTML(entry, score) {
    const emoji = moodEmojis[entry.mood] || "📝";
    const moodLabel = entry.mood && entry.mood !== "None" ? entry.mood : "No mood";
    const dateLabel = new Date(entry.createdAt).toLocaleDateString("en-US", DATE_OPTIONS);

    // AI output is untrusted text too: always escape it
    const themes = ((entry.ai && entry.ai.themes) || [])
        .map(t => `<span class="chip">#${escapeHTML(t)}</span>`)
        .join("");

    const insight = entry.ai && entry.ai.insight
        ? `<div class="insight">✨ ${escapeHTML(entry.ai.insight)}</div>`
        : "";

    const aiBadge = entry.moodSource === "ai" ? `<span class="ai-badge">AI</span>` : "";
    const matchBadge = typeof score === "number"
        ? `<span class="match-badge">${Math.round(score * 100)}% match</span>`
        : "";

    return `
        <div class="entry-card">
            <div class="entry-header">
                <div>${emoji} ${escapeHTML(moodLabel)} ${aiBadge} ${matchBadge}</div>
                <div class="entry-date">${escapeHTML(dateLabel)}</div>
            </div>
            <div class="entry-text">${escapeHTML(entry.text)}</div>
            ${themes ? `<div class="chips">${themes}</div>` : ""}
            ${insight}
            <div class="entry-buttons">
                <button class="edit-btn" data-action="edit" data-id="${entry.id}">📝 Edit</button>
                <button class="delete-btn" data-action="delete" data-id="${entry.id}">🗑 Delete</button>
            </div>
        </div>`;
}

function showEntries() {
    const container = document.getElementById("entriesContainer");
    const entries = loadEntries();
    const keyword = document.getElementById("searchInput").value.toLowerCase().trim();

    document.getElementById("entriesCountText").textContent =
        `${entries.length} ${entries.length === 1 ? "Entry" : "Entries"}`;

    if (entries.length === 0) {
        container.innerHTML =
            `<p class="text-center text-muted">No Journal Entries Yet 🌸</p>`;
        return;
    }

    const filtered = entries.filter(e =>
        e.text.toLowerCase().includes(keyword) ||
        (e.mood || "").toLowerCase().includes(keyword) ||
        ((e.ai && e.ai.themes) || []).some(t => t.includes(keyword))
    );

    container.innerHTML = filtered.length
        ? filtered.map(e => entryCardHTML(e)).join("")
        : `<p class="text-center text-muted">No matching entries 🔍</p>`;
}

// Event delegation: no inline onclick, no global functions
document.getElementById("entriesContainer").addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    if (btn.dataset.action === "delete") deleteEntry(btn.dataset.id);
    if (btn.dataset.action === "edit") editEntry(btn.dataset.id);
});

function deleteEntry(id) {
    if (!confirm("Delete this journal entry?")) return;

    saveEntries(loadEntries().filter(e => e.id !== id));

    if (editingId === id) resetForm();

    showEntries();
    updateStats();
    showCalendarEntry();
}

function editEntry(id) {
    const entry = loadEntries().find(e => e.id === id);
    if (!entry) return;

    editingId = id;
    textarea.value = entry.text;
    saveBtn.textContent = "Update Entry ✨";
    updateCounter();

    textarea.scrollIntoView({ behavior: "smooth", block: "center" });
    textarea.focus();
}

// ---------- Statistics (real values) ----------

function calcStreak(entries) {
    const days = new Set(entries.map(e => e.dateKey));
    const cursor = new Date();

    // If nothing written today, streak can still be alive from yesterday
    if (!days.has(localDateKey(cursor))) {
        cursor.setDate(cursor.getDate() - 1);
    }

    let streak = 0;
    while (days.has(localDateKey(cursor))) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
}

function updateStats() {
    const entries = loadEntries();
    const monthPrefix = localDateKey().slice(0, 7); // YYYY-MM

    const happyDays = new Set(
        entries.filter(e => e.mood === "Happy").map(e => e.dateKey)
    ).size;

    const thisMonth = entries.filter(e => e.dateKey.startsWith(monthPrefix)).length;

    document.getElementById("entriesCount").textContent = entries.length;
    document.getElementById("streak").textContent = calcStreak(entries);
    document.getElementById("happyCount").textContent = happyDays;
    document.getElementById("monthCount").textContent = thisMonth;
}

// ---------- Search: keyword while typing, semantic on Enter ----------

const searchInput = document.getElementById("searchInput");
searchInput.addEventListener("input", showEntries);

searchInput.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;

    const query = searchInput.value.trim();
    if (query.length < 3) return;

    if (!aiEnabled) {
        alert("Turn on AI insights to use smart search.");
        return;
    }
    semanticSearch(query);
});

async function semanticSearch(query) {
    const container = document.getElementById("entriesContainer");
    const indexed = loadEntries().filter(e => Array.isArray(e.embedding));

    if (indexed.length === 0) {
        container.innerHTML = `<p class="text-center text-muted">
            No AI-indexed entries yet. Turn on AI insights and save a few entries first ✨</p>`;
        return;
    }

    container.innerHTML = `<p class="text-center text-muted">Searching by meaning… 🧠</p>`;

    try {
        const { embedding } = await AI.embed(query, "query");

        const ranked = indexed
            .map(e => ({ entry: e, score: AI.cosine(embedding, e.embedding) }))
            .filter(r => r.score >= MIN_MATCH_SCORE)
            .sort((a, b) => b.score - a.score)
            .slice(0, 5);

        container.innerHTML = ranked.length
            ? ranked.map(r => entryCardHTML(r.entry, r.score)).join("")
            : `<p class="text-center text-muted">No close matches found 🌸</p>`;
    } catch (err) {
        container.innerHTML =
            `<p class="text-center text-muted">Smart search failed: ${escapeHTML(err.message)}</p>`;
    }
}

// ---------- Calendar (shows ALL entries of a day) ----------

const calendar = document.getElementById("calendarDate");
calendar.addEventListener("change", showCalendarEntry);

function showCalendarEntry() {
    const result = document.getElementById("calendarResult");
    const selectedDate = calendar.value;

    if (!selectedDate) {
        result.textContent = "Select a date to view your journal.";
        return;
    }

    const matches = loadEntries().filter(e => e.dateKey === selectedDate);

    if (matches.length === 0) {
        result.innerHTML = `<p>No journal found for this date 🌸</p>`;
        return;
    }

    result.innerHTML = matches.map(e => `
        <div class="mb-3">
            <h4>${moodEmojis[e.mood] || "📝"} ${escapeHTML(e.mood || "No mood")}</h4>
            <p style="white-space:pre-wrap">${escapeHTML(e.text)}</p>
        </div>
    `).join("");
}

// ---------- Dark mode ----------

const themeBtn = document.getElementById("themeBtn");

function applyTheme(dark) {
    document.body.classList.toggle("dark", dark);
    themeBtn.textContent = dark ? "☀️" : "🌙";
    localStorage.setItem("theme", dark ? "dark" : "light");
}

applyTheme(localStorage.getItem("theme") === "dark");

themeBtn.addEventListener("click", function () {
    applyTheme(!document.body.classList.contains("dark"));
});

// ---------- Quote of the day ----------

const quotes = [
    "Every day is a fresh beginning.",
    "Celebrate small victories.",
    "Progress is better than perfection.",
    "Your future self will thank you.",
    "One positive thought can change your day.",
    "Happiness grows when shared.",
    "Small steps every day lead to big results."
];

document.getElementById("dailyQuote").textContent =
    quotes[Math.floor(Math.random() * quotes.length)];

// ---------- Sidebar active state ----------

const menuItems = document.querySelectorAll(".menu li");
menuItems.forEach(item => {
    item.addEventListener("click", function () {
        menuItems.forEach(li => li.classList.remove("active"));
        this.classList.add("active");
    });
});

// ---------- Initial load ----------

showEntries();
updateStats();
