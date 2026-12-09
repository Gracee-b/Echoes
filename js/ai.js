// js/ai.js  -  tiny client for the /api/ai serverless proxy

const AI = {
    async call(action, payload) {
        const res = await fetch("/api/ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action, ...payload })
        });

        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || `AI error ${res.status}`);
        }
        return res.json();
    },

    analyze(text) {
        return AI.call("analyze", { text });
    },

    // mode: "document" for entries, "query" for search text
    embed(text, mode = "document") {
        return AI.call("embed", { text, mode });
    },

    summary(entries) {
        return AI.call("summary", { entries });
    },

    // Server returns unit-length vectors, so dot product == cosine similarity
    cosine(a, b) {
        const n = Math.min(a.length, b.length);
        let dot = 0;
        for (let i = 0; i < n; i++) dot += a[i] * b[i];
        return dot;
    }
};
