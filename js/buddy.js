/*
 * Fritz the fox: an SVG cartoon with moods (idle, happy, sad, listening, thinking)
 * and a mouth that moves while he speaks. There is one Fritz; views move him around.
 */
const Buddy = (() => {
  const root = document.createElement('div');
  root.className = 'buddy idle';
  root.innerHTML = `
    <div class="bubble" aria-live="polite">
      <div class="bubble-de"></div>
      <div class="bubble-en"></div>
    </div>
    <button class="buddy-figure" type="button" aria-label="Fritz the fox. Click him!">
      <span class="listen-ring"></span>
      <svg class="fox" viewBox="0 0 200 222" role="img" aria-hidden="true">
        <g class="fox-head">
          <g class="ear ear-l"><path d="M44 84 L52 16 L96 60 Z" fill="#EF8A2B"/><path d="M54 72 L58 34 L82 60 Z" fill="#FFE1BE"/></g>
          <g class="ear ear-r"><path d="M156 84 L148 16 L104 60 Z" fill="#EF8A2B"/><path d="M146 72 L142 34 L118 60 Z" fill="#FFE1BE"/></g>
          <ellipse cx="100" cy="110" rx="68" ry="60" fill="#F28C28"/>
          <path d="M34 112 Q54 178 100 180 Q146 178 166 112 Q132 140 100 128 Q68 140 34 112 Z" fill="#FFF6EC"/>
          <circle class="blush" cx="57" cy="132" r="9" fill="#FF8FA0"/>
          <circle class="blush" cx="143" cy="132" r="9" fill="#FF8FA0"/>
          <g class="brows">
            <path d="M60 90 L86 83" stroke="#7A3E12" stroke-width="5" stroke-linecap="round"/>
            <path class="brow-r" d="M140 90 L114 83" stroke="#7A3E12" stroke-width="5" stroke-linecap="round"/>
          </g>
          <g class="eyes eyes-open">
            <ellipse cx="74" cy="106" rx="8.5" ry="10.5" fill="#2B2D42"/><circle cx="77.5" cy="101.5" r="3.2" fill="#fff"/>
            <ellipse cx="126" cy="106" rx="8.5" ry="10.5" fill="#2B2D42"/><circle cx="129.5" cy="101.5" r="3.2" fill="#fff"/>
          </g>
          <g class="eyes eyes-happy" fill="none" stroke="#2B2D42" stroke-width="5" stroke-linecap="round">
            <path d="M64 108 Q74 95 84 108"/><path d="M116 108 Q126 95 136 108"/>
          </g>
          <ellipse cx="100" cy="129" rx="9.5" ry="6.5" fill="#2B2D42"/>
          <path class="mouth mouth-closed" d="M87 143 Q100 154 113 143" fill="none" stroke="#2B2D42" stroke-width="4" stroke-linecap="round"/>
          <path class="mouth mouth-sad" d="M88 152 Q100 142 112 152" fill="none" stroke="#2B2D42" stroke-width="4" stroke-linecap="round"/>
          <g class="mouth mouth-open"><ellipse cx="100" cy="148" rx="11" ry="9" fill="#5B1F2A"/><ellipse cx="100" cy="153" rx="7" ry="3.8" fill="#FF7A8A"/></g>
        </g>
        <g class="scarf">
          <path d="M52 170 Q100 194 148 170 L150 179 Q100 203 50 179 Z" fill="#222"/>
          <path d="M50 179 Q100 203 150 179 L151 188 Q100 212 49 188 Z" fill="#D62828"/>
          <path d="M49 188 Q100 212 151 188 L151 197 Q100 221 49 197 Z" fill="#F6C324"/>
        </g>
      </svg>
    </button>`;

  const deEl = root.querySelector('.bubble-de');
  const enEl = root.querySelector('.bubble-en');
  const MOODS = ['idle', 'happy', 'sad', 'listening', 'thinking'];
  let token = 0;

  function set(mood) {
    root.classList.remove(...MOODS);
    root.classList.add(MOODS.includes(mood) ? mood : 'idle');
  }

  const own = t => (typeof TUTOR !== 'undefined' ? TUTOR.fix(t) : t); // Lena v4.0 says her own lines
  if (typeof TUTOR !== 'undefined') root.querySelector('.buddy-figure').setAttribute('aria-label', own('Fritz the fox. Click him!'));

  function bubble(de, en) {
    de = own(de); en = own(en);
    deEl.textContent = de || '';
    enEl.textContent = en || '';
    root.classList.toggle('no-bubble', !de);
    root.querySelector('.bubble').classList.remove('pop');
    void root.offsetWidth; // restart the pop animation
    root.querySelector('.bubble').classList.add('pop');
  }

  /** Show a speech bubble and speak it aloud with a moving mouth. */
  async function say(de, en, { mood = 'idle', slow = false, silent = false, display, delay = 0 } = {}) {
    const my = ++token;
    root.classList.remove('talking'); // a new line always replaces the last one, even a silent one
    // `display` lets Fritz say something without showing it (listening exercises).
    if (display !== undefined) bubble(display, ''); else bubble(de, en);
    set(mood);
    if (silent) return;
    await Speech.speak(de, { slow, delay, onstart: () => { if (my === token) root.classList.add('talking'); } });
    if (my === token) root.classList.remove('talking');
  }

  function quiet() { token++; root.classList.remove('talking'); }

  function mount(el) { el.appendChild(root); }

  // Clicking Fritz gets a reaction — he is a character, not a picture.
  const POKES = [
    ['Hihi! Das kitzelt!', 'Hehe! That tickles!'],
    ['Übung macht den Meister!', 'Practice makes perfect!'],
    ['Ich bin Fritz, der Fuchs.', 'I\'m Fritz the fox.'],
    ['Sprich mit mir!', 'Talk to me!'],
    ['Du machst das super!', 'You\'re doing great!'],
    ['Na, alles klar?', 'Hey, all good?'],
  ];
  root.querySelector('.buddy-figure').addEventListener('click', () => {
    if (root.classList.contains('listening')) return;
    const [de, en] = POKES[Math.floor(Math.random() * POKES.length)];
    say(de, en, { mood: 'happy' }).then(() => set('idle'));
  });

  return { mount, set, say, bubble, quiet, el: root };
})();
