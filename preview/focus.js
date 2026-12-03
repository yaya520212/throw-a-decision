'use strict';

const params = new URLSearchParams(location.search);
const qa = params.get('qa');
const key = HabitStore.KEY + (qa ? '::qa-' + qa : '');
const root = document.querySelector('#focus-root');
const template = document.querySelector('#focus-template');

function chooseAvatar() {
  return new Promise((resolve, reject) => {
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = 'image/*';
    picker.oncancel = () => resolve(null);
    picker.onchange = async () => {
      const file = picker.files[0];
      if (!file) return resolve(null);
      const url = URL.createObjectURL(file);
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const size = Math.min(image.width, image.height);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = Math.min(size, 192);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, (image.width - size) / 2, (image.height - size) / 2,
          size, size, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', .82));
      } catch (_) {
        reject(Error('无法读取这张图片'));
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    picker.click();
  });
}

const page = FocusPage({
  read: () => localStorage.getItem(key),
  write: value => localStorage.setItem(key, JSON.stringify(value)),
  chooseAvatar,
  navigate(tab) {
    const routes = { coin: 'index', turn: 'turn-page', habits: 'habits' };
    location.href = './' + routes[tab] + '.html' + (qa ? '?qa=' + encodeURIComponent(qa) : '');
  },
});

const evaluate = (expression, data) => new Function('s', 'with(s){return (' + expression + ')}')(data);
const bound = (value, data) => evaluate(value.slice(2, -2), data);
const interpolate = (value, data) =>
  value.replace(/{{([\s\S]*?)}}/g, (_, expression) => String(evaluate(expression, data) ?? ''));

function expand(node, data) {
  if (node.nodeType === Node.TEXT_NODE) {
    node.textContent = interpolate(node.textContent, data);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  if (node.hasAttribute('data-for')) {
    const items = bound(node.getAttribute('data-for'), data);
    const fragment = document.createDocumentFragment();
    node.removeAttribute('data-for');
    items.forEach((item, index) => {
      const copy = node.cloneNode(true);
      expand(copy, { ...data, item, index });
      fragment.append(copy);
    });
    node.replaceWith(fragment);
    return;
  }
  if (node.hasAttribute('data-if') && !bound(node.getAttribute('data-if'), data)) return node.remove();
  for (const { name, value } of [...node.attributes]) {
    if (name === 'data-hidden' || name === 'data-disabled') node[name.slice(5)] = !!bound(value, data);
    else if (value.includes('{{')) node.setAttribute(name, interpolate(value, data));
  }
  if (node.matches('input,textarea')) node.value = node.getAttribute('value') || '';
  if (node.tagName === 'IMG' && node.getAttribute('src')?.startsWith('/assets/')) {
    node.src = '../miniprogram' + node.getAttribute('src');
  }
  for (const child of [...node.childNodes]) expand(child, data);
}

let typing = false;
let displayedDialog = '';
let dialogTrigger;
let submittingControl;

function render() {
  const previous = submittingControl || document.activeElement;
  const dialogChanged = page.data.dialog !== displayedDialog;
  const nodes = template.content.cloneNode(true);
  for (const node of [...nodes.childNodes]) expand(node, page.data);
  root.replaceChildren(nodes);

  if (dialogChanged && page.data.dialog) {
    dialogTrigger = { ...previous.dataset };
    (root.querySelector('.focus-dialog input, .focus-dialog textarea') ||
      root.querySelector('.dialog-close')).focus({ preventScroll: true });
  } else {
    const target = dialogChanged ? dialogTrigger : previous.dataset;
    const controls = [...root.querySelectorAll('button[data-bind-tap]:not(:disabled)')];
    let control = target?.bindTap && controls.find(button =>
      Object.entries(target).every(([name, value]) => button.dataset[name] === value));
    if (!control && target?.bindTap === 'move') {
      control = controls.find(button => button.dataset.bindTap === 'move' && button.dataset.id === target.id)
        || root.querySelector('.sort-toggle');
    }
    if (control) control.focus({ preventScroll: true });
  }
  displayedDialog = page.data.dialog;
}

page.setData = function (patch) {
  Object.assign(this.data, patch);
  if (!typing) render();
  else {
    const error = root.querySelector('.form-error');
    if (error) {
      error.textContent = this.data.formError;
      error.hidden = !this.data.formError;
    }
  }
};
root.addEventListener('click', event => {
  const control = event.target.closest('[data-bind-tap],[data-catch-tap]');
  if (!control || control.disabled) return;
  submittingControl = control;
  page[control.dataset.bindTap || control.dataset.catchTap]({ currentTarget: control });
  submittingControl = null;
});
root.addEventListener('input', event => {
  const control = event.target;
  if (!control.dataset.bindInput) return;
  typing = true;
  page[control.dataset.bindInput]({ currentTarget: control, detail: { value: control.value } });
  typing = false;
});
root.addEventListener('error', event => {
  if (event.target.dataset.bindError) page.avatarError({ currentTarget: event.target });
}, true);
root.addEventListener('keydown', event => {
  if (!page.data.dialog || event.isComposing) return;
  if (event.key === 'Escape') page.closeDialog();
  if (event.key === 'Tab') {
    const controls = [...root.querySelectorAll('.focus-dialog button:not(:disabled), .focus-dialog input, .focus-dialog textarea')];
    const current = controls.indexOf(document.activeElement);
    if (current === -1 || (event.shiftKey ? current === 0 : current === controls.length - 1)) {
      event.preventDefault();
      controls[event.shiftKey ? controls.length - 1 : 0].focus();
    }
  }
});
window.addEventListener('storage', event => { if (event.key === key && !page.data.dialog) page.refresh(); });
window.addEventListener('pageshow', event => { if (event.persisted) page.onShow(); });
page.onShow();
