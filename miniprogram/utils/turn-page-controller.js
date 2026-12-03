(function (root, factory) {
  if (typeof module === 'object') module.exports = factory(require('./turn-page-store'), require('./turn-page-fx'), require('./habit-store'));
  else root.TurnPage = factory(root.TurnPageStore, root.TurnPageFx, root.HabitStore);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (core, effects, habits) {
  'use strict';

  const PRESETS = {
    heavy: [],
    light: [],
  };
  const POP_MS = 320;

  function prepare(item) {
    const letters = Array.from(item.text || '');
    const count = letters.length;
    const rows = count > 8 ? 3 : count > 4 ? 2 : 1;
    const line = index => letters.slice(Math.floor(index * count / rows), Math.floor((index + 1) * count / rows)).join('');
    return { ...item, line1: line(0), line2: line(1), line3: line(2) };
  }

  return function create(platform = {}) {
    let store;
    let gesture = null;
    let ignoredTap = '';
    let stroke = null;
    let waterLeft = 0;
    let waterTop = 0;
    let width = 290;
    let height = 360;
    let liveIds = '';
    let catalogue = new Map();
    let clock = 0;
    let running = false;
    let feedbackTimer;
    let habitStore;
    const rewardRandom = platform.rewardRandom || Math.random;
    const pond = effects.createPond({ reduced: platform.reduced, random: platform.random });
    const popTimers = new Map();

    function publish(page, update = {}) {
      const bodies = pond.bodies();
      const ids = bodies.map(body => body.id).join(',');
      if (ids !== liveIds) {
        liveIds = ids;
        update.bubbles = bodies.map(body => catalogue.get(body.id));
      }
      const poses = {};
      for (const { id, r, x, y, press, axis, mode } of bodies) {
        poses[id] = 'width:' + 2 * r + 'px;height:' + 2 * r + 'px;transform:translate3d(' +
          (x-r).toFixed(1) + 'px,' + (y-r).toFixed(1) + 'px,0);--axis:' + axis.toFixed(2) +
          'rad;--tight:' + (1-press).toFixed(3) + ';--wide:' + (1+press*.54).toFixed(3) +
          ';z-index:' + (gesture?.id === id ? 4 : mode === 'pop' ? 3 : 1) + ';';
      }
      page.setData({ ...update, poses });
    }

    function seed(page, side, update = {}, preferred) {
      if (!store) return;
      const stored = store.snapshot()[side];
      const presets = PRESETS[side].map((text, i) => ({ id: side + '-preset-' + i, text, kind: 'word' }));
      const items = [...stored, ...presets].filter(item => !page.data.popped[item.id] && !page.data.popping[item.id]);
      catalogue = new Map(items.map(item => [item.id, prepare(item.kind === 'face' && platform.displayFace ? {...item, face:platform.displayFace(item.face)} : item)]));
      pond.reset(items, width, height, preferred, !preferred);
      update.koiStyle = '';
      publish(page, update);
    }

    function ripple(page, touch) {
      const x = touch.clientX - waterLeft;
      const y = touch.clientY - waterTop;
      if (x < 0 || x > width || y < 0 || y > height || page.data.modal) return;
      const dx = stroke ? touch.clientX - stroke.x : 0;
      const dy = stroke ? touch.clientY - stroke.y : 0;
      stroke = { x: touch.clientX, y: touch.clientY, at: Date.now() };
      pond.disturb(x, y);
      platform.ripple?.(x, y, dx, dy);
      publish(page);
    }

    const page = {
      data: {
        side: 'heavy', bubbles: [], poses: {}, popping: {}, popped: {},
        modal: '', formText: '', formFace: '', faceExamples: core.SAFE_FACES.join('  '),
        error: '', feedback: '', koiStyle: '', headerStyle: '',
      },
      setData(update) { Object.assign(this.data, update); },
      measureWater(w, h, left = 0, top = 0) {
        waterLeft = left;
        waterTop = top;
        if (w < 120 || h < 150 || Math.abs(w-width) + Math.abs(h-height) < 2) return;
        pond.resize(w,h);
        width = w;
        height = h;
        publish(this);
      },
      waterStart(e) {
        if (e.touches?.length !== 1) { this.waterEnd(); return; }
        ripple(this, e.touches[0]);
      },
      waterMove(e) {
        if (e.touches?.length !== 1) { this.waterEnd(); return; }
        if (!stroke || Date.now()-stroke.at < 145) return;
        const touch = e.touches[0];
        if (Math.hypot(touch.clientX-stroke.x, touch.clientY-stroke.y) >= 24) ripple(this, touch);
      },
      waterEnd() { stroke = null; },
      selectSide(e) {
        const side = e.currentTarget.dataset.side;
        if (!['heavy', 'light'].includes(side) || side === this.data.side || !store) return;
        this.bubbleCancel();
        this.waterEnd();
        platform.clearEffects?.();
        clearTimeout(feedbackTimer);
        seed(this, side, { side, feedback: '' });
      },
      bubbleStart(e) {
        if (e.touches?.length !== 1) { this.bubbleCancel(); return; }
        const id = e.currentTarget.dataset.id;
        const body = pond.bodies().find(item => item.id === id);
        if (!body || body.mode === 'pop') return;
        const { clientX, clientY } = e.touches[0];
        ignoredTap = '';
        gesture = { id, clientX, clientY, x: body.x, y: body.y, lastX: clientX, lastY: clientY, at: Date.now(), moved:false };
        pond.hold(id);
      },
      bubbleMove(e) {
        if (!gesture) return;
        if (e.touches?.length !== 1) { this.bubbleCancel(); return; }
        const { clientX, clientY } = e.touches[0];
        const dx = clientX - gesture.clientX;
        const dy = clientY - gesture.clientY;
        if (!gesture.moved && Math.hypot(dx, dy) < 6) return;
        const time = Date.now();
        const elapsed = Math.max(16, time-gesture.at);
        gesture.vx = (clientX-gesture.lastX) * 450 / elapsed;
        gesture.vy = (clientY-gesture.lastY) * 450 / elapsed;
        Object.assign(gesture, { at:time, lastX:clientX, lastY:clientY, moved:true });
        pond.move(gesture.id, gesture.x+dx, gesture.y+dy);
        publish(this);
      },
      bubbleEnd() {
        if (!gesture) return;
        const { id, moved, vx, vy, at } = gesture;
        const coast = moved && Date.now()-at < 100;
        if (moved) ignoredTap = id;
        gesture = null;
        pond.release(id, coast ? vx : 0, coast ? vy : 0);
        publish(this);
      },
      bubbleCancel() {
        if (!gesture) return;
        const { id, x, y, moved } = gesture;
        if (moved) pond.move(id,x,y);
        ignoredTap = id;
        gesture = null;
        pond.release(id);
        publish(this);
      },
      pop(e) {
        const id = e.currentTarget.dataset.id;
        if (ignoredTap === id && !e.keyboard) {
          ignoredTap = '';
          return;
        }
        const item = this.data.bubbles.find(bubble => bubble.id === id);
        if (!item || this.data.popping[id] || this.data.popped[id]) return;
        platform.burst?.(e);
        platform.playPop?.();
        pond.freeze(id);
        let feedback = item.kind === 'word' && item.reframe
          ? item.reframe
          : (this.data.side === 'light' && item.kind === 'word' ? '像这样「' + item.text + '」。' : '');
        clearTimeout(feedbackTimer);
        if (this.data.side === 'heavy' && platform.habitStorage && rewardRandom() < 0.2) {
          const amount = rewardRandom() < 0.5 ? 1 : 2;
          try {
            habitStore ||= habits.createStore(platform.habitStorage);
            habitStore.awardBubbleCoins(amount);
            feedback = feedback ? feedback + ' · +' + amount + ' 硬币' : '+' + amount + ' 硬币';
          } catch (_) {
            feedback = feedback ? feedback + ' · 硬币未入账' : '硬币未入账，请检查本机存储';
          }
        }
        if (feedback) {
          feedbackTimer = setTimeout(() => this.setData({ feedback: '' }), 4500);
        }
        publish(this, {
          popping: { ...this.data.popping, [id]: true },
          feedback,
        });
        const timer = setTimeout(() => {
          popTimers.delete(id);
          const popping = { ...this.data.popping };
          delete popping[id];
          if (pond.bodies().some(body => body.id === id)) pond.drop(id,true);
          publish(this, { popping, popped: { ...this.data.popped, [id]: true } });
        }, POP_MS);
        popTimers.set(id, timer);
      },
      openAdd() {
        this.bubbleCancel();
        this.setData({ modal: 'add', formText: '', formFace: '', error: '' });
      },
      openConcept() {
        this.bubbleCancel();
        this.setData({ modal: 'concept', error: '' });
      },
      field(e) { this.setData({ [e.currentTarget.dataset.field]: e.detail.value }); },
      save() {
        if (!store) return;
        try {
          const item = store.add(this.data.side, this.data.formText, this.data.formFace);
          seed(this, this.data.side, { modal: '', error: '' }, item.id);
        } catch (error) { this.setData({ error: error.message }); }
      },
      remove(e) {
        if (!store) return;
        try {
          store.remove(this.data.side, e.currentTarget.dataset.id);
          seed(this, this.data.side, { error: '' });
        } catch (error) { this.setData({ error: error.message }); }
      },
      close() { this.setData({ modal: '', error: '' }); },
      stop() {},
      nav(e) {
        const tab = e.currentTarget.dataset.tab;
        if (tab === 'coin') platform.navigate?.('/pages/index/index');
        if (tab === 'time') platform.navigate?.('/pages/habits/habits');
        if (tab === 'focus') platform.navigate?.('/pages/focus/focus');
      },
      onLoad() {},
      onShow() {
        if (running) return;
        running = true;
        let last = Date.now();
        clock = setInterval(() => {
          const now = Date.now();
          const dt = Math.min(.05,(now-last)/1000);
          last = now;
          if (this.data.modal || (!this.data.bubbles.length && !pond.fish())) return;
          pond.step(dt);
          const fish = pond.fish();
          const koiStyle = fish ? 'opacity:.89;transform:translate3d(' + (fish.x-38).toFixed(1) +
            'px,' + (fish.y-22.8).toFixed(1) + 'px,0) rotate(' + fish.angle.toFixed(3) + 'rad);' : '';
          publish(this, { koiStyle });
        }, 33);
      },
      onHide() {
        this.waterEnd();
        this.bubbleCancel();
        clearInterval(clock);
        running = false;
        platform.clearEffects?.();
        platform.stopPop?.();
        if (this.data.side === 'heavy') {
          clearTimeout(feedbackTimer);
          this.setData({ feedback: '' });
        }
      },
      onUnload() {
        this.onHide();
        for (const timer of popTimers.values()) clearTimeout(timer);
        popTimers.clear();
        platform.destroy?.();
      },
    };
    try { store = core.createStore(platform); }
    catch (error) { page.data.error = error.message; }
    seed(page, page.data.side);
    return page;
  };
});
