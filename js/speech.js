/*
 * Thin wrapper around the browser's Web Speech API:
 *  - speechSynthesis  → Fritz's German voice (all modern browsers)
 *  - SpeechRecognition → listening to the learner (Chrome, Edge, Safari; not Firefox)
 *
 * v2 listening: the mic keeps listening through short pauses and stops by itself
 * about 1.5 s after you finish speaking, and the UI is told the moment the mic is live.
 */
const Speech = (() => {
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  let germanVoices = [];
  let voice = null;
  let rate = 0.95;
  let levelMul = 1;
  let preferredURI = null;
  const voiceListeners = [];

  // Novelty / effect voices that ship with macOS sound odd for teaching: never pick them by default.
  const NOVELTY = /eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|ralph|kathy/i;
  const PREFS = [/natural|neural|online/i, /premium|enhanced|siri/i, /google/i, /anna|petra|helena|katja|marlene|vicki|markus|yannick|conrad|hedda|stefan/i];

  function rank(v) {
    if (NOVELTY.test(v.name)) return 99;
    const i = PREFS.findIndex(r => r.test(v.name));
    return (i === -1 ? PREFS.length : i) + (/de[-_]DE/i.test(v.lang) ? 0 : 0.5);
  }

  function refresh() {
    if (!synth) return;
    germanVoices = synth.getVoices()
      .filter(v => /^de([-_]|$)/i.test(v.lang))
      .sort((a, b) => rank(a) - rank(b));
    voice = germanVoices.find(v => v.voiceURI === preferredURI) || germanVoices[0] || null;
    voiceListeners.forEach(fn => fn(germanVoices, voice));
  }

  if (synth) {
    refresh();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', refresh);
    else synth.onvoiceschanged = refresh;
  }

  function configure(opts = {}) {
    if (opts.rate) rate = +opts.rate;
    if (opts.levelMul) levelMul = +opts.levelMul;
    if ('voiceURI' in opts) { preferredURI = opts.voiceURI; refresh(); }
  }

  function onVoices(fn) { voiceListeners.push(fn); fn(germanVoices, voice); }

  /** Speak German text. Resolves when finished (or interrupted). */
  function speak(text, { slow = false, onstart, delay = 0 } = {}) {
    return new Promise(resolve => {
      if (!synth) { if (onstart) onstart(); setTimeout(resolve, Math.min(6000, 500 + text.length * 60)); return; }
      if (synth.speaking || synth.pending) synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice ? voice.lang : 'de-DE';
      if (voice) u.voice = voice;
      u.rate = Math.max(0.5, rate * levelMul * (slow ? 0.7 : 1));
      let done = false;
      const finish = () => { if (done) return; done = true; clearTimeout(guard); resolve(); };
      // Chrome occasionally never fires `end`; don't hang the lesson if that happens.
      const guard = setTimeout(finish, 3000 + delay + (text.length * 110) / u.rate);
      u.onstart = () => { if (onstart) onstart(); };
      u.onend = finish;
      u.onerror = finish;
      // A short gap after cancel() avoids a Chrome bug, and lets sound effects finish first.
      setTimeout(() => { if (!done) synth.speak(u); }, 60 + delay);
    });
  }

  function stopSpeaking() { if (synth) synth.cancel(); }

  let rec = null;
  let micOK = false; // becomes true once the mic has worked on this page

  function combine(finals, interim) {
    interim = interim.trim();
    if (!finals.length) return interim ? [interim] : [];
    if (finals.length === 1) return finals[0].map(a => `${a} ${interim}`.trim());
    const head = finals.slice(0, -1).map(f => f[0]).join(' ');
    const last = finals[finals.length - 1];
    return last.map(a => `${head} ${a} ${interim}`.replace(/\s+/g, ' ').trim());
  }

  /**
   * Listen for one German answer. Keeps listening through short pauses and stops
   * `silenceMs` after the last word. Resolves with alternative transcripts, rejects with {code}.
   */
  function listen({ onInterim, onReady, silenceMs = 1500, waitMs = 8000, maxMs = 20000 } = {}) {
    return new Promise((resolve, reject) => {
      if (!SR) { reject({ code: 'unsupported' }); return; }
      stopListening();
      stopSpeaking();
      const r = new SR();
      rec = r;
      r.lang = 'de-DE';
      r.interimResults = true;
      r.maxAlternatives = 5;
      r.continuous = true;
      let finals = [], interim = '', error = null, heard = false, ready = false;
      const timers = {};
      const stop = () => { try { r.stop(); } catch (e) { /* already stopped */ } };
      const markReady = () => {
        if (ready) return;
        ready = true;
        micOK = true;
        if (onReady) onReady();
        timers.wait = setTimeout(() => { if (!heard) stop(); }, waitMs);
        timers.max = setTimeout(stop, maxMs);
      };
      r.onstart = markReady;
      r.onaudiostart = markReady;
      r.onspeechstart = () => { heard = true; };
      r.onresult = e => {
        heard = true;
        finals = [];
        interim = '';
        for (let i = 0; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) finals.push(Array.from(res).map(a => a.transcript.trim()).filter(Boolean));
          else interim += res[0].transcript;
        }
        finals = finals.filter(f => f.length);
        const live = [...finals.map(f => f[0]), interim].join(' ').replace(/\s+/g, ' ').trim();
        if (onInterim && live) onInterim(live);
        // Wait for a pause before stopping; give a little longer while words are still arriving.
        clearTimeout(timers.sil);
        timers.sil = setTimeout(stop, interim ? silenceMs + 500 : silenceMs);
      };
      r.onerror = e => { error = e.error; };
      r.onend = () => {
        Object.values(timers).forEach(clearTimeout);
        if (rec === r) rec = null;
        const alts = combine(finals, interim);
        if (alts.length) resolve(alts);
        else reject({ code: error && error !== 'no-speech' ? error : 'no-speech' });
      };
      try { r.start(); } catch (e) { rec = null; reject({ code: 'start-failed' }); }
    });
  }

  function stopListening() { if (rec) { try { rec.stop(); } catch (e) { /* already stopped */ } } }

  return {
    speak, stopSpeaking, listen, stopListening, configure, onVoices,
    isListening: () => !!rec,
    micReady: () => micOK,
    canSpeak: !!synth,
    canListen: !!SR,
    stopAll() { stopSpeaking(); if (rec) { try { rec.abort(); } catch (e) { /* ignore */ } rec = null; } },
  };
})();
