// Applies the saved light/dark choice before first paint and wires the toggle.
(() => {
  const root = document.documentElement;
  const media = matchMedia('(prefers-color-scheme: dark)');
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch {}
  if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;

  const current = () => root.dataset.theme || (media.matches ? 'dark' : 'light');

  function sync() {
    const dark = current() === 'dark';
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.content = dark ? '#1b1916' : '#f6f2ec';
      meta.removeAttribute('media');
    });
    const button = document.getElementById('theme-toggle');
    if (button) {
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      button.title = button.getAttribute('aria-label');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    sync();
    const toggle = document.getElementById('theme-toggle');
    toggle?.addEventListener('click', () => {
      const apply = () => {
        root.dataset.theme = current() === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('theme', root.dataset.theme); } catch {}
        sync();
      };
      const box = toggle.getBoundingClientRect();
      root.style.setProperty('--reveal-x', `${box.left + box.width / 2}px`);
      root.style.setProperty('--reveal-y', `${box.top + box.height / 2}px`);
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (document.startViewTransition && !still) {
        document.startViewTransition(apply);
      } else {
        // Fallback: a short colour fade where view transitions are unavailable.
        root.classList.add('theme-fade');
        apply();
        setTimeout(() => root.classList.remove('theme-fade'), 350);
      }
    });
  });
  media.addEventListener('change', sync);
})();
