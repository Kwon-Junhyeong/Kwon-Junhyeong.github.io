const dialog = document.querySelector('dialog');
const stage = dialog.querySelector('.stage');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const controls = new Map();

for (const button of document.querySelectorAll('.toggle')) {
  const panel = button.closest('[data-motion-group]') || button.closest('.media');
  const video = panel.querySelector('video');
  const images = panel.querySelectorAll('img[data-motion]');
  const state = { visible: false, enabled: !reduceMotion.matches };
  function refresh() {
    const active = state.enabled && state.visible && !document.hidden && !dialog.open;
    button.setAttribute('aria-label', (state.enabled ? 'Pause' : 'Play') + ' animation');
    button.querySelector('use').setAttribute('href', state.enabled ? '#pause' : '#play');
    if (video) {
      if (active) {
        video.play().catch(err => {
          if (err.name !== 'AbortError') {
            state.enabled = false;
            button.setAttribute('aria-label', 'Play video');
            button.querySelector('use').setAttribute('href', '#play');
          }
        });
      } else video.pause();
    } else {
      for (const image of images) {
        const file = active ? image.dataset.motion : image.dataset.still;
        if (image.getAttribute('src') !== file) image.src = file;
      }
    }
  }
  controls.set(panel, {state, refresh});
  button.addEventListener('click', () => {
    state.enabled = !state.enabled;
    refresh();
  });
  refresh();
}
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const track = controls.get(entry.target);
    track.state.visible = entry.isIntersecting;
    track.refresh();
  }
});
controls.forEach((_, panel) => observer.observe(panel));
function updateAll() { controls.forEach(track => track.refresh()); }
document.addEventListener('visibilitychange', updateAll);
reduceMotion.addEventListener('change', () => {
  controls.forEach(track => { track.state.enabled = !reduceMotion.matches; });
  updateAll();
});

document.querySelectorAll('.view, .view-demo').forEach(button => {
  button.addEventListener('click', () => {
    const film = button.dataset.file.endsWith('.mp4');
    const item = document.createElement(film ? 'video' : 'img');
    item.src = 'media/' + (reduceMotion.matches && button.dataset.file === 'bearing.webp' ? 'bearing.png' : button.dataset.file);
    if (film) {
      item.controls = item.loop = item.muted = item.autoplay = item.playsInline = true;
      item.setAttribute('aria-label',button.dataset.title);
    } else item.alt = button.dataset.title;
    stage.replaceChildren(item);
    dialog.querySelector('p').textContent = button.dataset.title;
    dialog.showModal();
    updateAll();
  });
});
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  // A new demo can open before the previous close event is delivered.
  if (dialog.open) return;
  stage.querySelector('video')?.pause();
  stage.replaceChildren();
  updateAll();
});
