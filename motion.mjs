const animatedSections = '.hero, .quick-links, .idea-panel, .prompt-panel, .references, .fusion-panel, .custom-panel, .paint-studio';
const notices = new Set(['prompt-message', 'draw-message', 'paint-status', 'profile-message', 'export-message']);
const ease = 'cubic-bezier(.18,.72,.28,1)';

export function installMotion() {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const topbar = document.querySelector('.topbar');
  const hero = document.querySelector('.hero');
  const photo = document.querySelector('.hero-image');
  const status = document.querySelector('#motion-status');
  const statusText = status.querySelector('.motion-status-text');
  const progress = document.querySelector('.page-progress');
  let scheduled = false;
  let closeNotice;
  let scrollSpan = 0;

  function positionBar() {
    scheduled = false;
    const y = Math.max(0, window.scrollY);
    progress.style.transform = `scaleX(${scrollSpan > 0 ? Math.min(1, y / scrollSpan) : 0})`;
    topbar.classList.toggle('is-scrolled', y > 4);
  }

  function measure() {
    scrollSpan = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    scheduleBar();
  }

  function scheduleBar() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(positionBar);
  }

  addEventListener('scroll', scheduleBar, { passive: true });
  addEventListener('resize', measure, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.querySelector('main'));
  measure();

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }, index) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        if (reducedMotion.matches) return;
        target.animate([{ opacity: .46, transform: 'translateY(16px) scale(.986)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }],
          { duration: 570, delay: Math.min(index, 5) * 35, easing: ease, fill: 'backwards' });
      });
    }, { threshold: .08 });
    document.querySelectorAll(animatedSections).forEach(section => observer.observe(section));
  }

  hero.addEventListener('pointermove', event => {
    if (reducedMotion.matches || !pointer.matches) return;
    const box = hero.getBoundingClientRect();
    photo.style.setProperty('--motion-x', `${((event.clientX - box.left) / box.width - .5) * 13}px`);
    photo.style.setProperty('--motion-y', `${((event.clientY - box.top) / box.height - .5) * 10}px`);
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { photo.style.removeProperty('--motion-x'); photo.style.removeProperty('--motion-y'); });

  return function showMotionNotice(id, text) {
    if (!text || !notices.has(id)) return;
    clearTimeout(closeNotice);
    statusText.textContent = text;
    status.dataset.working = String(text.startsWith('正在'));
    status.classList.add('show');
    closeNotice = setTimeout(() => status.classList.remove('show'), text.startsWith('正在') ? 5200 : 2600);
  };
}
