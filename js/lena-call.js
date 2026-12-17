/*
 * Lena v4.1+: the lesson is a video call with Lena.
 *  - Her video fills the screen (behind the lesson on a computer, the top half on a phone),
 *    with a softly blurred living room behind her, like a real call.
 *  - Her words appear as a chat bubble, each word lighting up as she says it (js/lena-human.js).
 *  - Your words appear as your own bubble while the microphone hears them, and a ring on the
 *    mic fills up until your answer is checked (tap the mic again to check at once).
 * Loaded right after buddy.js; js/lena-human.js then puts the 3D Lena into .call-video.
 */
(function () {
  document.body.classList.add('call');
  // Her welcome video (made with ElevenLabs), shown on the home screen by js/app.js.
  window.WELCOME_VIDEO = {
    src: '../video/lena-welcome.mp4', poster: '../video/lena-welcome.jpg', secs: 7,
    de: 'Hallo! Ich bin Lena, deine Deutschlehrerin. Schön, dass du da bist. Wollen wir zusammen sprechen?',
    en: "Hi! I'm Lena, your German teacher. Nice to have you here. Shall we talk together?",
  };
  const stage = document.createElement('section');
  stage.className = 'call-stage';
  stage.setAttribute('aria-label', 'Video call with Lena, your German teacher');
  stage.innerHTML = `
    <div class="call-bg" aria-hidden="true"><i class="w"></i><i class="cur"></i><i class="lamp"></i><i class="shelf"></i><i class="plant"></i><i class="fl"></i></div>
    <div class="call-video"></div>
    <div class="call-loading" aria-live="polite"><span class="call-spin"></span><b>Lena is joining the call…</b><small class="call-pct"></small></div>
    <div class="call-top">
      <span class="call-chip"><i class="call-dot"></i><b>Lena</b><span class="call-role"> · Deutschlehrerin</span><span class="call-time">00:00</span></span>
    </div>
    <div class="call-cutin" aria-hidden="true">✋ Tap Lena to cut in</div>
    <div class="call-you" aria-live="polite">
      <span class="you-mic"><i></i><i></i><i></i><i></i></span>
      <span class="you-txt"><b>Du</b><span class="you-heard"></span></span>
    </div>`;
  document.body.prepend(stage);
  stage.appendChild(Buddy.el); // her captions (the bubble) and the tap-to-wave area
  Buddy.mount = () => {};

  videoTest(stage);

  // The call timer, like a real video call.
  const t0 = Date.now(), timeEl = stage.querySelector('.call-time');
  const tick = () => { const s = Math.floor((Date.now() - t0) / 1000); timeEl.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  tick(); setInterval(tick, 1000);

  // What the microphone hears, live, in your tile.
  const you = stage.querySelector('.call-you'), heard = stage.querySelector('.you-heard');
  let clearTimer = 0;
  window.addEventListener('fritz:heard', e => {
    clearTimeout(clearTimer);
    heard.textContent = `„${e.detail.text}“`;
    you.classList.add('has-words');
    you.classList.remove('bump'); void you.offsetWidth; you.classList.add('bump');
  });
  // Your words show as a chat bubble under hers; hers moves up by your bubble's height.
  if (window.ResizeObserver) new ResizeObserver(() => stage.style.setProperty('--you-h', you.offsetHeight + 'px')).observe(you);
  // Clear it a little after listening ends, so you can still read what was heard.
  new MutationObserver(() => {
    if (document.body.classList.contains('mic-rec')) { clearTimeout(clearTimer); if (!you.classList.contains('has-words')) heard.textContent = ''; return; }
    clearTimeout(clearTimer);
    clearTimer = setTimeout(() => { you.classList.remove('has-words'); heard.textContent = ''; }, 2600);
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // While she talks you can tap her to cut in (js/lena-human.js). The tile says so; the first few
  // times, a hint over the video says so too.
  let hints = 0;
  window.addEventListener('fritz:speak', () => {
    stage.classList.add('she-talks');
    stage.classList.toggle('show-cutin', hints++ < 3);
  });
  window.addEventListener('fritz:hush', () => stage.classList.remove('she-talks', 'show-cutin'));

  // The desktop lesson panel scrolls by itself, so new exercises start at its top.
  const app = document.getElementById('app');
  window.addEventListener('hashchange', () => { if (app) app.scrollTop = 0; });

  /*
   * v4.3 test: a real video Lena instead of the 3D one (made in ElevenLabs: HeyGen 6 Turbo for
   * each line, a Seedance loop of her listening between lines). Only for the first lesson's lines so far;
   * turn it on with ?video=1 in the address (it stays on), off with ?video=0. While it's on, the
   * 3D model isn't loaded at all. Her voice still comes from the recordings (js/speech.js): the
   * line videos play muted, in step with it.
   */
  function videoTest(stage) {
    const q = new URLSearchParams(location.search);
    try { if (q.has('video')) localStorage.setItem('lenaVideoTest', q.get('video') === '0' ? '' : '1'); } catch (e) { /* private mode */ }
    let on = q.get('video') === '1';
    try { on = on || localStorage.getItem('lenaVideoTest') === '1'; } catch (e) { /* private mode */ }
    if (!on) return;
    window.LENA_VIDEO = true;
    const DIR = (window.FRITZ_BASE || '') + 'video/lines/';
    // Every line of the first lesson (Greetings · Words) and its praise and prompts: 31 so far.
    const LINES = [
      '773cded2', '8b9ef13f', '009f1e4b', '91b64324', '0756c18e', 'ba19e111', '91a13a5b', // Hallo! … Auf Wiedersehen!, Guten Tag!
      '9f02b107', 'd578e8db', 'ceb4cd04', 'e10848f8', 'c5065250', '08002714', '9c93c84b', '6c3f7a14', '48dfbc73', 'f5d7bbdd', // the 10 words
      'd6708ecf', '3134915a', '31b4557e', '5f9b9c37', '300a577e', '021f2d3c', 'c84ee765', // Super! Sehr gut! Toll gemacht! Prima! Genau! Wunderbar! Klasse!
      'b77fc469', '0a2f516a', '78bad00e', '4becbe78', '3f35978c', '54c1bf97', // Fast! … / Hmm, noch einmal … / Du machst das super! / Wie sagt man das …? / Finde die Paare!
      '4b854b25', // Hallo! Ich bin Lena. Lass uns Deutsch sprechen!
    ];
    const VER = '4.3.0';
    stage.classList.add('vid');
    stage.querySelector('.call-top').insertAdjacentHTML('beforeend', '<span class="call-test">Video test · lesson 1</span>');
    const make = cls => {
      const v = document.createElement('video');
      v.className = `vid ${cls}`;
      v.muted = v.defaultMuted = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      return v;
    };
    const idle = make('vid-idle'), line = make('vid-line');
    idle.loop = true; idle.autoplay = true; idle.preload = 'auto';
    idle.poster = `${DIR}listen.jpg?v=${VER}`; idle.src = `${DIR}listen.mp4?v=${VER}`;
    stage.querySelector('.call-video').after(idle, line);
    const play = v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); return p; };
    play(idle);
    document.addEventListener('pointerdown', () => play(idle), { once: true, capture: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) play(idle); });

    // The line videos are small (about 1 s each): load them all now, so each starts the moment she speaks.
    const ready = {};
    LINES.forEach(h => fetch(`${DIR}${h}.mp4?v=${VER}`).then(r => (r.ok ? r.blob() : null))
      .then(b => { if (b) ready[h] = URL.createObjectURL(b); }).catch(() => {}));

    const quiet = () => stage.classList.remove('vid-talk');
    window.addEventListener('fritz:speak', e => {
      const { hash, rate = 1, at = 0, synth } = e.detail || {};
      const src = !synth && ready[hash];
      if (!src) { quiet(); line.pause(); return; } // no video for this line yet: she listens on
      line.src = src;
      const start = () => {
        line.defaultPlaybackRate = line.playbackRate = rate || 1; // slow replays slow the video too
        try { line.currentTime = at / 1000; } catch (err) { /* not seekable yet */ }
      };
      start();
      line.onloadedmetadata = start;
      line.onplaying = () => stage.classList.add('vid-talk');
      play(line);
    });
    line.addEventListener('ended', quiet);
    window.addEventListener('fritz:hush', () => { quiet(); line.pause(); });
  }
})();
