// Reserve directory controls before first paint; failed enhancement restores native browsing.
document.documentElement.classList.add('di-js');
window.addEventListener('load', () => {
  if (!document.querySelector('[data-directory].enhanced')) document.documentElement.classList.remove('di-js');
}, { once: true });
