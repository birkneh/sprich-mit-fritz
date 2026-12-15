/*
 * Lena v4.0: who the tutor is in this version. Loaded only by lena/index.html, before the app.
 * `replace` turns Fritz's lines into Lena's, in order (exact text, not patterns).
 * tools/make_audio.py reads the same JSON, so the recordings match what Lena says.
 */
const TUTOR = /*JSON*/{
  "name": "Lena",
  "he": "she",
  "replace": [
    ["Ich bin Fritz, der Fuchs.", "Ich bin Lena, deine Deutschlehrerin."],
    ["I'm Fritz the fox.", "I'm Lena, your German teacher."],
    ["hauptsächlich für Fuchsbauten.", "hauptsächlich für Sprach-Apps."],
    ["mainly for fox dens.", "mainly for language apps."],
    ["|fuchsbauten *", "|sprach apps *|apps *"],
    ["Fritz has lost his key. Help him find it.", "Lena has lost her key. Help her find it."],
    ["Tell him about", "Tell her about"],
    ["Fritz the fox. Click him!", "Lena, your German teacher. Tap her!"],
    ["Fritz the fox", "Lena"],
    ["Fritz", "Lena"]
  ]
}/*END*/;

TUTOR.fix = s => (typeof s === 'string' ? TUTOR.replace.reduce((t, [a, b]) => t.split(a).join(b), s) : s);

// Make every lesson line Lena's (scenes, questions, dialogue turns, answers).
(function fixCourse(o) {
  if (Array.isArray(o)) o.forEach((v, i) => { if (typeof v === 'string') o[i] = TUTOR.fix(v); else if (v && typeof v === 'object') fixCourse(v); });
  else if (o && typeof o === 'object') for (const k in o) { const v = o[k]; if (typeof v === 'string') o[k] = TUTOR.fix(v); else if (v && typeof v === 'object') fixCourse(v); }
})(COURSE);
