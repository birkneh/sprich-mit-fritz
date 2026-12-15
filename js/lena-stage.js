/*
 * Lena v4.0: Lena lives in a fixed "video" panel that is always on screen —
 * on the left on a computer, at the top on a phone — and her words show as captions under her.
 * Loaded right after buddy.js; js/lena3d.js then draws her and her living room inside the panel.
 */
(function () {
  document.body.classList.add('lena');
  const stage = document.createElement('section');
  stage.className = 'lena-stage';
  stage.setAttribute('aria-label', 'Lena, your German teacher');
  stage.innerHTML = '<div class="lena-fallback" aria-hidden="true">👩‍🏫</div><div class="lena-tag"><b>Lena</b> · Deutschlehrerin</div>';
  document.body.prepend(stage);
  stage.appendChild(Buddy.el);
  Buddy.mount = () => {}; // she stays in her panel; lessons and the home page flow beside or under it
})();
