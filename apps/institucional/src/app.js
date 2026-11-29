/* CONTREM / Site institucional. No framework or third-party runtime.
   Video slots are optional: add licensed clips only after reviewing docs/media-guide.md.
   Leave a slot empty to keep its optimized photographic fallback. */
const VIDEO_ASSETS = Object.freeze({
  hero: '' // Example: 'assets/hero-loop.mp4' — use only after adding the real file to this module
});

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('navegacao');

function closeMenu({restoreFocus = false} = {}) {
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Abrir menu');
  nav.classList.remove('open');
  document.body.classList.remove('menu-open');
  if (restoreFocus) toggle.focus();
}

toggle.addEventListener('click', () => {
  const willOpen = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(willOpen));
  toggle.setAttribute('aria-label', willOpen ? 'Fechar menu' : 'Abrir menu');
  nav.classList.toggle('open', willOpen);
  document.body.classList.toggle('menu-open', willOpen);
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu()));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') closeMenu({restoreFocus: true});
});
window.matchMedia('(min-width: 951px)').addEventListener('change', event => {
  if (event.matches) closeMenu();
});

// Lightweight progress indicator: one animation-frame update for a burst of scroll events.
const header = document.querySelector('.site-header');
const progress = document.querySelector('.reading-progress');
let scrollQueued = false;
function drawScrollPosition() {
  header.classList.toggle('is-scrolled', window.scrollY > 28);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
  scrollQueued = false;
}
window.addEventListener('scroll', () => {
  if (scrollQueued) return;
  scrollQueued = true;
  window.requestAnimationFrame(drawScrollPosition);
}, {passive: true});
window.addEventListener('resize', drawScrollPosition, {passive: true});
drawScrollPosition();

// Reveal content only if the browser can observe it. No-JS remains fully visible.
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  document.documentElement.classList.add('js-motion');
  const revealObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, {threshold: 0.08, rootMargin: '0px 0px -25px 0px'});
  document.querySelectorAll('[data-reveal]').forEach(el => revealObserver.observe(el));
  reducedMotion.addEventListener('change', event => {
    if (event.matches) {
      revealObserver.disconnect();
      document.documentElement.classList.remove('js-motion');
    }
  }, {once: true});
}

// Optional quiet, muted media. The image is always displayed underneath as fallback.
const lowData = navigator.connection && navigator.connection.saveData;
if (!reducedMotion.matches && !lowData) {
  document.querySelectorAll('video[data-video-slot]').forEach(video => {
    const path = VIDEO_ASSETS[video.dataset.videoSlot];
    if (!path) return;
    const source = document.createElement('source');
    source.src = path;
    source.type = 'video/mp4';
    video.append(source);
    video.addEventListener('playing', () => video.classList.add('is-playing'));
    video.addEventListener('error', () => video.classList.remove('is-playing'));
    source.addEventListener('error', () => video.classList.remove('is-playing'));
    video.load();
    video.play().catch(() => video.classList.remove('is-playing'));
  });
}

// An open disclosure is closed when another one is selected (older browsers too).
const services = [...document.querySelectorAll('.service-row')];
services.forEach(service => service.addEventListener('toggle', () => {
  if (!service.open) return;
  services.forEach(other => { if (other !== service) other.open = false; });
}));

const interest = document.getElementById('interest');
const contact = document.getElementById('contato');
document.querySelectorAll('[data-interest]').forEach(button => button.addEventListener('click', () => {
  interest.value = button.dataset.interest;
  contact.scrollIntoView({behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start'});
  // Do not shift scroll position after navigating to the form.
  document.querySelector('[name="nome"]').focus({preventScroll:true});
}));

// Preserved proposal workflow. This is NOT an email submission and has no backend.
const dialog = document.getElementById('proposal-dialog');
const form = document.getElementById('proposal-form');
const summary = document.getElementById('proposal-summary');
const status = document.getElementById('copy-status');
let proposal = '';

form.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(form);
  const value = name => String(data.get(name) || '').trim();
  proposal = [
    'SOLICITAÇÃO DE PROPOSTA — CONTREM',
    '',
    'Nome: ' + value('nome'),
    'Empresa: ' + value('empresa'),
    'E-mail: ' + value('email'),
    'Interesse: ' + value('interesse'),
    '',
    'Necessidade:',
    value('mensagem')
  ].join('\n');
  summary.textContent = proposal;
  status.textContent = '';
  dialog.showModal();
});

document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});

document.getElementById('copy-proposal').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(proposal);
    status.textContent = 'Texto copiado. Agora você pode compartilhar pelo canal comercial da CONTREM.';
  } catch {
    status.textContent = 'O navegador bloqueou a cópia automática. Selecione o resumo acima ou use a opção de baixar.';
    summary.focus();
  }
});
document.getElementById('download-proposal').addEventListener('click', () => {
  const blob = new Blob([proposal], {type: 'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'solicitacao-contrem.txt';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Arquivo de texto preparado para download.';
});

document.getElementById('year').textContent = String(new Date().getFullYear());
