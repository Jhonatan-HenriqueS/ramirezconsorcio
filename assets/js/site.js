'use strict';

const form = document.querySelector('#pedido');
const amount = form.elements.valor;
const range = document.querySelector('#faixa-valor');
const error = document.querySelector('#erro');
const currency = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
const decimal = new Intl.NumberFormat('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const modes = {
  parcela: {label: 'Parcela mensal desejada', min: 100, max: 10000, value: '1.500,00'},
  credito: {label: 'Valor total do crédito', min: 10000, max: 1000000, value: '150.000,00'}
};
let mode = 'parcela';

function readAmount() {
  const raw = amount.value.trim();
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(raw)) return NaN;
  return Number(raw.replaceAll('.', '').replace(',', '.'));
}

function clearError() {
  error.textContent = '';
  amount.removeAttribute('aria-invalid');
}

function syncRange() {
  const value = readAmount();
  if (!Number.isFinite(value) || value <= 0) return;
  // A faixa orienta a escolha inicial. O campo também aceita outros orçamentos.
  range.min = Math.min(modes[mode].min, value);
  range.max = Math.max(modes[mode].max, value);
  range.value = value;
  range.setAttribute('aria-valuetext', currency.format(Number(range.value)));
  document.querySelector('#minimo').textContent = currency.format(Number(range.min));
  document.querySelector('#maximo').textContent = currency.format(Number(range.max));
}

form.addEventListener('change', event => {
  if (event.target.name !== 'modo') return;
  modes[mode].value = amount.value;
  mode = event.target.value;
  const config = modes[mode];
  document.querySelector('#rotulo-quantia').textContent = config.label;
  range.setAttribute('aria-label', 'Ajustar ' + config.label.toLowerCase());
  amount.value = config.value;
  range.min = config.min;
  range.max = config.max;
  clearError();
  syncRange();
});

amount.addEventListener('input', () => { clearError(); syncRange(); });
amount.addEventListener('blur', () => {
  const value = readAmount();
  if (Number.isFinite(value) && value > 0) amount.value = decimal.format(value);
});
range.addEventListener('input', () => {
  amount.value = decimal.format(Number(range.value));
  range.setAttribute('aria-valuetext', currency.format(Number(range.value)));
  clearError();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const value = readAmount();
  if (!Number.isFinite(value) || value <= 0 || !Number.isSafeInteger(Math.round(value * 100))) {
    error.textContent = 'Informe um valor positivo em reais, como 1.500,00.';
    amount.setAttribute('aria-invalid', 'true');
    amount.focus();
    return;
  }
  const destination = new URL(form.action);
  destination.searchParams.set('text', [
    'Olá, Paulo! Gostaria de uma simulação de consórcio.',
    'Meu objetivo: ' + form.elements.objetivo.value + '.',
    modes[mode].label + ': ' + currency.format(value) + '.'
  ].join('\n'));
  window.location.assign(destination.href);
});
document.querySelectorAll('[data-objetivo]').forEach(link => {
  link.addEventListener('click', () => {
    form.elements.objetivo.value = link.dataset.objetivo;
    form.elements.objetivo.focus({preventScroll: true});
  });
});
syncRange();

const ribbonBox = document.querySelector('.faixa');
const ribbonSvg = ribbonBox.querySelector('svg');
const ribbon = ribbonSvg.querySelector('textPath');
const ribbonLine = ribbonSvg.querySelector('#linha-fita');
const desktopLayout = matchMedia('(min-width: 760px)');

function sizeRibbon() {
  const width = ribbonBox.clientWidth;
  if (!width) return;
  const height = ribbonBox.clientHeight;
  const cardTop = form.getBoundingClientRect().top - ribbonBox.getBoundingClientRect().top;
  const desktop = desktopLayout.matches;
  const startY = desktop ? 30 : cardTop - 18;
  const exitY = Math.min(height - 30, cardTop + form.offsetHeight + 30);
  const bend = desktop ? width * .32 : width * .08;
  const end = desktop ? width * .96 : width * .93;
  const handle = (end - bend) * .55;
  ribbonSvg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  ribbonLine.setAttribute('d', `M -420 ${startY} H ${bend} C ${bend + handle} ${startY}, ${end - handle} ${exitY}, ${end} ${exitY} H ${width + 420}`);
}
sizeRibbon();
new ResizeObserver(sizeRibbon).observe(ribbonBox);
desktopLayout.addEventListener('change', sizeRibbon);
const reviewsHeading = document.querySelector('.reviews h2');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const header = document.querySelector('.nav-fixa');
const cover = document.querySelector('.capa');
let framePending = false;
function updateMotion() {
  framePending = false;
  header.classList.toggle('is-solid', cover.getBoundingClientRect().bottom <= header.getBoundingClientRect().bottom);
  const shift = reducedMotion.matches ? 0 : Math.min(window.scrollY * .18, 390);
  ribbon.setAttribute('startOffset', String(-shift));
  if (reducedMotion.matches) {
    reviewsHeading.style.removeProperty('--review-x');
    return;
  }

  // offsetLeft stays anchored to the layout while the title translates.
  const viewportWidth = document.documentElement.clientWidth;
  const headingLeft = reviewsHeading.offsetParent.getBoundingClientRect().left + reviewsHeading.offsetLeft;
  const headingTop = reviewsHeading.getBoundingClientRect().top;
  const progress = Math.max(0, Math.min(1, (innerHeight - headingTop) / (innerHeight * .82)));
  const start = viewportWidth - headingLeft;
  const end = -Math.min(headingLeft + viewportWidth * .06, viewportWidth * .3);
  const x = Math.max(0, start + (end - start) * progress);
  reviewsHeading.style.setProperty('--review-x', x + 'px');
}
function scheduleMotion() {
  if (!framePending) { framePending = true; requestAnimationFrame(updateMotion); }
}
window.addEventListener('resize', scheduleMotion);
window.addEventListener('scroll', scheduleMotion, {passive: true});
reducedMotion.addEventListener('change', scheduleMotion);
updateMotion();

const menuButton = document.querySelector('.menu-btn');
const menu = document.querySelector('#menu-principal');
function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
}
menuButton.addEventListener('click', () => {
  menuButton.setAttribute('aria-expanded', String(menuButton.getAttribute('aria-expanded') !== 'true'));
});
menu.addEventListener('click', closeMenu);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});

const reviewTrack = document.querySelector('#review-cards');
const reviewControls = document.querySelector('#avaliacoes .review-controls');
const previousReview = reviewControls.querySelector('[data-review-step="-1"]');
const nextReview = reviewControls.querySelector('[data-review-step="1"]');

const reviewCards = [...reviewTrack.children];
const reviewCount = reviewCards.length;

function copyReviewCards() {
  return reviewCards.map(card => {
    const copy = card.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true;
    return copy;
  });
}

reviewTrack.prepend(...copyReviewCards());
reviewTrack.append(...copyReviewCards());

function reviewStep() {
  const [firstCard, secondCard] = reviewTrack.children;
  return secondCard.getBoundingClientRect().left - firstCard.getBoundingClientRect().left;
}

function normalizeReviewIndex(index) {
  return reviewCount + ((index % reviewCount + reviewCount) % reviewCount);
}

function settleReview() {
  const step = reviewStep();
  if (!step) return;
  const index = Math.round(reviewTrack.scrollLeft / step);
  const normalized = normalizeReviewIndex(index);
  // The two positions show identical cards, so the reset is invisible.
  if (index !== normalized) reviewTrack.scrollTo({left: normalized * step, behavior: 'instant'});
}

function moveReview(direction) {
  settleReview();
  const step = reviewStep();
  const index = Math.round(reviewTrack.scrollLeft / step);
  reviewTrack.scrollTo({
    left: (index + direction) * step,
    behavior: reducedMotion.matches ? 'instant' : 'smooth'
  });
}

previousReview.addEventListener('click', () => moveReview(-1));
nextReview.addEventListener('click', () => moveReview(1));
reviewTrack.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  moveReview(event.key === 'ArrowLeft' ? -1 : 1);
});
if ('onscrollend' in reviewTrack) {
  reviewTrack.addEventListener('scrollend', settleReview);
} else {
  let reviewScrollTimer;
  reviewTrack.addEventListener('scroll', () => {
    clearTimeout(reviewScrollTimer);
    reviewScrollTimer = setTimeout(settleReview, 160);
  }, {passive: true});
}

settleReview();
new ResizeObserver(settleReview).observe(reviewTrack);
reviewControls.hidden = false;


const photoGrid = document.querySelector('#conquistas-fotos');
const photos = [...photoGrid.children];
const photoControls = document.querySelector('.conquistas-controls');
const photoCounter = photoControls.querySelector('.conquistas-contador');
const previousPhoto = photoControls.querySelector('[data-photo-step="-1"]');
const nextPhoto = photoControls.querySelector('[data-photo-step="1"]');
let firstPhoto = 0;

function showPhotos(step = 0) {
  const visibleCount = Number(getComputedStyle(photoGrid).getPropertyValue('--visible-photos'));
  const lastStart = Math.max(0, photos.length - visibleCount);
  firstPhoto = Math.max(0, Math.min(firstPhoto + step, lastStart));
  const end = Math.min(firstPhoto + visibleCount, photos.length);
  photos.forEach((photo, index) => {
    photo.hidden = index < firstPhoto || index >= end;
  });
  previousPhoto.disabled = firstPhoto === 0;
  nextPhoto.disabled = firstPhoto === lastStart;
  photoCounter.textContent = `${firstPhoto + 1}/${photos.length}`;
}

previousPhoto.addEventListener('click', () => showPhotos(-1));
nextPhoto.addEventListener('click', () => showPhotos(1));
window.addEventListener('resize', () => showPhotos());
showPhotos();
photoControls.hidden = false;
