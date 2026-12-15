/*
 * Thin wrapper around the browser's Web Speech API:
 *  - speechSynthesis  → Fritz's German voice (all modern browsers)
 *  - SpeechRecognition → listening to the learner (Chrome, Edge, Safari; not Firefox)
 */
const Speech = (() => {
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  let germanVoices = [];
  let voice = null;
  let rate = 0.95;
  let preferredURI = null;
  const voiceListeners = [];

  function pickBest(list) {
    const prefs = [/google/i, /natural|neural|online|premium|enhanced/i, /anna|petra|helena|katja|marlene|vicki|markus|yannick/i];
    const de = list.filter(v => /de[-_]DE/i.test(v.lang));
    for (const r of prefs) {
      const v = de.find(x => r.test(x.name)) || list.find(x => r.test(x.name));
      if (v) return v;
    }
    return de[0] || list[0] || null;
  }

  function refresh() {
    if (!synth) return;
    germanVoices = synth.getVoices().filter(v => /^de([-_]|$)/i.test(v.lang));
    voice = germanVoices.find(v => v.voiceURI === preferredURI) || pickBest(germanVoices);
    voiceListeners.forEach(fn => fn(germanVoices, voice));
  }

  if (synth) {
    refresh();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', refresh);
    else synth.onvoiceschanged = refresh;
  }

  function configure(opts = {}) {
    if (opts.rate) rate = +opts.rate;
    if ('voiceURI' in opts) { preferredURI = opts.voiceURI; refresh(); }
  }

  function onVoices(fn) { voiceListeners.push(fn); fn(germanVoices, voice); }

  /** Speak German text. Resolves when finished (or interrupted). */
  function speak(text, { slow = false, onstart } = {}) {
    return new Promise(resolve => {
      if (onstart) onstart();
      if (!synth) { setTimeout(resolve, Math.min(6000, 500 + text.length * 60)); return; }
      if (synth.speaking || synth.pending) synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice ? voice.lang : 'de-DE';
      if (voice) u.voice = voice;
      u.rate = slow ? Math.max(0.5, rate * 0.65) : rate;
      let done = false;
      const finish = () => { if (done) return; done = true; clearTimeout(guard); resolve(); };
      // Chrome occasionally never fires `end`; don't hang the lesson if that happens.
      const guard = setTimeout(finish, 2500 + (text.length * 110) / u.rate);
      u.onend = finish;
      u.onerror = finish;
      setTimeout(() => synth.speak(u), 40); // small gap after cancel() avoids a Chrome bug
    });
  }

  function stopSpeaking() { if (synth) synth.cancel(); }

  let rec = null;

  /** Listen for one German utterance. Resolves with alternative transcripts, rejects with {code}. */
  function listen({ onInterim } = {}) {
    return new Promise((resolve, reject) => {
      if (!SR) { reject({ code: 'unsupported' }); return; }
      stopListening();
      stopSpeaking();
      const r = new SR();
      rec = r;
      r.lang = 'de-DE';
      r.interimResults = true;
      r.maxAlternatives = 5;
      r.continuous = false;
      let finals = null, interim = '', error = null;
      r.onresult = e => {
        let live = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) finals = Array.from(res).map(a => a.transcript.trim()).filter(Boolean);
          else live += res[0].transcript;
        }
        if (live) { interim = live; if (onInterim) onInterim(live); }
      };
      r.onerror = e => { error = e.error; };
      r.onend = () => {
        if (rec === r) rec = null;
        if (finals && finals.length) resolve(finals);
        else if (interim) resolve([interim.trim()]);
        else reject({ code: error || 'no-speech' });
      };
      try { r.start(); } catch (e) { rec = null; reject({ code: 'start-failed' }); }
    });
  }

  function stopListening() { if (rec) { try { rec.stop(); } catch (e) { /* already stopped */ } } }

  return {
    speak, stopSpeaking, listen, stopListening, configure, onVoices,
    isListening: () => !!rec,
    canSpeak: !!synth,
    canListen: !!SR,
    stopAll() { stopSpeaking(); if (rec) { try { rec.abort(); } catch (e) { /* ignore */ } rec = null; } },
  };
})();
