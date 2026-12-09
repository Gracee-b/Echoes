# 🌸 Echoes: AI-Powered Journal & Mood Tracker

Echoes is a journaling web app that uses the Gemini API to understand what you write. Each entry is tagged with a mood and themes, past entries can be searched by meaning, and a weekly reflection spots patterns in your mood.

**Live demo:** _add your Vercel link here_

---

## ✨ Features

### AI features
- **Mood and theme tagging:** every entry is classified (mood, intensity 1-5, up to 3 themes) with a one-line insight. The model returns schema-validated JSON, which the server re-validates before the browser sees it.
- **Semantic search:** entries are embedded and ranked by cosine similarity, so searching "feeling stressed" finds an exam-anxiety entry that never uses the word "stressed".
- **Weekly reflection:** the last 7 days of entries are summarized into patterns and one gentle suggestion.
- **Mood trend chart:** daily average mood over the last 14 days (Chart.js).

### Core app
- Signup and login with per-user data (LocalStorage)
- Daily journal with a 500-character limit, edit in place, and delete
- Mood tracker, streaks, and monthly stats computed from real dates
- Calendar view, keyword search, dark mode, responsive UI

---

## 🏗️ Architecture

```
Browser (HTML / CSS / JS, LocalStorage)
        │  POST /api/ai   { action: analyze | embed | summary }
        ▼
Vercel serverless function (api/ai.js)
        │  holds GEMINI_API_KEY, validates input, rate-limits
        ▼
Gemini API (text generation + embeddings)
```

**Design decisions**
- **The API key never reaches the browser.** All Gemini calls go through a serverless proxy that also caps input length and rate-limits requests.
- **Structured output.** Responses use a JSON schema, and the server clamps and sanitizes every field. AI output is escaped before rendering, so a malicious entry cannot inject HTML.
- **Graceful degradation.** If the AI call fails, the entry is still saved and the app keeps working.
- **Privacy by opt-in.** AI is off by default. A toggle explains that entry text is sent to Gemini.
- **Small vectors.** Embeddings are truncated to 256 dimensions and re-normalized, so dot product equals cosine similarity and LocalStorage stays small.
- **Safe prompts.** Entries are treated as untrusted data, and the model is told never to diagnose or give medical advice.

---

## 🛠️ Tech Stack

HTML5 · CSS3 · JavaScript (ES6) · Bootstrap 5 · Chart.js · Node.js serverless function (Vercel) · Gemini API

---

## 🚀 Run Locally

1. Clone the repo and open the folder.
2. Install the Vercel CLI: `npm install -g vercel`
3. Create `.env.local` in the project root:
   ```
   GEMINI_API_KEY=your_key_here
   ```
   Get a free key from Google AI Studio. Never commit this file.
4. Start the app:
   ```
   vercel dev
   ```
5. Open `http://localhost:3000`, sign up, and tick **Enable AI insights** on the Journal page.

Optional: set `GEMINI_MODEL` or `GEMINI_EMBED_MODEL` in `.env.local` to use different Gemini models.

---

## 📸 Screenshots

| Home | Dashboard | Journal |
|------|-----------|---------|
| ![Home](images/home.png) | ![Dashboard](images/dashboard.png) | ![Journal](images/journal.png) |

---

## ⚠️ Known Limitations

- Accounts and entries live in browser LocalStorage, so data is per-browser and passwords are stored unhashed. This is a demo-grade auth layer.
- Rate limiting is per serverless instance (best-effort).
- Semantic search covers only entries saved with AI turned on.

## 🔭 Roadmap

- Move auth and storage to Firebase Auth + Firestore
- Backfill embeddings for older entries
- Export journal as PDF

---

## 👩‍💻 Author

**Gracee Barkhania**: B.Tech Chemical Engineering, NITK Surathkal
