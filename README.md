# 🦊 Sprich mit Fritz: learn to *speak* German

A free, open-source web app for practising **spoken German** with Fritz, a cartoon fox who talks, listens and reacts.
It covers A1 (first "Hallo!") through C1 (idioms, presentations, nuanced debate).

It works like the familiar language apps:

| Mechanic | What it does |
|---|---|
| **Bite-sized lessons** | 18 lessons over 5 levels (A1 to C1). Each lesson has about 15 to 20 quick exercises. |
| **Mixed exercises** | New phrase (listen, then repeat), multiple choice both ways, build the sentence from word tiles, listen-and-tap dictation, match pairs, and speaking drills. |
| **Speaking first** | Every lesson ends in a **role-play conversation**: Fritz asks, you answer out loud, and he accepts any reasonable answer. |
| **Pronunciation feedback** | Gives a score and highlights the words the recogniser couldn't make out. |
| **Instant feedback** | A green or red bar after each answer, with the correct answer spoken aloud. Any mistake comes back once more before the lesson ends. |
| **Motivation** | XP, combos, a daily goal ring, a day streak, stars per lesson, confetti. |
| **Spaced repetition** | The **Practice** button reviews the phrases that are due (Leitner boxes: 1, 2, 4, 8, 16, 32 days). |
| **Fritz the fox** | Moves his mouth when he talks, perks his ears when listening, cheers when you're right, looks sad when you're wrong. Click him and he reacts. |

Everything runs in the browser. There is no server, no account and no build step, and progress is saved in `localStorage`.

## Run it locally

```bash
cd sprich-mit-fritz
python3 -m http.server 8000
```

Then open <http://localhost:8000> in **Chrome, Edge or Safari**.
The microphone needs `localhost` or `https`, so don't open the file directly.

## Put it on GitHub Pages (free hosting)

1. Create an empty repository on GitHub, for example `sprich-mit-fritz`.
2. Push this folder:
   ```bash
   cd sprich-mit-fritz
   git init -b main
   git add .
   git commit -m "Sprich mit Fritz: speaking-first German course"
   git remote add origin https://github.com/<your-username>/sprich-mit-fritz.git
   git push -u origin main
   ```
3. On GitHub go to **Settings → Pages → Build and deployment**, set Source to **Deploy from a branch**, then pick **main** and **/ (root)**, and save.
4. After about a minute the app is live at `https://<your-username>.github.io/sprich-mit-fritz/`.

## Browser support

| Feature | Chrome / Edge | Safari (macOS, iOS) | Firefox |
|---|---|---|---|
| Fritz speaks (speech synthesis) | ✅ | ✅ | ✅ |
| You speak (speech recognition) | ✅ (needs internet) | ✅ | ❌ (typing fallback) |

Fritz's voice comes from the voices installed on the device. For the most natural sound, choose a German voice in ⚙️ Settings,
such as "Google Deutsch" in Chrome or "Anna" on macOS/iOS. Add more voices under *System Settings → Accessibility → Spoken Content*.

## Project layout

```
index.html        page shell, header, settings dialog
css/style.css     all styling and Fritz's animations
js/lessons.js     ← the course: levels, lessons, phrases, role-plays (edit this to add content)
js/match.js       forgiving answer matching (fuzzy, umlaut/ß-tolerant, wildcards)
js/speech.js      Web Speech API wrapper (voice output and microphone)
js/buddy.js       Fritz: SVG cartoon, moods, talking mouth
js/app.js         lesson engine, exercises, XP/streak/goal, spaced review, routing
```

## Adding or editing lessons

Open `js/lessons.js` and copy a unit. A unit has:

- `phrases`: `{ de, en, tip? }`. These feed **all** of the exercise types automatically.
- `dialogue.turns`: `{ de, en, expect: [...], model }`. In `expect`, `*` means "any words".
  For example, `'ich komme aus *'` accepts *"Ich komme aus Kanada"*. Write patterns in lower case
  and spell umlauts as `ae/oe/ue` and `ß` as `ss` (matching folds them anyway).

## Ideas for next steps

- **AI free-talk mode**: open conversations with an LLM. This needs a small backend, such as a Cloudflare Worker, so the API key stays off GitHub Pages.
- **Installable app (PWA)**: add a manifest and service worker so it works offline and installs on phones.
- **Cloud sync**: save progress across devices.
