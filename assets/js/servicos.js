'use strict';

{
  const section = document.querySelector('#servicos');
  const sequence = section.querySelector('.servicos-sequencia');
  const stage = section.querySelector('.servicos-palco');
  const photos = [...stage.querySelectorAll('.servico-foto')];
  const captions = [...stage.querySelectorAll('.servico-texto')];
  const controls = stage.querySelector('.servicos-controles');
  const [previous, next] = controls.querySelectorAll('button');
  const counter = controls.children[1];
  const roomy = matchMedia('(min-width: 900px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)');
  const last = photos.length - 1;

  // Position and size are percentages of the pinned stage, followed by corner radius and opacity.
  const opening = [29, 25, 42, 53, 22, 1];
  const spread = [0, 0, 100, 100, 0, 1];
  const featured = [17, 5, 48, 90, 22, 1];
  const previousThumb = [2, 5, 12, 23, 12, 1];
  const nextThumb = [69, 76, 13, 20, 12, 1];
  const exited = [-15, 0, 12, 18, 12, 0];
  const queued = [92, 106, 13, 20, 12, 0];
  const moments = 1 + last;
  let current = -1;
  let frame = 0;

  function clamp(value) {
    return Math.max(0, Math.min(value, 1));
  }

  function pictureAt(index, active) {
    const offset = index - active;
    if (offset < -1) return exited;
    if (offset === -1) return previousThumb;
    if (offset === 0) return featured;
    if (offset === 1) return nextThumb;
    return queued;
  }

  function draw(photo, from, to, fraction, layer) {
    const [left, top, width, height, radius, opacity] = from.map((value, i) =>
      value + (to[i] - value) * fraction
    );
    Object.assign(photo.style, {
      left: left + '%', top: top + '%', width: width + '%', height: height + '%',
      borderRadius: radius + 'px', opacity, zIndex: layer
    });
  }

  function showCaption(index) {
    if (current === index) return;
    const focusedCaption = captions.find(caption => caption.contains(document.activeElement));
    current = index;
    controls.hidden = index < 0;
    previous.disabled = index <= 0;
    next.disabled = index >= last;
    counter.textContent = `${index + 1}/${photos.length}`;
    captions.forEach((caption, position) => {
      caption.classList.toggle('ativo', position === index);
      caption.inert = position !== index;
    });
    if (focusedCaption && focusedCaption.inert && index >= 0) {
      captions[index].querySelector('a').focus({preventScroll: true});
    }
  }

  function update() {
    frame = 0;
    const distance = sequence.offsetHeight - stage.offsetHeight;
    const inset = parseFloat(getComputedStyle(stage).top);
    const progress = clamp((inset - sequence.getBoundingClientRect().top) / distance) * moments;
    if (progress < 1) {
      const expanding = progress < .55;
      const t = expanding ? progress / .55 : (progress - .55) / .45;
      const eased = t * t * (3 - 2 * t);
      photos.forEach((photo, index) => {
        const resting = pictureAt(index, 0);
        const from = index === 0 ? (expanding ? opening : spread) : queued;
        const to = index === 0 && expanding ? spread : resting;
        draw(photo, from, to, index === 0 || !expanding ? eased : 0, index === 0 ? 3 : 1);
      });
      showCaption(progress >= .90 ? 0 : -1);
      return;
    }

    const position = progress - 1;
    const fromIndex = Math.min(Math.floor(position), last);
    const toIndex = Math.min(fromIndex + 1, last);
    const t = fromIndex === last ? 1 : clamp((position - fromIndex - .14) / .72);
    const eased = t * t * (3 - 2 * t);
    photos.forEach((photo, index) => {
      const layer = index === toIndex && t > 0 ? 3 : index === fromIndex ? 2 : 1;
      draw(photo, pictureAt(index, fromIndex), pictureAt(index, toIndex), eased, layer);
    });
    showCaption(t >= .52 ? toIndex : fromIndex);
  }

  function scheduleFrame() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function goTo(index) {
    const destination = Math.max(0, Math.min(index, last));
    const distance = sequence.offsetHeight - stage.offsetHeight;
    const inset = parseFloat(getComputedStyle(stage).top);
    window.scrollTo({
      top: window.scrollY + sequence.getBoundingClientRect().top - inset + distance * (1 + destination) / moments,
      behavior: 'smooth'
    });
  }

  function syncLayout() {
    section.classList.toggle('servicos--animado', roomy.matches);
    if (roomy.matches) {
      window.addEventListener('scroll', scheduleFrame, {passive: true});
      window.addEventListener('resize', scheduleFrame);
      scheduleFrame();
      return;
    }
    window.removeEventListener('scroll', scheduleFrame);
    window.removeEventListener('resize', scheduleFrame);
    cancelAnimationFrame(frame);
    frame = 0;
    current = -1;
    photos.forEach(photo => photo.removeAttribute('style'));
    captions.forEach(caption => { caption.inert = false; caption.classList.remove('ativo'); });
    controls.hidden = true;
  }

  previous.addEventListener('click', () => goTo(current - 1));
  next.addEventListener('click', () => goTo(current + 1));
  roomy.addEventListener('change', syncLayout);
  syncLayout();
}
