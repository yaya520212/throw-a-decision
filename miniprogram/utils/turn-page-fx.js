(function (root, factory) {
  if (typeof module === 'object') module.exports = factory();
  else root.TurnPageFx = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const TAU = 2 * Math.PI;
  const DROPS = Array.from({ length: 11 }, (_, i) => {
    const angle = TAU * i / 11;
    const speed = 75 + i % 4 * 23;
    return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * 0.72 - 32 };
  });

  const LAYER_WIDTH = 240;
  const LAYER_HEIGHT = 156;
  const STRIP_HEIGHT = 6;

  function create(options = {}) {
    const now = options.now || Date.now;
    const raf = options.requestFrame || (fn => setTimeout(fn, 16));
    const caf = options.cancelFrame || clearTimeout;
    const reduced = Boolean(options.reduced);
    const effects = [];
    let frame = null;
    let canvas, ctx, width, height, ratio, water, layer, layerCtx;
    let tryLayer = true;

    function cover() {
      const imageWidth = water.naturalWidth || water.width;
      const imageHeight = water.naturalHeight || water.height;
      const scale = Math.max(width / imageWidth, height / imageHeight);
      return {
        imageWidth, imageHeight, scale,
        x: (imageWidth - width / scale) / 2,
        y: (imageHeight - height / scale) / 2,
      };
    }

    function makeLayer() {
      if (!tryLayer || layerCtx) return;
      tryLayer = false;
      try {
        layer = options.createLayer?.(LAYER_WIDTH, LAYER_HEIGHT);
        layerCtx = layer?.getContext('2d');
      } catch (_) { layer = layerCtx = null; }
    }

    function drawFlow(effect, progress) {
      const { x, y, nx, ny } = effect;
      const fade = Math.min(1, progress * 12) * Math.pow(1-progress, 1.35);
      const travel = progress * (reduced ? 19 : 102);
      const cx = x + nx * travel;
      const cy = y + ny * travel;
      const drawWidth = (reduced ? 117 : 142) + progress * 108;
      const drawHeight = drawWidth * .64;
      const left = cx - drawWidth / 2;
      const top = cy - drawHeight / 2;
      if (water) makeLayer();
      if (layerCtx && water) try {
        const crop = cover();
        const stripHeight = drawHeight * STRIP_HEIGHT / LAYER_HEIGHT;
        const sampleWidth = drawWidth / crop.scale;
        const sampleHeight = stripHeight / crop.scale;
        layerCtx.clearRect(0, 0, LAYER_WIDTH, LAYER_HEIGHT);
        for (let row = 0; row < LAYER_HEIGHT; row += STRIP_HEIGHT) {
          const v = row / LAYER_HEIGHT;
          const crest = Math.sin(v * 7 - progress * 3.6);
          const strength = Math.sin(Math.PI * v) * Math.sin(Math.PI * progress) * (reduced ? 7 : 39);
          const sx = crop.x + (left - nx * strength + crest * strength * .68) / crop.scale;
          const sy = crop.y + (top + v * drawHeight - ny * strength + crest * strength * .24) / crop.scale;
          layerCtx.drawImage(water,
            Math.max(0, Math.min(crop.imageWidth - sampleWidth, sx)),
            Math.max(0, Math.min(crop.imageHeight - sampleHeight, sy)),
            sampleWidth, sampleHeight, 0, row, LAYER_WIDTH, STRIP_HEIGHT);
        }
        // Feather the refracted patch to the surface so its edges disappear.
        layerCtx.save();
        layerCtx.translate(LAYER_WIDTH / 2, LAYER_HEIGHT / 2);
        layerCtx.scale(LAYER_WIDTH / 2, LAYER_HEIGHT / 2);
        const mask = layerCtx.createRadialGradient(0, 0, 0, 0, 0, 1);
        mask.addColorStop(0, '#fff');
        mask.addColorStop(.44, '#fff');
        mask.addColorStop(.76, '#ffffffa0');
        mask.addColorStop(1, '#ffffff00');
        layerCtx.globalCompositeOperation = 'destination-in';
        layerCtx.fillStyle = mask;
        layerCtx.fillRect(-1, -1, 2, 2);
        layerCtx.restore();

        ctx.save();
        try {
          ctx.globalAlpha = fade;
          ctx.drawImage(layer, left, top, drawWidth, drawHeight);
        } finally { ctx.restore(); }
      } catch (_) {
        // Some canvas hosts expose an offscreen layer but cannot composite it.
        layer = layerCtx = null;
      }
      // A faint broad glint traces the current, including before the texture decodes.
      ctx.save();
      ctx.translate(cx,cy);
      ctx.rotate(Math.atan2(ny,nx));
      ctx.scale(drawWidth * .45, drawHeight * .19);
      const sheen = ctx.createRadialGradient(0,0,0,0,0,1);
      sheen?.addColorStop(0,'rgba(242,255,250,' + (fade * .30) + ')');
      sheen?.addColorStop(.33,'rgba(223,255,249,' + (fade * .13) + ')');
      sheen?.addColorStop(1,'rgba(230,255,251,0)');
      if (sheen) {
        ctx.fillStyle = sheen;
        ctx.fillRect(-1,-1,2,2);
      }
      ctx.restore();
    }

    function drawPop(effect, progress) {
      const { x,y, radius } = effect;
      const distance = radius * (.72 + progress * .83);
      const opacity = Math.pow(1-progress, 1.65);
      const age = progress * effect.life;
      const colors = ['#fff9f7', '#ffd9f0', '#fff0cb', '#c2fff3', '#b8defe', '#ddd9ff'];
      const film = ctx.createLinearGradient(x-distance,y-distance,x+distance,y+distance);
      for (let i = 0; film && i < colors.length; i++) film.addColorStop(i/(colors.length-1),colors[i]);
      ctx.save();
      ctx.globalAlpha = opacity * .74;
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = film || '#e2f9fc';
      ctx.beginPath();
      ctx.ellipse(x, y, distance, distance * .76, -.24, 3.20, 5.67);
      ctx.stroke();
      ctx.globalAlpha = opacity * .48;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(x, y, distance * .88, distance * .66, -.24, .33, 2.05);
      ctx.stroke();
      if (!reduced) {
        const seconds = age / 1000;
        ctx.globalAlpha = opacity * .66;
        for (let i = 0; i < DROPS.length; i++) {
          const { vx,vy } = DROPS[i];
          ctx.fillStyle = colors[i % colors.length];
          ctx.beginPath();
          ctx.arc(x+vx*seconds,y+vy*seconds+141*seconds*seconds,1.1+(i%3)*.38,0,TAU);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function paint() {
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const time = now();
      for (const effect of effects) {
        const progress = Math.min(1,Math.max(0,(time-effect.born)/effect.life));
        if (progress >= 1) continue;
        if (effect.wave) drawFlow(effect,progress);
        else drawPop(effect,progress);
      }
    }

    function tick() {
      frame = null;
      const time = now();
      for (let i = effects.length - 1; i >= 0; i--) {
        if (time - effects[i].born >= effects[i].life) effects.splice(i,1);
      }
      paint();
      if (effects.length) frame = raf(tick);
    }

    function attach(node,w,h,dpr = 1) {
      w = Math.max(1,w);
      h = Math.max(1,h);
      dpr = Math.min(2,dpr,Math.sqrt(1_000_000/(w*h)));
      if (canvas === node && width === w && height === h && ratio === dpr) return;
      canvas = node;
      ctx = node.getContext('2d');
      width = w;
      height = h;
      ratio = dpr;
      canvas.width = Math.round(width*ratio);
      canvas.height = Math.round(height*ratio);
      paint();
    }

    function push(effect) {
      if (!ctx) return;
      if (effects.length === 4) effects.shift();
      effects.push({ ...effect, born: now() });
      if (frame === null) frame = raf(tick);
    }

    function burst(x,y,radius = 30) {
      push({ x,y,radius, life: reduced ? 210 : 470 });
    }

    function ripple(x,y,dx = 0,dy = 0) {
      const length = Math.hypot(dx,dy);
      // A tap sends a small current along the diagonal grain of the water.
      const nx = length ? dx/length : .82;
      const ny = length ? dy/length : .57;
      if (effects.filter(effect => effect.wave).length >= 2) {
        effects.splice(effects.findIndex(effect => effect.wave),1);
      }
      push({ x,y,nx,ny,wave:true,life: reduced ? 280 : 740 });
    }

    function clear() {
      if (frame !== null) caf(frame);
      frame = null;
      effects.length = 0;
      paint();
    }

    function destroy() {
      clear();
      canvas = ctx = water = layer = layerCtx = null;
      tryLayer = true;
    }

    function setWaterTexture(image) {
      if ((image.naturalWidth || image.width) && (image.naturalHeight || image.height)) water = image;
    }

    return { attach, setWaterTexture, burst, ripple, clear, destroy };
  }

  function createPond({ random = Math.random, reduced = false } = {}) {
    let limit = 9;
    let width = 290;
    let height = 360;
    let available = [];
    let bodies = [];
    let held = '';
    let lastExit = '';
    const spent = new Set();
    let fish = null;

    const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
    function shuffle(list) {
      const result = [...list];
      for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    }

    function makeBody(item, index) {
      const narrow = width < 330;
      const count = Array.from(item.text || '').length;
      const faceWidth = Array.from((item.face || '').normalize('NFC').replace(/\p{Mark}/gu, '')).length;
      const diameter = item.kind === 'face' ? Math.min(114, Math.max(57, 22 + faceWidth * 7)) + random() * 5
        : count > 8 ? (narrow ? 83 : 92)
        : count > 4 ? (narrow ? 74 : 84)
        : (narrow ? 61 : 69) + random() * 12;
      const r = Math.round(diameter / 2);
      return {
        id: item.id, r,
        x: width * ([.19, .51, .81][index % 3]) + (random() - .5) * 12,
        y: height * ([.19, .50, .80][Math.floor(index / 3)]) + (random() - .5) * 14,
        vx: (random() - .5) * 25, vy: (random() - .5) * 18,
        phase: random() * TAU, press: 0, axis: 0, mode: 'still', driftOut: 0,
      };
    }

    function reset(items, w, h, preferred, opening = false) {
      width = w;
      height = h;
      spent.clear();
      held = '';
      lastExit = '';
      limit = opening ? 9 + Math.floor(random() * 3) : 9;
      available = shuffle(items);
      if (opening) fish = !reduced
        ? { x: -48, y: height * .54, angle: 0, recoilX: 0, recoilY: 0, speed: 92, targetX: width * .72, targetY: height * .48, turnIn: 2.4 }
        : null;
      const anchor = items.find(item => item.id === preferred) || items.find(item => item.id === 'h1' || item.id === 'l1');
      const words = available.filter(item => item.kind === 'word' && item !== anchor);
      const faces = available.filter(item => item.kind === 'face' && item !== anchor);
      const selected = anchor ? [anchor] : [];
      for (let i = 0; selected.length < limit && (words.length || faces.length); i++) {
        const group = (i % 2 === 1 && faces.length) || !words.length ? faces : words;
        selected.push(group.shift());
      }
      const incoming = opening && !reduced && selected.length >= 9 ? 2 : 0;
      const settled = selected.length - incoming;
      bodies = selected.slice(0, settled).map(makeBody);
      for (let i = 0; i < incoming; i++) {
        const body = makeBody(selected[settled + i], 0);
        const fromLeft = i === 0;
        const nearShore = bodies[fromLeft ? 0 : 5];
        body.x = fromLeft ? -body.r : width + body.r;
        body.y = nearShore.y;
        body.vx = fromLeft ? 120 : -95;
        body.vy = 0;
        body.mode = 'enter';
        bodies.push(body);
      }
      if (reduced && opening) {
        for (const [index, body] of bodies.entries()) {
          body.x = width * ((index % 3 + .5) / 3);
          body.y = height * ((Math.floor(index / 3) + .5) / Math.ceil(bodies.length / 3));
        }
      }
    }

    function resize(w, h) {
      for (const body of bodies) {
        body.x *= w / width;
        body.y *= h / height;
      }
      if (fish) {
        fish.x *= w / width;
        fish.y *= h / height;
        fish.targetX *= w / width;
        fish.targetY *= h / height;
      }
      width = w;
      height = h;
    }

    function enter(previousKind) {
      const live = new Set(bodies.map(body => body.id));
      const canEnter = item => !spent.has(item.id) && !live.has(item.id) && item.id !== lastExit;
      let index = available.findIndex(item => item.kind === previousKind && canEnter(item));
      if (index < 0) index = available.findIndex(canEnter);
      if (index < 0 || bodies.length >= limit) return;
      const [item] = available.splice(index, 1);
      available.push(item);
      const body = makeBody(item, 0);
      const fromLeft = random() < .5;
      body.mode = reduced ? 'still' : 'enter';
      body.x = fromLeft ? -body.r : width + body.r;
      body.y = body.r + (height - 2 * body.r) * (.18 + random() * .65);
      body.vx = (fromLeft ? 1 : -1) * 48;
      body.vy *= .4;
      if (reduced) {
        body.x = fromLeft ? body.r + 8 : width - body.r - 8;
        body.vx = body.vy = 0;
      }
      bodies.push(body);
      collide();
    }

    function drop(id, permanent = false) {
      bodies = bodies.filter(body => body.id !== id);
      if (permanent) spent.add(id);
      lastExit = id;
      enter(available.find(item => item.id === id)?.kind);
    }

    function collide() {
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        if (a.mode === 'pop') continue;
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          if (b.mode === 'pop') continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distance = Math.hypot(dx, dy);
          const overlap = (a.r + b.r) * .985 - distance;
          if (overlap <= 0) continue;
          const nx = distance < .01 ? 1 : dx / distance;
          const ny = distance < .01 ? 0 : dy / distance;
          const pressure = clamp(overlap / 70, .035, .13);
          const normalSpeed = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          const force = clamp(normalSpeed * .62 + overlap * 1.2, 2, 70);
          const aFree = held !== a.id;
          const bFree = held !== b.id;
          const shift = (overlap + .1) / (aFree && bFree ? 2 : 1);
          const momentum = Math.max(a.driftOut, b.driftOut, aFree && bFree ? 0 : 1.35);
          if (a.mode !== 'enter') a.driftOut = momentum;
          if (b.mode !== 'enter') b.driftOut = momentum;
          const axis = Math.atan2(ny, nx);
          a.press = Math.max(a.press, pressure);
          b.press = Math.max(b.press, pressure);
          a.axis = b.axis = axis;
          if (aFree) {
            a.x -= nx * shift; a.y -= ny * shift;
            a.vx -= nx * force; a.vy -= ny * force;
          }
          if (bFree) {
            b.x += nx * shift; b.y += ny * shift;
            b.vx += nx * force; b.vy += ny * force;
          }
        }
      }
    }

    function move(id, x, y) {
      const body = bodies.find(item => item.id === id);
      if (!body) return;
      body.mode = 'still';
      const dx = clamp(x, -body.r - 12, width + body.r + 12) - body.x;
      const dy = clamp(y, -body.r - 12, height + body.r + 12) - body.y;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (body.r * .32)));
      for (let i = 0; i < steps; i++) {
        body.x += dx / steps;
        body.y += dy / steps;
        for (let pass = 0; pass < 4; pass++) collide();
      }
    }

    function release(id, vx = 0, vy = 0) {
      held = '';
      const body = bodies.find(item => item.id === id);
      if (!body) return;
      const outsideX = body.x < 0 ? -1 : body.x > width ? 1 : 0;
      const outsideY = body.y < 0 ? -1 : body.y > height ? 1 : 0;
      const speed = Math.hypot(vx, vy);
      if (speed > 10 || outsideX || outsideY) body.driftOut = 1.8;
      body.vx = outsideX ? outsideX * 150 : clamp(vx, -115, 115);
      body.vy = outsideY ? outsideY * 150 : clamp(vy, -115, 115);
      if (isOutside(body)) drop(id);
    }

    function isOutside(body) {
      return body.x + body.r < 0 || body.x - body.r > width ||
        body.y + body.r < 0 || body.y - body.r > height;
    }

    function disturb(x, y) {
      for (const body of bodies) {
        if (body.mode !== 'still' || body.id === held) continue;
        const dx = body.x - x;
        const dy = body.y - y;
        const distance = Math.hypot(dx,dy);
        if (distance >= 144 || distance < .01) continue;
        const force = 176 * (1 - distance / 144) * (reduced ? .66 : 1);
        body.vx = clamp(body.vx + dx * force / distance, -185, 185);
        body.vy = clamp(body.vy + dy * force / distance, -185, 185);
        body.driftOut = 1.9;
      }
    }

    function chooseFishTarget() {
      fish.targetX = 55 + random() * (width - 110);
      fish.targetY = 55 + random() * (height - 110);
      fish.speed = 68 + random() * 50;
      fish.turnIn = 1.5 + random() * 1.8;
    }

    function swim(dt) {
      fish.turnIn -= dt;
      if (fish.turnIn <= 0 || Math.hypot(fish.targetX-fish.x, fish.targetY-fish.y) < 22) chooseFishTarget();
      const desired = Math.atan2(fish.targetY-fish.y, fish.targetX-fish.x);
      const difference = Math.atan2(Math.sin(desired-fish.angle), Math.cos(desired-fish.angle));
      fish.angle += clamp(difference, -3.6 * dt, 3.6 * dt);
      fish.recoilX *= Math.exp(-7 * dt);
      fish.recoilY *= Math.exp(-7 * dt);
      const dx = (Math.cos(fish.angle) * fish.speed + fish.recoilX) * dt;
      const dy = (Math.sin(fish.angle) * fish.speed + fish.recoilY) * dt;
      const previousX = fish.x;
      const previousY = fish.y;
      fish.x = clamp(fish.x + dx, Math.min(previousX, 46), width - 46);
      fish.y = clamp(fish.y + dy, 40, height - 40);
      fish.vx = (fish.x - previousX) / dt;
      fish.vy = (fish.y - previousY) / dt;
      if (Math.hypot(fish.vx, fish.vy) < 12) chooseFishTarget();
    }

    function collideFish() {
      const fx = Math.cos(fish.angle);
      const fy = Math.sin(fish.angle);
      for (const body of bodies) {
        if (body.mode === 'pop') continue;
        // A capsule follows the fish's body from tail to snout.
        const along = clamp((body.x-fish.x)*fx + (body.y-fish.y)*fy, -23, 24);
        const dx = body.x - (fish.x + along * fx);
        const dy = body.y - (fish.y + along * fy);
        const distance = Math.hypot(dx, dy);
        const overlap = body.r + 10 - distance;
        if (overlap <= 0) continue;
        const nx = distance > .01 ? dx / distance : -fy;
        const ny = distance > .01 ? dy / distance : fx;
        if (body.id === held) {
          fish.x -= nx * overlap;
          fish.y -= ny * overlap;
          chooseFishTarget();
          continue;
        }
        body.x += nx * (overlap + .1);
        body.y += ny * (overlap + .1);
        const closingSpeed = (fish.vx-body.vx)*nx + (fish.vy-body.vy)*ny;
        if (closingSpeed > 0) {
          const incomingSpeed = -(body.vx*nx + body.vy*ny);
          if (incomingSpeed > 85) {
            const recoil = Math.min(60, incomingSpeed * .25);
            fish.recoilX -= nx * recoil;
            fish.recoilY -= ny * recoil;
          }
          const impulse = Math.min(220, closingSpeed * 1.35);
          body.vx += nx * impulse;
          body.vy += ny * impulse;
          body.press = Math.max(body.press, clamp(impulse / 1250, .035, .15));
          body.axis = Math.atan2(ny, nx);
          body.driftOut = Math.max(body.driftOut, 1.05);
          if (body.mode === 'enter' && !isOutside(body)) body.mode = 'still';
        }
      }
    }

    function advance(dt) {
      for (const body of [...bodies]) {
        body.press *= Math.pow(.001, dt);
        if (body.mode === 'pop' || body.id === held) continue;
        if (body.mode === 'still') {
          body.phase += dt * .72;
          body.driftOut = Math.max(0, body.driftOut - dt);
          const outside = body.x < 0 || body.x > width || body.y < 0 || body.y > height;
          if (outside) body.driftOut = Math.max(body.driftOut, .2);
          const friction = Math.pow(body.driftOut ? .55 : .2, dt);
          const drift = reduced ? 0 : dt * (body.driftOut ? 2 : 14);
          body.vx = body.vx * friction + Math.sin(body.phase) * drift;
          body.vy = body.vy * friction + Math.cos(body.phase) * drift * .8;
        }
        body.x += body.vx * dt;
        body.y += body.vy * dt;
        if (body.mode === 'still' && isOutside(body)) {
          drop(body.id);
          continue;
        }
        if (body.mode === 'enter') {
          if (body.x >= body.r + 8 && body.x <= width - body.r - 8) body.mode = 'still';
          // Contact can push an arriving bubble back. Keep it approaching the shoreline.
          else if (body.x < width / 2) body.vx = Math.max(32,body.vx);
          else body.vx = Math.min(-32,body.vx);
        } else if (!body.driftOut) {
          const x = clamp(body.x, body.r + 4, width - body.r - 4);
          const y = clamp(body.y, body.r + 4, height - body.r - 4);
          if (x !== body.x) body.vx *= -.45;
          if (y !== body.y) body.vy *= -.45;
          body.x = x;
          body.y = y;
        }
      }
      if (fish) swim(dt);
      for (let pass = 0; pass < 4; pass++) {
        if (fish) collideFish();
        collide();
      }
    }

    function step(dt) {
      if (dt <= 0) return;
      if (!fish) { advance(dt); return; }
      const slices = Math.max(1, Math.ceil(dt / .012));
      for (let i = 0; i < slices; i++) advance(dt / slices);
    }

    return {
      reset, resize, move, release, step, drop, disturb,
      hold(id) { held = id; },
      freeze(id) {
        const body = bodies.find(item => item.id === id);
        if (body) body.mode = 'pop';
      },
      bodies: () => bodies,
      fish: () => fish,
    };
  }

  return { create, createPond };
});
