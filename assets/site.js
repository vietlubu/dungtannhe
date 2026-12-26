// Landing page only. Loaded in <head> without defer, so the language is right before the first paint.
const root = document.documentElement;
root.classList.add('js');

const TITLES = { vi: document.title, en: "Don't Melt! (Đừng Tan Nhé!): keep the snowman in the shade" };

function setLang(lang) {
  root.lang = lang;
  document.title = TITLES[lang];
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  const game = document.querySelector('.phone iframe');
  if (game) game.title = lang === 'vi' ? 'Trò chơi Đừng Tan Nhé!' : "The game Don't Melt!";
}

function firstLang() {
  const asked = new URLSearchParams(location.search).get('lang');
  if (asked in TITLES) return asked;
  try {
    const saved = localStorage.getItem('lang');
    if (saved in TITLES) return saved;
  } catch { /* storage is blocked: fall through to the browser's language */ }
  return navigator.language.startsWith('vi') ? 'vi' : 'en';
}

setLang(firstLang());

addEventListener('DOMContentLoaded', () => {
  setLang(root.lang);

  document.querySelector('.switch').addEventListener('click', (e) => {
    const lang = e.target.closest('[data-lang]')?.dataset.lang;
    if (!lang) return;
    setLang(lang);
    try { localStorage.setItem('lang', lang); } catch { /* the choice then lasts until the page closes */ }
    // An old ?lang= would beat the new choice after a reload.
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  });

  // Large screen with a mouse: the game runs in the phone frame. Everywhere else the links open play/.
  const inFrame = matchMedia('(min-width: 900px) and (pointer: fine)');
  const phone = document.querySelector('.phone');
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-play]');
    if (!link || !inFrame.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    let game = phone.querySelector('iframe');
    if (!game) {
      game = document.createElement('iframe');
      game.src = link.href;
      game.allow = 'autoplay; fullscreen';
      phone.replaceChildren(game);
      setLang(root.lang);
    }
    phone.scrollIntoView({ block: 'center' });
    game.focus({ preventScroll: true });
  });

  // Hero: the cloud's shadow is its projection from the sun onto the road, as in the game.
  const scene = document.querySelector('.scene');
  const [sun, cloud, man, road, shadow] = ['.sun', '.cloud', '.man', '.ground', '.shadow'].map((s) => scene.querySelector(s));
  const wedge = scene.querySelector('polygon');
  const rays = scene.querySelector('path');
  function cast() {
    const box = scene.getBoundingClientRect();
    const c = cloud.getBoundingClientRect();
    const m = man.getBoundingClientRect();
    const half = sun.offsetHeight / 2;
    const sx = half + (sun.value / 100) * (box.width - 2 * half);
    const sy = sun.offsetTop + half;
    const floor = road.offsetTop + 60;
    const cy = c.bottom - box.top - 8;
    const left = c.left - box.left;
    const right = c.right - box.left;
    const [a, b] = [left, right].map((x) => sx + ((x - sx) * (floor - sy)) / (cy - sy));
    wedge.setAttribute('points', `${left},${cy} ${right},${cy} ${b},${floor} ${a},${floor}`);
    rays.setAttribute('d', `M${sx} ${sy}L${a} ${floor}M${sx} ${sy}L${b} ${floor}`);
    shadow.style.width = `${b - a}px`;
    shadow.style.translate = `${a}px`;
    const x = (m.left + m.right) / 2 - box.left;
    const shaded = a < x && x < b;
    scene.classList.toggle('shaded', shaded);
    man.classList.toggle('px-idle', shaded);
    man.classList.toggle('px-hot', !shaded);
  }
  sun.addEventListener('input', cast);
  new ResizeObserver(cast).observe(scene);
});
