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
})();
