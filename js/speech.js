/*
 * Fritz's voice and ears.
 *
 *  Speaking: every course sentence and Fritz's own lines have a recording made with a
 *  neural German voice (audio/*.m4a, listed in audio/clips.js). Anything without a
 *  recording falls back to the device's own speech synthesis.
 *
 *  Listening: Web Speech API (Chrome, Edge, Safari; not Firefox). Answers are checked
 *  while you speak: the moment what you've said is good enough, Fritz stops listening
 *  and reacts, instead of waiting for silence and the phone's final transcript.
 */
const Speech = (() => {
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  const ua = navigator.userAgent;
  const isIOS = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  // A Home Screen web app on iPhone/iPad: Apple doesn't allow speech recognition there.
  const iosHomeScreen = isIOS && (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches);

  // ---------- recordings ----------
  const norm = t => String(t).replace(/\s+/g, ' ').trim();
  const hash = t => { let h = 0x811c9dc5; for (const ch of norm(t)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  const clips = new Set(typeof CLIPS === 'string' ? CLIPS.split(' ') : []);
  // Pages in a sub-folder (the 3D version lives in /3d/) set window.FRITZ_BASE = '../'.
  const BASE = window.FRITZ_BASE || '';
  const AUDIO = window.FRITZ_AUDIO || 'audio/'; // Lena v4.0 has her own recordings in audio-lena/
  // In Lena v4.0 every line is first turned into Lena's version (js/tutor-lena.js).
  const own = t => (typeof TUTOR !== 'undefined' ? TUTOR.fix(t) : t);
  const clipURL = text => { const h = hash(own(text)); return !clips.has(h) ? null : window.FRITZ_CLIP ? window.FRITZ_CLIP(h) : `${BASE}${AUDIO}${h}.${window.FRITZ_EXT || `m4a?v=${typeof CLIPS_VERSION !== 'undefined' ? CLIPS_VERSION : 1}`}`; };
  const player = typeof Audio !== 'undefined' ? new Audio() : null;
  if (player) { player.preload = 'auto'; player.preservesPitch = true; player.webkitPreservesPitch = true; }
  let useRecordings = true;
  // Lena v4.1 follows along: 'fritz:speak' when a line starts (with its length), 'fritz:hush' when it stops.
  const tell = (name, detail) => { try { window.dispatchEvent(new CustomEvent(name, { detail })); } catch (e) { /* old browser */ } };

  // ---------- device voices (fallback) ----------
  let germanVoices = [];
  let voice = null;
  let rate = 0.95;
  let levelMul = 1;
  let preferredURI = null;
  const voiceListeners = [];

  // Novelty / effect voices that ship with Apple devices sound odd for teaching: never pick them by default.
  const NOVELTY = /eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|ralph|kathy/i;
  const PREFS = [/natural|neural|online/i, /premium|enhanced|siri/i, /google/i, /anna|petra|helena|katja|marlene|vicki|markus|yannick|conrad|hedda|stefan|martin/i];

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
    if ('recordings' in opts) useRecordings = !!opts.recordings;
  }

  function onVoices(fn) { voiceListeners.push(fn); fn(germanVoices, voice); }

  /** Unlock audio on iPhone. Call from inside a tap. */
  function unlock() {
    if (player && !player.dataset.unlocked) {
      player.dataset.unlocked = '1';
      player.muted = true;
      player.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
      const p = player.play();
      if (p && p.then) p.then(() => { player.pause(); player.muted = false; }).catch(() => { player.muted = false; });
      else player.muted = false;
    }
    if (synth && !synth.speaking) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); }
  }

  let speakId = 0;
  const missing = new Set();

  /** Speak German text. Resolves when finished (or interrupted). */
  function speak(text, { slow = false, onstart, delay = 0 } = {}) {
    text = own(text);
    const id = ++speakId;
    halt();
    const url = useRecordings && player ? clipURL(text) : null;
    if (url) {
      return new Promise(resolve => {
        let done = false, started = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(guard);
          if (current === finish) current = null;
          resolve();
        };
        const guard = setTimeout(finish, 15000 + delay);
        const fallback = () => {
          if (done) return;
          done = true;
          clearTimeout(guard);
          if (current === finish) current = null;
          if (id !== speakId) return resolve();
          speakSynth(text, { slow, onstart }).then(resolve);
        };
        current = finish;
        setTimeout(() => {
          if (done || id !== speakId) return finish();
          player.onplaying = () => {
            if (id !== speakId || started) return;
            started = true;
            if (onstart) onstart();
            tell('fritz:speak', { text, hash: hash(text), rate: player.playbackRate, ms: (player.duration || 0) * 1000, at: player.currentTime * 1000 });
          };
          player.onended = () => { if (id === speakId) { tell('fritz:hush'); finish(); } };
          player.onerror = () => { if (id === speakId) (started ? finish() : fallback()); };
          player.muted = false;
          playingHash = hash(text);
          player.src = url;
          player.playbackRate = Math.min(2, Math.max(0.5, (rate / 0.95) * levelMul * (slow ? 0.72 : 1)));
          const p = player.play();
          if (p && p.catch) p.catch(err => { if (id !== speakId || (err && err.name === 'AbortError')) finish(); else fallback(); });
        }, 30 + delay);
      });
    }
    if (useRecordings && clips.size && text.trim()) missing.add(norm(text));
    if (!delay) return speakSynth(text, { slow, onstart });
    return new Promise(r => setTimeout(r, delay)).then(() => (id === speakId ? speakSynth(text, { slow, onstart }) : undefined));
  }

  function speakSynth(text, { slow = false, onstart } = {}) {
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
      const guard = setTimeout(finish, 3000 + (text.length * 110) / u.rate);
      u.onstart = () => { if (onstart) onstart(); tell('fritz:speak', { text, rate: u.rate, ms: (text.length * 68) / u.rate, at: 0, synth: true }); };
      u.onend = () => { tell('fritz:hush'); finish(); };
      u.onerror = () => { tell('fritz:hush'); finish(); };
      setTimeout(() => { if (!done) synth.speak(u); }, 60); // a short gap after cancel() avoids a Chrome bug
    });
  }

  /**
   * How far Fritz's mouth should be open right now, 0–1 (used by the 3D Fritz).
   * Recordings use pre-computed lip-sync data (audio/mouth.js); the device voice gets a natural-looking wobble.
   */
  let playingHash = null;
  function mouth() {
    if (player && !player.paused && playingHash && typeof MOUTH !== 'undefined' && MOUTH[playingHash]) {
      const lv = MOUTH[playingHash];
      const f = player.currentTime * (typeof MOUTH_FPS !== 'undefined' ? MOUTH_FPS : 20);
      const i = Math.floor(f), k = f - i;
      const a = +(lv[i] || 0), b = +(lv[i + 1] || 0);
      return (a + (b - a) * k) / 9;
    }
    if (synth && synth.speaking) {
      const t = performance.now() / 1000;
      return Math.max(0, 0.45 + 0.35 * Math.sin(t * 17) + 0.2 * Math.sin(t * 7.3));
    }
    return 0;
  }

  let current = null; // resolves the recording that's playing now
  function halt() {
    tell('fritz:hush');
    if (player && !player.paused) player.pause();
    if (current) { const c = current; current = null; c(); }
    if (synth && (synth.speaking || synth.pending)) synth.cancel();
  }
  function stopSpeaking() { speakId++; halt(); }

  /** Download upcoming recordings in the background so they play instantly. */
  const preloaded = new Set();
  function preload(texts) {
    if (!useRecordings) return;
    const urls = [...new Set(texts.map(clipURL).filter(Boolean))].filter(u => !preloaded.has(u));
    let i = 0;
    const next = () => {
      if (i >= urls.length) return;
      const u = urls[i++];
      preloaded.add(u);
      fetch(u).catch(() => {}).finally(next);
    };
    for (let k = 0; k < 4; k++) next();
  }

  // ---------- listening ----------
  let rec = null;
  let micOK = false; // becomes true once the mic has worked on this page
  // ...or straight away if this site already has microphone permission (not on iPhone/iPad, where
  // listening must start from a tap), so hands-free works from the very first question.
  try {
    if (!isIOS && navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' }).then(p => { if (p.state === 'granted') micOK = true; }).catch(() => {});
    }
  } catch (e) { /* no permissions API */ }

  function combine(finals, interim) {
    interim = interim.trim();
    if (!finals.length) return interim ? [interim] : [];
    if (finals.length === 1) return finals[0].map(a => `${a} ${interim}`.trim());
    const head = finals.slice(0, -1).map(f => f[0]).join(' ');
    const last = finals[finals.length - 1];
    return last.map(a => `${head} ${a} ${interim}`.replace(/\s+/g, ' ').trim());
  }

  /**
   * Listen for one German answer. Resolves with alternative transcripts, rejects with {code}.
   *  accept(alts) – optional check run on every partial result: return 'now' to finish at once,
   *                 a number of ms to finish after that much quiet (more words reset it), or false.
   *  silenceMs    – finish this long after the last word if `accept` hasn't approved the answer.
   *  onPending(ms)– called each time the "I'll check in … ms" countdown (re)starts, so the
   *                 page can show it; finishListening() checks at once.
   */
  let finishCurrent = null;
  function listen({ onInterim, onReady, onPending, accept, silenceMs = 1100, waitMs = 9000, maxMs = 25000 } = {}) {
    return new Promise((resolve, reject) => {
      if (!SR) { reject({ code: iosHomeScreen ? 'ios-home-screen' : 'unsupported' }); return; }
      stopListening();
      stopSpeaking();
      const r = new SR();
      rec = r;
      r.lang = 'de-DE';
      r.interimResults = true;
      r.maxAlternatives = 5;
      r.continuous = true;
      let finals = [], interim = '', error = null, heard = false, ready = false, settled = false;
      const timers = {};
      const settle = (ok, value) => {
        if (settled) return;
        settled = true;
        Object.values(timers).forEach(clearTimeout);
        if (rec === r) { rec = null; finishCurrent = null; }
        try { r.abort(); } catch (e) { /* already stopped */ }
        if (ok) resolve(value); else reject(value);
      };
      const finishNow = () => {
        const alts = combine(finals, interim);
        if (alts.length) settle(true, alts);
        else settle(false, { code: error && error !== 'no-speech' && error !== 'aborted' ? error : 'no-speech' });
      };
      const markReady = () => {
        if (ready) return;
        ready = true;
        micOK = true;
        if (onReady) onReady();
        timers.wait = setTimeout(() => { if (!heard) finishNow(); }, waitMs);
        timers.max = setTimeout(finishNow, maxMs);
      };
      r.onstart = markReady;
      r.onaudiostart = markReady;
      r.onspeechstart = () => { heard = true; };
      r.onresult = e => {
        if (settled) return;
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
        if (live) tell('fritz:heard', { text: live });
        const alts = combine(finals, interim);
        let verdict = false;
        if (accept && alts.length) { try { verdict = accept(alts); } catch (err) { verdict = false; } }
        if (verdict === 'now' || verdict === true) { settle(true, alts); return; }
        const wait = typeof verdict === 'number' ? verdict : verdict === 'soon' ? 350 : silenceMs;
        clearTimeout(timers.sil);
        timers.sil = setTimeout(finishNow, wait);
        if (onPending) onPending(wait, !!verdict);
      };
      r.onerror = e => {
        error = e.error;
        if (error === 'no-speech' || error === 'aborted') return;
        const alts = combine(finals, interim);
        if (alts.length) settle(true, alts);
        else settle(false, { code: iosHomeScreen && /not-allowed|service-not-allowed|audio-capture/.test(error) ? 'ios-home-screen' : error });
      };
      r.onend = () => { if (!settled) finishNow(); };
      finishCurrent = finishNow;
      try { r.start(); } catch (e) { rec = null; settle(false, { code: iosHomeScreen ? 'ios-home-screen' : 'start-failed' }); }
    });
  }

  function stopListening() { if (rec) { try { rec.stop(); } catch (e) { /* already stopped */ } } }
  /** Check what's been said so far right away (the "check now" tap). */
  function finishListening() { if (finishCurrent) finishCurrent(); else stopListening(); }

  return {
    clock: () => (player && !player.paused ? player.currentTime * 1000 : null), // where the recording is, in ms
    speak, stopSpeaking, listen, stopListening, finishListening, configure, onVoices, preload, unlock, mouth,
    hasRecording: t => !!clipURL(t), missing, recordingCount: () => clips.size, hash, isIOS, iosHomeScreen,
    isListening: () => !!rec,
    micReady: () => micOK,
    canSpeak: !!synth || !!player,
    canListen: !!SR,
    stopAll() { stopSpeaking(); if (rec) { try { rec.abort(); } catch (e) { /* ignore */ } rec = null; } },
  };
})();
