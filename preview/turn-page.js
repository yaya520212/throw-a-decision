'use strict';

const qa = new URLSearchParams(location.search).get('qa');
const key = TurnPageStore.KEY + (qa ? '::qa-' + qa : '');
const habitKey = HabitStore.KEY + (qa ? '::qa-' + qa : '');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const popAudio = new Audio('../miniprogram/assets/sounds/water-pop.wav');
popAudio.preload = 'auto';
popAudio.volume = .82;
const fx = TurnPageFx.create({
  requestFrame: requestAnimationFrame, cancelFrame: cancelAnimationFrame,
  reduced,
  createLayer: (width,height) => Object.assign(document.createElement('canvas'), { width,height }),
});
const root = document.querySelector('#turn-root');
const template = document.querySelector('#turn-template');
const page = TurnPage({
  reduced,
  habitStorage: {
    read: () => localStorage.getItem(habitKey),
    write: value => localStorage.setItem(habitKey, JSON.stringify(value)),
  },
  playPop() {
    popAudio.currentTime = 0;
    popAudio.play().catch(() => {});
  },
  stopPop: () => popAudio.pause(),
  ripple(x,y,dx,dy) {
    const water = field.getBoundingClientRect();
    const surface = canvas.getBoundingClientRect();
    fx.ripple(x+water.left-surface.left,y+water.top-surface.top,dx,dy);
  },
  read: () => localStorage.getItem(key),
  write: value => localStorage.setItem(key, JSON.stringify(value)),
  navigate(url) {
    location.href = (url.includes('/index') ? './index.html' : url.includes('/focus') ? './focus.html' : './habits.html') +
      (qa ? '?qa=' + encodeURIComponent(qa) : '');
  },
  burst(e) {
    const canvas = root.querySelector('#waterFx').getBoundingClientRect();
    const bubble = e.currentTarget.getBoundingClientRect();
    fx.burst(bubble.left + bubble.width / 2 - canvas.left, bubble.top + bubble.height / 2 - canvas.top, bubble.width/2);
  },
  clearEffects: () => fx.clear(),
  destroy: () => fx.destroy(),
});

const evaluate = (expr, scope) => new Function('s', 'with(s){return (' + expr + ')}')(scope);
const interpolate = (value, scope) =>
  value.replace(/{{([\s\S]*?)}}/g, (_, expr) => String(evaluate(expr, scope) ?? ''));
const browserStyle = value => value.replace(/(-?[\d.]+)rpx/g, (_, amount) => 'calc(' + amount + ' * var(--rpx))');

function expand(node, scope) {
  if (node.nodeType === Node.TEXT_NODE) {
    node.textContent = interpolate(node.textContent, scope);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  if (node.hasAttribute('data-for')) {
    const values = evaluate(node.getAttribute('data-for').slice(2, -2), scope);
    const fragment = document.createDocumentFragment();
    node.removeAttribute('data-for');
    values.forEach(item => {
      const copy = node.cloneNode(true);
      expand(copy, { ...scope, item });
      fragment.append(copy);
    });
    node.replaceWith(fragment);
    return;
  }
  if (node.hasAttribute('data-if') && !evaluate(node.getAttribute('data-if').slice(2, -2), scope)) {
    node.remove();
    return;
  }
  for (const attr of [...node.attributes]) {
    if (attr.name === 'data-hidden') {
      node.hidden = Boolean(evaluate(attr.value.slice(2, -2), scope));
      node.removeAttribute(attr.name);
    } else if (attr.value.includes('{{')) {
      const value = interpolate(attr.value, scope);
      node.setAttribute(attr.name, attr.name === 'style' ? browserStyle(value) : value);
    }
  }
  if (node.tagName === 'IMG' && node.getAttribute('src')?.startsWith('/assets/')) {
    node.src = '../miniprogram' + node.getAttribute('src');
  }
  for (const child of [...node.childNodes]) expand(child, scope);
}

function replaceRegion(selector) {
  const next = template.content.querySelector(selector).cloneNode(true);
  expand(next, page.data);
  root.querySelector(selector).replaceWith(next);
}

function reconcileBubbles() {
  const field = root.querySelector('.bubble-field');
  const source = template.content.querySelector('.bubble-slot');
  const previous = new Map([...field.querySelectorAll('.bubble-slot')].map(slot => [slot.dataset.bubbleSlot, slot]));
  for (const item of page.data.bubbles) {
    const existing = previous.get(item.id);
    if (existing) {
      previous.delete(item.id);
      continue;
    }
    const slot = source.cloneNode(true);
    slot.removeAttribute('data-for');
    expand(slot, { ...page.data, item });
    field.append(slot);
  }
  for (const stale of previous.values()) stale.remove();
}

function updateSlots(update) {
  for (const slot of root.querySelectorAll('.bubble-slot')) {
    const id = slot.dataset.bubbleSlot;
    if (update.poses) slot.style.cssText = update.poses[id];
    if (update.popping) {
      slot.querySelector('.mood-bubble').classList.toggle('popping', Boolean(update.popping[id]));
      const remove = slot.querySelector('.delete');
      if (remove) remove.hidden = Boolean(update.popping[id]);
    }
  }
}

page.setData = function (update) {
  Object.assign(this.data, update);
  if (update.side) {
    const focusTab = document.activeElement.closest?.('.side-tabs');
    root.querySelector('.water-page').classList.toggle('light', update.side === 'light');
    root.querySelector('.water-page').classList.toggle('heavy', update.side === 'heavy');
    for (const selector of ['.side-tabs']) replaceRegion(selector);
    if (focusTab) root.querySelector('.side-tabs .active').focus({ preventScroll: true });
  }
  if (update.side) replaceRegion('.pond-koi');

  if ('koiStyle' in update) root.querySelector('.pond-koi').style.cssText = update.koiStyle;
  if (update.bubbles) reconcileBubbles();
  if (update.poses || update.popping) updateSlots(update);
  if ('feedback' in update) root.querySelector('.feedback').textContent = update.feedback;
  if ('modal' in update) {
    const masks = root.querySelectorAll('.sheet-mask');
    const templates = template.content.querySelectorAll('.sheet-mask');
    masks.forEach((mask, index) => {
      if (!templates[index]) return;
      const next = templates[index].cloneNode(true);
      expand(next, page.data);
      mask.replaceWith(next);
    });
    const focusTarget = update.modal === 'add'
      ? '[data-field=formText]'
      : update.modal === 'concept'
        ? '.concept-sheet .save'
        : '.add';
    root.querySelector(focusTarget)?.focus({ preventScroll: true });
  }
  if ('error' in update) root.querySelector('.error').textContent = update.error;
};

root.addEventListener('click', event => {
  const el = event.target.closest('[data-bind-tap], [data-catch-tap]');
  if (!el) return;
  page[el.dataset.bindTap || el.dataset.catchTap]?.({ currentTarget: el, keyboard: event.detail === 0 });
});
root.addEventListener('input', event => {
  const el = event.target.closest('[data-bind-input]');
  if (el) page[el.dataset.bindInput]?.({ currentTarget: el, detail: { value: el.value } });
});
root.addEventListener('keydown', event => {
  if (event.key === 'Escape' && page.data.modal) page.close();
});

let pointer = null;
root.addEventListener('pointerdown', event => {
  if (pointer) {
    pointer = null;
    page.bubbleCancel();
    page.waterEnd();
    return;
  }
  if (!event.isPrimary || event.button !== 0) return;
  const bubble = event.target.closest('.mood-bubble');
  const water = event.target.closest('.water-hit');
  const target = bubble || water;
  if (!target) return;
  pointer = { id: event.pointerId, water: Boolean(water) };
  target.setPointerCapture(event.pointerId);
  page[water ? 'waterStart' : 'bubbleStart']({ currentTarget: target, touches: [event] });
});
root.addEventListener('pointermove', event => {
  if (pointer?.id === event.pointerId) page[pointer.water ? 'waterMove' : 'bubbleMove']({ touches: [event] });
});
root.addEventListener('pointerup', event => {
  if (pointer?.id !== event.pointerId) return;
  page[pointer.water ? 'waterEnd' : 'bubbleEnd']();
  pointer = null;
});
root.addEventListener('pointercancel', event => {
  if (pointer?.id !== event.pointerId) return;
  page[pointer.water ? 'waterEnd' : 'bubbleCancel']();
  pointer = null;
});

const initial = template.content.cloneNode(true);
for (const node of [...initial.childNodes]) expand(node, page.data);
root.replaceChildren(initial);
const canvas = root.querySelector('#waterFx');
const art = root.querySelector('.water-art');
if (art.complete && art.naturalWidth) fx.setWaterTexture(art);
else art.addEventListener('load', () => fx.setWaterTexture(art), { once:true });
const field = root.querySelector('.bubble-field');
function resizeFx() {
  const { width, height } = canvas.getBoundingClientRect();
  fx.attach(canvas, width, height, devicePixelRatio || 1);
  const water = field.getBoundingClientRect();
  page.measureWater(water.width, water.height, water.left, water.top);
}
const resizeObserver = new ResizeObserver(resizeFx);
resizeObserver.observe(canvas);
resizeObserver.observe(field);
resizeFx();
if (!document.hidden) page.onShow();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) page.onHide();
  else page.onShow();
});
window.addEventListener('pageshow', event => { if (event.persisted) page.onShow(); });
window.addEventListener('pagehide', event => {
  if (event.persisted) { page.onHide(); return; }
  resizeObserver.disconnect();
  page.onUnload();
});
