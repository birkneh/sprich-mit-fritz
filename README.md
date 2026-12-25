# 🦊 Fritz erzählt: learn German with short stories

**https://birkneh.github.io/sprich-mit-fritz/**

Fritz the fox reads a short story aloud in German. Then you talk about it together.

- **Listen:** 48 illustrated stories: 16 everyday conversations, 16 tiny A0 stories, ten at A1, three at A2 and three at B1. Each word lights up as he says it, and new words are bold. *Langsam* slows Fritz down, *English* shows translations, and tapping any word (in the talk and the test too) shows its meaning in English.
- **Test:** *Fragen & Wörter* shows the new words, then asks a few questions about the story and one about each word. Words come back for practice after 1, 3, 7, 16 and 35 days.
- **Talk:** Fritz asks a few questions about each story. Answer by voice or typing. You can also ask him questions, such as *Wie heißt der Hund?* or *Was bedeutet Sahne?*
- **Live conversation (optional):** with your own Anthropic API key in Settings, Fritz answers anything, corrects your sentences and writes new stories on your topics. The key is kept in your browser only; never put one in a file here.

| File | What it is |
|---|---|
| `js/stories.js` | the stories, questions and prepared answers, as plain text: add a story here |
| `js/dict.js` | the meaning of each word |
| `js/scenes.js` | the pictures |
| `js/stories-app.js`, `css/stories.css`, `index.html` | the app |
| `audio-stories/` | recordings, made by `tools/make_story_audio.py`: lines Lena already has (ElevenLabs' "Sarah") are reused, the rest is Supertonic 3, a free lady voice |
| `tools/make_story_audio_eleven.py`, `tools/story_lines.json` | the same recordings in an ElevenLabs voice for the lines Lena doesn't have (needs your own key; `--check` says how many credits) |
| `tools/make_claude_page.py`, `js/packs.js` | the copy that runs inside Claude |

After a change, raise the `?v=` numbers in `index.html` and `CACHE` in `sw.js`.

# The earlier apps: Sprich mit Fritz & Lena

These lesson apps still work at their own links, below. The main address now opens the stories.

A free, open-source web app for practising **spoken German** with a tutor who talks, listens and reacts.

## Four versions, same lessons

| Version | Link | Your tutor |
|---|---|---|
| **Fritz v2.2** (classic) | https://birkneh.github.io/sprich-mit-fritz/fritz/ | Fritz, a flat cartoon fox (until v4.2 this was the main address) |
| **Fritz v3.0 (3D)** | https://birkneh.github.io/sprich-mit-fritz/3d/ | Fritz as a 3D toy fox, drawn live |
| **Lena v4.0 (3D doll)** | https://birkneh.github.io/sprich-mit-fritz/lena-doll/ | Lena as a doll-like 3D teacher in her living room |
| **Lena v4.2 (video call)** | https://birkneh.github.io/sprich-mit-fritz/lena/ | Lena as a realistic 3D woman: the lesson is a video call with her, and she looks at you and reacts as you speak |

All versions share the course, progress and settings, so you can switch any time (⚙️ Settings links to the others). Add any of them to your Home Screen; their icons are named *Fritz v2.2*, *Fritz v3.0*, *Lena v4.0* and *Lena v4.2*. (A Home Screen icon keeps the name it was given: to see the new name, remove the icon and add it again from Safari. An old *Fritz v2.2* icon made from the main address now opens Lena; add Fritz again from the /fritz/ link to keep him.)

**Study sessions and level tests (all versions):** lessons add up to a study session of about 15 minutes (change it in ⚙️ Settings). When a session is done, the results screen offers ✓ *Finish for now* (everything is saved) or *Keep going* with the next session. 📝 Each level (A0, A1, A2, B1, B2, C1) has a 12-question test (understand, listen, build sentences, speak and answer; 70% to pass). Passing one sets your level (🎓 in the header) and lets you skip ahead; *Find my level* on the home page starts with A0 and offers the next test after each pass. After you finish a level's lessons, its test is suggested.

**New look (immersive call):** Lena fills the screen, face to face. What she says and what you say appear as chat bubbles over the video, and the lesson sits on a frosted sheet: under her on a phone (with a big round mic under your thumb), beside her on a computer.

**What's new in Lena v4.2:**

- **She looks at you:** her eyes are aimed at the camera, that is at you, every frame, so they stay on you while her head moves. Like real eyes they make tiny shifts every second or so, and she glances away now and then while she talks or waits, but never while you're speaking.
- **She listens like a person:** while you talk she tilts her head towards you, raises her brows when you start, and nods along (sometimes with a little smile, an "mhm").
- **Cut in any time:** tap her while she's talking and she stops at once; in hands-free mode the microphone then opens if it's your turn. On a computer, hands-free also starts with the very first question if the site already has microphone permission.
- **A new voice:** a warm, smooth woman's voice ("Sarah" from ElevenLabs) instead of the old, rougher one.
- **Smoother:** drawn at 60 frames a second (30 if a phone can't keep up), and her head and body drift slowly instead of jumping to a new position every second.

**What Lena does (v4.1 and later):**

- **A real-looking person:** a realistic 3D woman who breathes, blinks, keeps eye contact, shifts her posture and moves her lips to German sounds in time with her recorded voice. She smiles and sometimes gives a thumbs-up when you're right, looks thoughtful when you're not, raises a finger while she explains and waves when you tap her.
- **A video call:** her video fills the screen in front of a softly blurred living room. On a computer the lesson floats on a glass panel beside her; on a phone she fills the top half and the lesson scrolls underneath.
- **Live captions:** her words light up one by one as she says them.
- **You can see yourself being heard:** your "Du" tile shows what the microphone hears, word by word, and a bar (and a ring on the mic button) fills up until your answer is checked. Tap the mic again to check at once.
- **Better timing (all versions):** a repeat drill is checked 0.3 s after the last word is heard; your own answers get 0.6 s once they're good enough (more words restart the wait, so you're not cut off mid-sentence), and 1.4 s of quiet otherwise, so you can stop to think. Lena reacts about a quarter of a second after the chime. All of this is in one place, `TIMING` in `js/app.js`.
- **Made from free parts:** the avatar is the CC0 MPFB/MakeHuman model from the [TalkingHead](https://github.com/met4citizen/TalkingHead) project (made smaller for phones by `tools/slim_avatar.py`, 37 MB → 7 MB), and she is animated by TalkingHead (MIT licence), loaded from a CDN together with three.js. The model is downloaded once and then kept by the app for offline use.

**What Lena does (v4.0):**

- **Always with you:** she sits in a big video panel that stays on screen (on the left on a computer, at the top on a phone), and her words appear as captions under her. The lesson sits beside or below her.
- **Her own voice:** every line is recorded with a woman's voice (since v4.2 ElevenLabs' "Sarah", warm and smooth) in `audio-lena/`, and she says it as Lena ("Hallo, ich bin Lena"), with the lessons' role-plays told about her.
- **Talks in sync and gestures:** her mouth follows her voice, and her hands move as she explains.
- **Shows how it went:** she cheers and claps when you're right, looks sorry when you're not, leans in with her hands together while listening, and puts a hand to her chin while thinking. She waves hello, and again when you tap her.
- **A cosy room:** a sunny window with fairy lights, a sofa, a bookshelf, plants, a lamp, a "HALLO!" letter board and a clock that shows the real time.

**What 3D Fritz does (v3.0):**

- **Talks in sync:** his mouth opens and closes with the syllables of his recorded voice (lip-sync data in `audio/mouth.js`, made by `tools/make_mouth.py`).
- **Acts out his moods:** he hops and throws his arms up when you're right, droops his ears and looks worried when you're not, perks his ears and tilts his head while listening, and puts a paw up and looks up while thinking.
- **Stays alive:** he breathes, blinks, wags his tail, glances around, follows your pointer and wiggles when you tap him.
- **Light on your phone:** he is drawn with [three.js](https://threejs.org) (loaded from a CDN), pauses when off-screen, and falls back to the 2D fox if the device can't draw 3D.

## What's in version 2

| | v1 | **v2** |
|---|---|---|
| Units | 18 | **35** (new gentle *Starter* level, plus more in every level) |
| Lessons | 18 | **105** short lessons (3 per unit: 📚 Words, 💬 Phrases, 🗣️ Talk) |
| Vocabulary | none | **350 words** with pictures and der/die/das colours |
| Phrases | 103 | **213** |
| Speaking turns | 59 | **222** (personal questions + role-plays) |
| Free conversation | none | **🗣️ Daily talk**: Fritz chats about everything you've learned |
| Hands-free mode | none | the mic opens by itself after Fritz asks |

**The levels go up gently:**

| Level | Units | Fritz's speed | Strictness |
|---|---|---|---|
| A0 Starter | greetings, introductions, German sounds, numbers, family, colours and things | slow | very forgiving |
| A1 Beginner | café, supermarket, days and time, home, hobbies, weather | slower | forgiving |
| A2 Elementary | directions, clothes, routine, the past, making plans, restaurants, transport | | |
| B1 Intermediate | doctor, job interview, opinions, travel trouble, feelings, environment | normal | normal |
| B2 Upper-intermediate | formal phone calls, debating, storytelling, complaints, news and media | normal | normal |
| C1 Advanced | idioms, presenting, nuanced argument, negotiating, networking small talk | normal | normal |

**Every unit has three short lessons (about 5 minutes each):**

- **📚 Words:** a new word card (picture, article in colour, audio, say it), then pick the meaning, pick the German, *which word do you hear?*, **der/die/das**, match pairs and speaking drills.
- **💬 Phrases:** listen and repeat, translate, build the sentence from tiles, tap what you hear, match pairs and speaking drills.
- **🗣️ Talk:** Fritz asks *you* questions ("Hast du Geschwister?", "Was machst du für die Umwelt?"). Answer in your own words, and he accepts any sensible answer and suggests another natural way to say it. Then comes a role-play (baker, waiter, doctor, landlord, HR manager…).

**These stay as in v1:** XP, combos, a daily goal, a streak, stars, and mistakes coming back at the end of a lesson. **🔁 Practice** reviews due words and phrases with spaced repetition.

**Voice and microphone fixes:**

- Fritz now avoids the odd "novelty" voices on macOS and prefers natural-sounding ones ("Natural", "Online", "Premium", "Enhanced", Google).
- The mic says **"Speak now!"** the moment it's actually listening.
- It keeps listening through short pauses and stops by itself about 1.5 seconds after you finish.
- You can answer again straight away, even while Fritz is still talking.
- Sound effects no longer clash with Fritz's voice.

Version 1 is preserved as the git tag `v1.0.0`.

## 🔊 The voices

Every word, sentence, question and conversation line (about 1,060 in all) is a **recording** made with
[Piper](https://github.com/OHF-Voice/piper1-gpl), a free, open-source neural speech engine, with its German
"Thorsten" voice ([Thorsten-Voice](https://github.com/thorstenMueller/Thorsten-Voice), CC0) for Fritz.
Since v4.2, Lena's voice is "Sarah" from [ElevenLabs](https://elevenlabs.io) (model `eleven_turbo_v2_5`,
recorded on a paid plan with a commercial licence), a warm, smooth woman's voice; both Lenas (v4.0 and v4.2) use it.

- Fritz sounds clear and identical on every phone and computer.
- Anything without a recording falls back to the device's own voice.
- ⚙️ Settings → *Clear recorded voice* switches the recordings off.

After editing lessons, re-record the changed lines (only new lines are generated):

```bash
pip install piper-tts
curl -LO https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/high/de_DE-thorsten-high.onnx
curl -LO https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/high/de_DE-thorsten-high.onnx.json
python tools/make_audio.py de_DE-thorsten-high.onnx
python tools/make_mouth.py        # lip-sync data for 3D Fritz

# Lena: needs your own ElevenLabs key (with Text to Speech access), set in the terminal, never in a file here.
# Only lines that aren't recorded yet are sent (about 0.5 credit per character).
export ELEVENLABS_API_KEY=...
python tools/make_audio.py eleven:EXAVITQu4vr4xnSDxMaL:eleven_turbo_v2_5 --tutor js/tutor-lena.js --out audio-lena
python tools/make_mouth.py audio-lena
# Exact timing of every sound, for Lena's lip-sync (the key also needs the Forced Alignment permission).
# Only clips not timed yet are sent; clips without timing keep the loudness-based lip-sync.
python tools/make_audio.py eleven --align --tutor js/tutor-lena.js --out audio-lena
```

## 📱 On your phone

You can put Fritz on your Home Screen:

- **iPhone (Safari):** open the site → tap **Share** → **Add to Home Screen**. The icon opens Fritz **in Safari**,
  because Apple doesn't let Home Screen web apps use speech recognition. If you added an icon before version 2.2,
  delete it and add it again.
- **Android (Chrome):** open the site → tap **⋮** → **Install app**. It runs as a full-screen app, microphone included.

**What's different on a phone:**

- **Full-screen lessons** with a compact Fritz who doesn't repeat what's already on the card.
- **🎤 in the bottom bar,** right under your thumb.
- Big touch targets, a vibration on right and wrong answers (Android), and the screen stays awake during lessons.
- The bottom bar steps aside while you type.
- Works with the iPhone notch and home bar.

**Tips:**
- Use headphones, so the microphone doesn't hear Fritz.
- Wait for the green **"Speak now!"** before talking.
- **Answers are checked while you speak:** as soon as your sentence is right, Fritz reacts, with no waiting for silence.
- **iPhone:** speech recognition needs **Dictation** on (Settings → General → Keyboard → Enable Dictation).

## Run it locally

```bash
cd sprich-mit-fritz
python3 -m http.server 8000
```

Then open <http://localhost:8000> in **Chrome, Edge or Safari**. The microphone needs `localhost` or `https`.

## Deploying updates (GitHub Pages)

The site is served from the `main` branch. After changing files:

```bash
git add -A && git commit -m "Describe the change" && git push
```

The live site updates about a minute later. If you change JavaScript or CSS, bump the `?v=` number on the
pages: change `V` in `tools/make_pages.py` and run it, and change the `CACHE` name in `sw.js`, so returning visitors don't get a cached old version.

## Browser support

| Feature | Chrome / Edge | Safari (macOS, iOS) | Firefox |
|---|---|---|---|
| Fritz speaks | ✅ | ✅ | ✅ |
| You speak (speech recognition) | ✅ (needs internet) | ✅ | ❌ (typing fallback) |

**For the best voice:**
- **Edge** has the most natural free German voices ("Microsoft Katja/Conrad Online (Natural)").
- On a **Mac**, install *Anna (Premium)* or *Petra (Premium)* under System Settings → Accessibility → Spoken Content → System voice → Manage Voices.
- Pick the voice in ⚙️ Settings.

## Project layout

```
tools/page.html      the page all versions are made from: shell, header, settings dialog (edit this, then run tools/make_pages.py)
fritz/index.html     Fritz v2.2 (classic): made by tools/make_pages.py; don't edit the built pages by hand
3d/index.html        Fritz v3.0 (3D fox): also made by tools/make_pages.py
lena-doll/index.html Lena v4.0 (3D doll): also made by tools/make_pages.py
lena/index.html      Lena v4.2 (video call): also made by tools/make_pages.py
fritz/, 3d/, lena-doll/, lena/manifest.webmanifest  Home Screen names and icons for each version
css/style.css        styling and Fritz's animations
js/course/base.js    W(), P(), Q() helpers for writing content
js/course/a0.js …    one file per level, so it's easy to add units
js/match.js          forgiving answer matching (fuzzy, umlaut/ß-tolerant, wildcards)
js/speech.js         recorded voice + device-voice fallback; listening that checks answers as you speak
audio/               recordings (*.m4a), clips.js (the list of recorded lines), mouth.js (lip-sync)
tools/               make_audio.py + collect_texts.js (re-record lines), make_mouth.py (lip-sync),
                     make_pages.py (rebuild every page after changing tools/page.html),
                     slim_avatar.py (shrink the avatar: python tools/slim_avatar.py mpfb.glb avatars/lena.glb)
js/buddy.js          Fritz: SVG cartoon, moods, talking mouth, speech bubble
js/fox3d.js          3D Fritz (three.js): body, moods, lip-sync, blinking, tail; sits on top of buddy.js
js/lena3d.js         3D Lena and her living room (three.js): poses, moods, lip-sync, gestures
js/lena-stage.js     Lena v4.0's fixed video panel with captions
js/lena-call.js      Lena's video-call screen (v4.1+): call bar and timer, captions, your "Du" tile
js/lena-human.js     Lena (v4.2) herself: TalkingHead + avatars/lena.glb, lip-sync timed from audio-lena/mouth.js
avatars/lena.glb     the realistic 3D woman (CC0, from TalkingHead's mpfb.glb)
video/               Lena's welcome video on the home screen (made with ElevenLabs, 640×360, ~1.5 MB)
js/tutor-lena.js     turns Fritz's lines into Lena's (name, pronouns), shared with the recording tool
audio-lena/          Lena's recordings, clips.js and mouth.js
js/app.js            lessons, exercises, XP/streak/goal, spaced review, daily talk, routing
sw.js                offline support (network first, so updates always show; the avatar and CDN libraries are cached once)
icons/               app icons (made from Fritz's drawing)
```

## Adding content

Open a level file in `js/course/` and copy a unit:

```js
{
  id: "a1-pets", icon: "🐶", title: "Haustiere", sub: "Pets",
  goal: "Talk about animals.",
  words: [ W("der Hund", "dog", "🐶"), W("die Katze", "cat", "🐱"), /* … */ ],
  phrases: [ P("Ich habe einen Hund.", "I have a dog."), /* … */ ],
  questions: [ Q("Hast du ein Haustier?", "Do you have a pet?", "ja *|nein *|ich habe *", "Ja, ich habe eine Katze.") ],
  dialogue: { scene: "…", turns: [ Q(…) ], outro: ["Tschüss!", "Bye!"] },
}
```

In answer patterns, `|` separates alternatives and `*` means "any words".
Write patterns in lower case with `ae/oe/ue/ss` instead of `ä/ö/ü/ß`.

## Ideas for version 3

- **AI conversation partner:** open-ended chat with an LLM. This needs a small backend, such as a Cloudflare Worker, to keep the API key secret.
- **Studio-quality audio:** pre-recorded neural voice clips for every phrase.
- **Installable app (PWA):** works offline and installs on phones.
- **Cloud sync:** progress across devices.
