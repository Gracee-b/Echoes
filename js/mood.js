// ===========================================================
// Echoes - mood.js : mood trend chart, theme cloud, AI weekly reflection
// ===========================================================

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

function localDateKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

// Oldest -> newest list of the last n date keys
function lastDays(n) {
    const keys = [];
    const cursor = new Date();
    cursor.setDate(cursor.getDate() - (n - 1));
    for (let i = 0; i < n; i++) {
        keys.push(localDateKey(cursor));
        cursor.setDate(cursor.getDate() + 1);
    }
    return keys;
}

const MOOD_SCORE = { Sad: 1, Okay: 2, Calm: 3, Happy: 4, Excited: 5 };
const SCORE_EMOJI = { 1: "😔", 2: "🙂", 3: "😌", 4: "😊", 5: "🤩" };
const MOOD_EMOJI = { Sad: "😔", Okay: "🙂", Calm: "😌", Happy: "😊", Excited: "🤩" };

// ---------- Auth guard ----------

const currentUser = readJSON("currentUser", null);

if (!currentUser || !currentUser.email) {
    window.location.href = "login.html";
    throw new Error("Not logged in");
}

const entriesKey = `entries_${currentUser.email}`;
const aiKey = `aiEnabled_${currentUser.email}`;
const summaryKey = `summary_${currentUser.email}`;

const entries = readJSON(entriesKey, []).filter(
    e => e && typeof e.text === "string" && e.dateKey
);

// ---------- Logout + theme ----------

document.getElementById("logoutBtn").addEventListener("click", function () {
    if (confirm("Are you sure you want to logout?")) {
        localStorage.removeItem("currentUser");
        window.location.href = "login.html";
    }
});

const themeBtn = document.getElementById("themeBtn");

function applyTheme(dark) {
    document.body.classList.toggle("dark", dark);
    themeBtn.textContent = dark ? "☀️" : "🌙";
    localStorage.setItem("theme", dark ? "dark" : "light");
}

applyTheme(localStorage.getItem("theme") === "dark");

themeBtn.addEventListener("click", function () {
    applyTheme(!document.body.classList.contains("dark"));
    renderTrend(); // chart colors depend on the theme
});

// ---------- Quick facts ----------

function renderStats() {
    // Most common mood (all time)
    const counts = {};
    entries.forEach(e => {
        if (MOOD_SCORE[e.mood]) counts[e.mood] = (counts[e.mood] || 0) + 1;
    });
    const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    document.getElementById("topMood").textContent = top || "-";
    document.getElementById("topMoodIcon").textContent = top ? MOOD_EMOJI[top] : "🙂";

    // Average mood over the last 7 days
    const week = new Set(lastDays(7));
    const scores = entries
        .filter(e => week.has(e.dateKey) && MOOD_SCORE[e.mood])
        .map(e => MOOD_SCORE[e.mood]);
    document.getElementById("avgScore").textContent = scores.length
        ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)
        : "-";

    // AI-analyzed entries + unique themes
    document.getElementById("aiCount").textContent = entries.filter(e => e.ai).length;

    const themes = new Set();
    entries.forEach(e => ((e.ai && e.ai.themes) || []).forEach(t => themes.add(t)));
    document.getElementById("themeTotal").textContent = themes.size;
}

// ---------- Mood trend chart (last 14 days) ----------

let trendChart = null;

function renderTrend() {
    const canvas = document.getElementById("trendChart");
    const empty = document.getElementById("trendEmpty");

    const days = lastDays(14);
    const scores = days.map(key => {
        const s = entries
            .filter(e => e.dateKey === key && MOOD_SCORE[e.mood])
            .map(e => MOOD_SCORE[e.mood]);
        return s.length ? Math.round((s.reduce((a, b) => a + b, 0) / s.length) * 100) / 100 : null;
    });

    if (trendChart) {
        trendChart.destroy();
        trendChart = null;
    }

    if (scores.every(s => s === null) || typeof Chart === "undefined") {
        canvas.parentElement.hidden = true;
        empty.hidden = false;
        if (typeof Chart === "undefined") empty.textContent = "Chart could not load. Check your internet connection.";
        return;
    }

    canvas.parentElement.hidden = false;
    empty.hidden = true;

    const dark = document.body.classList.contains("dark");
    const text = dark ? "#e6e6f0" : "#444";
    const grid = dark ? "rgba(255,255,255,.12)" : "rgba(0,0,0,.08)";

    trendChart = new Chart(canvas, {
        type: "line",
        data: {
            labels: days.map(k =>
                new Date(k + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })
            ),
            datasets: [{
                data: scores,
                borderColor: "#7c5cfc",
                backgroundColor: "rgba(124,92,252,.18)",
                fill: true,
                tension: 0.35,
                spanGaps: true,
                pointRadius: 5,
                pointBackgroundColor: "#7c5cfc"
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: ctx => `Mood: ${SCORE_EMOJI[Math.round(ctx.parsed.y)] || ""} ${ctx.parsed.y}/5`
                    }
                }
            },
            scales: {
                y: {
                    min: 1,
                    max: 5,
                    ticks: {
                        stepSize: 1,
                        color: text,
                        font: { size: 18 },
                        callback: v => SCORE_EMOJI[v] || ""
                    },
                    grid: { color: grid }
                },
                x: { ticks: { color: text }, grid: { color: grid } }
            }
        }
    });
}

// ---------- Theme cloud ----------

function renderThemes() {
    const cloud = document.getElementById("themeCloud");
    const empty = document.getElementById("themeEmpty");

    const counts = {};
    entries.forEach(e =>
        ((e.ai && e.ai.themes) || []).forEach(t => { counts[t] = (counts[t] || 0) + 1; })
    );

    const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 15);

    if (top.length === 0) {
        cloud.innerHTML = "";
        empty.hidden = false;
        return;
    }

    empty.hidden = true;
    cloud.innerHTML = top
        .map(t => `<span class="chip">#${escapeHTML(t)} ×${counts[t]}</span>`)
        .join("");
}

// ---------- Weekly AI reflection ----------

const reflectBtn = document.getElementById("reflectBtn");
const reflectResult = document.getElementById("reflectResult");

function showReflection(result, generatedAt) {
    const when = new Date(generatedAt).toLocaleDateString("en-US", {
        month: "short", day: "numeric", year: "numeric"
    });

    reflectResult.innerHTML = `
        <h4>${escapeHTML(result.headline)}</h4>
        <ul>${result.patterns.map(p => `<li>${escapeHTML(p)}</li>`).join("")}</ul>
        <p class="suggestion">💡 ${escapeHTML(result.suggestion)}</p>
        <small class="text-muted">Generated ${escapeHTML(when)}. AI-written reflection, not medical advice.</small>`;
    reflectResult.hidden = false;
}

function showMessage(msg) {
    reflectResult.innerHTML = `<p class="mb-0">${escapeHTML(msg)}</p>`;
    reflectResult.hidden = false;
}

// Show the last saved reflection, if any
const cached = readJSON(summaryKey, null);
if (cached && cached.result && Array.isArray(cached.result.patterns)) {
    showReflection(cached.result, cached.generatedAt);
}

reflectBtn.addEventListener("click", async function () {
    if (localStorage.getItem(aiKey) !== "true" || typeof AI === "undefined") {
        showMessage("Turn on 'Enable AI insights' on the Journal page first.");
        return;
    }

    const weekKeys = new Set(lastDays(7));
    const week = entries
        .filter(e => weekKeys.has(e.dateKey))
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
        .slice(-14);

    if (week.length === 0) {
        showMessage("Write a few entries this week first 🌸");
        return;
    }

    reflectBtn.disabled = true;
    reflectBtn.textContent = "Reflecting… ✨";

    try {
        const result = await AI.summary(
            week.map(e => ({ date: e.dateKey, mood: e.mood, text: e.text }))
        );
        const generatedAt = new Date().toISOString();
        localStorage.setItem(summaryKey, JSON.stringify({ generatedAt, result }));
        showReflection(result, generatedAt);
    } catch (err) {
        showMessage(`Could not generate a reflection: ${err.message}`);
    } finally {
        reflectBtn.disabled = false;
        reflectBtn.textContent = "Generate this week's reflection ✨";
    }
});

// ---------- Init ----------

renderStats();
renderTrend();
renderThemes();
