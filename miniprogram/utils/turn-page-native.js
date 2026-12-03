const core = require('./turn-page-store');
const create = require('./turn-page-controller');
const effects = require('./turn-page-fx');
const habits = require('./habit-store');

module.exports = () => {
  let live = null;
  let fx = null;
  let audio = null;
  let effectVersion = 0;
  let rippleOffset = { x: 0, y: 0 };

  function updateHeader(page, callback) {
    const menu = wx.getMenuButtonBoundingClientRect?.();
    const statusBarHeight = (wx.getWindowInfo?.() || wx.getSystemInfoSync?.())?.statusBarHeight || 0;
    const bottom = Math.max(menu?.bottom || 0, statusBarHeight);
    page.setData({ headerStyle: bottom ? 'padding-top:' + (bottom + 10) + 'px;' : '' }, callback);
  }

  function measure() {
    if (!live) return;
    const query = wx.createSelectorQuery().in(live);
    query.select('#waterFx').fields({ node: true, size: true, rect: true });
    query.select('.bubble-field').boundingClientRect();
    query.exec(([canvas, field] = []) => {
      if (!live) return;
      if (field) {
        live.measureWater(field.width, field.height, field.left, field.top);
        rippleOffset = { x: field.left - (canvas?.left || 0), y: field.top - (canvas?.top || 0) };
      }
      if (!canvas?.node) return;
      const node = canvas.node;
      if (!fx) {
        fx = effects.create({
          requestFrame: callback => node.requestAnimationFrame(callback),
          cancelFrame: id => node.cancelAnimationFrame(id),
          createLayer: (width,height) => wx.createOffscreenCanvas?.({ type: '2d', width, height }),
        });
        const art = node.createImage?.();
        if (art) {
          art.onload = () => fx?.setWaterTexture(art);
          art.src = '/assets/turn-spring-water.webp';
        }
      }
      const ratio = wx.getWindowInfo?.().pixelRatio || wx.getSystemInfoSync().pixelRatio || 1;
      fx.attach(node, canvas.width, canvas.height, ratio);
    });
  }

  // Preserve original faces in storage and use legible equivalents where native fonts lack glyphs.
  const platform = {
    displayFace(face) {
      const fallback = {
        '( ꒪⌓ ꒪)': '( °△° )',
        '(ꐦ°᷄д°᷅)': '(>_<)',
        '(৹ᵒ̴̶̷᷄́ฅᵒ̴̶̷᷅৹)': '(;_;)',
        '꒦ິ^꒦ິ': '( T_T )',
        'ദ്ദി˶•̀֊•́)✧': '( •ᴗ• )✧',
        '>ᴗoಣ': '(>ᴗo)',
        '(ᐥᐜᐥ)♡︎ᐝ': '(ᵔᵕᵔ)♡',
        '๑>ᴗ<๑': '(>ᴗ<)',
      };
      return fallback[face] || face;
    },
    read: () => wx.getStorageSync(core.KEY),
    write: value => wx.setStorageSync(core.KEY, value),
    habitStorage: {
      read: () => wx.getStorageSync(habits.KEY),
      write: value => wx.setStorageSync(habits.KEY, value),
    },
    navigate: url => wx.redirectTo({ url }),
    burst(e) {
      if (!live || !fx) return;
      const version = effectVersion;
      const query = wx.createSelectorQuery().in(live);
      query.select('#bubble-' + e.currentTarget.dataset.id).boundingClientRect();
      query.select('#waterFx').boundingClientRect();
      query.exec(([bubble, canvas] = []) => {
        if (bubble && canvas && version === effectVersion) {
          fx?.burst(bubble.left + bubble.width/2 - canvas.left, bubble.top + bubble.height/2 - canvas.top, bubble.width/2);
        }
      });
    },
    ripple(x,y,dx,dy) { fx?.ripple(x+rippleOffset.x,y+rippleOffset.y,dx,dy); },
    playPop() {
      try {
        if (!audio) {
          audio = wx.createInnerAudioContext();
          audio.obeyMuteSwitch = false;
          audio.volume = .82;
          audio.src = '/assets/sounds/water-pop.wav';
        }
        audio.seek(0);
        audio.play();
      } catch (_) {}
    },
    stopPop() { audio?.pause(); },
    clearEffects() { effectVersion++; fx?.clear(); },
    destroy() {
      fx?.destroy();
      fx = null;
      audio?.destroy();
      audio = null;
    },
  };
  const page = create(platform);
  delete page.setData; // Let Page bind updates to WeChat’s render layer.
  const unload = page.onUnload;
  page.onLoad = function () { updateHeader(this); };
  page.onReady = function () { live = this; measure(); };
  page.onResize = function () { updateHeader(this, measure); };
  page.onUnload = function () { unload.call(this); live = null; };
  return page;
};
