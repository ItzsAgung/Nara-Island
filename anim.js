/* anim.js — Nara-Island motion foundation (v1.2.0)
 * Single source of truth for springs, easings, and rAF-driven animation.
 * Additive only: nothing here mutates the DOM until a caller uses Motion/Anim.
 * Include AFTER icons.js, BEFORE island.js when ready to roll out.
 * No dependencies. Works in Electron renderer (window) and Node (module.exports).
 */
const Anim = (() => {
  'use strict';

  /* ------------------------------------------------------------------
   * 0. Environment
   * ------------------------------------------------------------------ */
  const hasWin = typeof window !== 'undefined';
  const raf = hasWin
    ? window.requestAnimationFrame.bind(window)
    : (cb => setTimeout(() => cb(performance.now()), 16));
  const now = () => performance.now();

  // Reduced motion is centralized. Every Motion instance checks this each frame;
  // if it flips to true, we snap to target instead of animating.
  let reduced = false;
  if (hasWin && window.matchMedia) {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduced = mq.matches;
    const onMq = e => { reduced = e.matches; };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
    else if (mq.addListener) mq.addListener(onMq);
  }
  const isReduced = () => reduced;

  /* ------------------------------------------------------------------
   * 1. Easing presets (cubic-bezier strings + numeric samplers)
   * ------------------------------------------------------------------ */
  const EASE = {
    standard: 'cubic-bezier(.4,0,.2,1)',
    enter: 'cubic-bezier(.16,1,.3,1)',
    exit: 'cubic-bezier(.4,0,1,1)',
    emphasized: 'cubic-bezier(.32,1.2,.5,1)', // = existing --sp
    smooth: 'cubic-bezier(.25,.1,.25,1)',
    snap: 'cubic-bezier(.2,0,0,1)',
    overshoot: 'cubic-bezier(.34,1.56,.64,1)',
    linear: 'linear'
  };

  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    const cy = 3 * y1;
    const by = 3 * (y2 - y1) - cy;
    const ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t;
    const sy = t => ((ay * t + by) * t + cy) * t;
    const dx = t => (3 * ax * t + 2 * bx) * t + cx;

    return x => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const e = sx(t) - x;
        if (Math.abs(e) < 1e-6) return sy(t);
        const d = dx(t);
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      let lo = 0;
      let hi = 1;
      t = x;
      for (let i = 0; i < 24; i++) {
        const v = sx(t);
        if (Math.abs(v - x) < 1e-6) return sy(t);
        if (v < x) lo = t;
        else hi = t;
        t = (lo + hi) / 2;
      }
      return sy(t);
    };
  }

  const EASE_FN = {
    standard: cubicBezier(.4, 0, .2, 1),
    enter: cubicBezier(.16, 1, .3, 1),
    exit: cubicBezier(.4, 0, 1, 1),
    emphasized: cubicBezier(.32, 1.2, .5, 1),
    smooth: cubicBezier(.25, .1, .25, 1),
    snap: cubicBezier(.2, 0, 0, 1),
    overshoot: cubicBezier(.34, 1.56, .64, 1),
    linear: t => t
  };

  /* ------------------------------------------------------------------
   * 2. Spring presets (stiffness, damping, mass)
   *    ζ = damping / (2 * sqrt(stiffness * mass))
   * ------------------------------------------------------------------ */
  const SPRING = {
    snappy: { stiffness: 420, damping: 30, mass: 1 }, // ζ≈0.73
    smooth: { stiffness: 260, damping: 32, mass: 1 }, // ζ≈0.99
    bouncy: { stiffness: 340, damping: 22, mass: 1 }, // ζ≈0.60
    gentle: { stiffness: 180, damping: 26, mass: 1 }, // ζ≈0.97
    rigid: { stiffness: 900, damping: 60, mass: 1 }, // ζ≈1.0
    lens: { stiffness: 260, damping: 20, mass: 1 }, // = liquid.js LS
    sun: { stiffness: 81, damping: 18, mass: 1 }, // = island.js SUN
    glide: { stiffness: 170, damping: 26, mass: 1 } // v1.2 (V0.6): ζ≈1.0, ±0,4 dtk; bar kecerahan meluncur mulus antar sampel, nggak melompat
  };

  const SPRING_META = {};
  for (const k in SPRING) {
    const s = SPRING[k];
    const omega = Math.sqrt(s.stiffness / s.mass);
    const zeta = s.damping / (2 * Math.sqrt(s.stiffness * s.mass));
    const settle = zeta >= 1
      ? 5 / (omega * Math.min(zeta, 2))
      : 4 / (zeta * omega);
    SPRING_META[k] = { ...s, omega, zeta, settle };
  }

  /* ------------------------------------------------------------------
   * 3. Spring integrator (semi-implicit Euler, fixed sub-steps)
   * ------------------------------------------------------------------ */
  // v1.1: tanpa alokasi. Dulu tiap frame membuat 2 objek per properti ({x,v} dan hasilnya); sekarang hasil ditulis langsung ke
  // `st` (objek yang sama dipakai ulang) supaya GC kecil (--max-semi-space-size=2) nggak ikut mengganggu animasi.
  const MAX_STEP = 1 / 240;
  function springStep(st, target, cfg, dt) {
    const n = Math.max(1, Math.ceil(dt / MAX_STEP));
    const h = dt / n;
    let x = st.x, v = st.v;
    const k = cfg.stiffness, c = cfg.damping, m = cfg.mass;
    for (let i = 0; i < n; i++) {
      const a = (-k * (x - target) - c * v) / m;
      v += a * h;
      x += v * h;
    }
    const settled = Math.abs(x - target) < 0.001 && Math.abs(v) < 0.001;
    if (settled) {
      x = target;
      v = 0;
    }
    st.x = x;
    st.v = v;
    st.settled = settled;
    return st;
  }
  const _st = { x: 0, v: 0, settled: false };   // dipakai bersama (loop satu thread, nggak ada reentrancy)

  /* ------------------------------------------------------------------
   * 4. Motion — grouped properties, one global rAF scheduler
   * ------------------------------------------------------------------ */
  const live = new Set();
  let rafId = 0;
  let lastT = 0;

  function tick(t) {
    rafId = 0;
    const dt = lastT ? Math.min((t - lastT) / 1000, 0.1) : 0.016;
    lastT = t;
    let any = false;
    for (const m of live) {
      if (m._step(dt)) any = true;
      else live.delete(m);
    }
    if (any || live.size) rafId = raf(tick);
    else lastT = 0;
  }

  function schedule() {
    if (!rafId && live.size) {
      lastT = 0;
      rafId = raf(tick);
    }
  }

  let uid = 0;
  class Motion {
    constructor(opts = {}) {
      this.id = ++uid;
      this.props = {};
      this.onFrame = opts.onFrame || null;
      this.onSettle = opts.onSettle || null;
      this._alive = false;
      this._settledFired = false;
    }

    to(name, target, preset = 'smooth', opts = {}) {
      let p = this.props[name];
      const cfg = typeof preset === 'string' ? (SPRING[preset] || SPRING.smooth) : preset;
      if (!p) {
        p = this.props[name] = {
          cur: opts.from !== undefined ? opts.from : target,
          tgt: target,
          vel: 0,
          cfg,
          fmt: opts.fmt || null,
          onUpdate: opts.onUpdate || null,
          last: undefined
        };
        if (p.onUpdate) {
          const v = p.fmt ? p.fmt(p.cur) : p.cur;
          p.onUpdate(v, p.cur);
          p.last = v;
        }
      } else {
        p.tgt = target;
        p.cfg = cfg;
        if (opts.fmt !== undefined) p.fmt = opts.fmt;
        if (opts.onUpdate !== undefined) p.onUpdate = opts.onUpdate;
        if (p.cur === target && p.vel === 0) return this;
      }
      this._alive = true;
      this._settledFired = false;
      live.add(this);
      schedule();
      return this;
    }

    jump(name, target) {
      const p = this.props[name];
      if (!p) return this.to(name, target, 'rigid');
      p.cur = target;
      p.tgt = target;
      p.vel = 0;
      if (p.onUpdate) {
        const v = p.fmt ? p.fmt(p.cur) : p.cur;
        if (v !== p.last) {
          p.onUpdate(v, p.cur);
          p.last = v;
        }
      }
      return this;
    }

    stop() {
      live.delete(this);
      this._alive = false;
      return this;
    }

    get(name) {
      const p = this.props[name];
      return p ? p.cur : undefined;
    }

    getFmt(name) {
      const p = this.props[name];
      return p ? (p.fmt ? p.fmt(p.cur) : p.cur) : undefined;
    }

    _step(dt) {
      if (!this._alive) return false;
      if (reduced) {
        for (const k in this.props) {
          const p = this.props[k];
          p.cur = p.tgt;
          p.vel = 0;
          if (p.onUpdate) {
            const v = p.fmt ? p.fmt(p.cur) : p.cur;
            if (v !== p.last) {
              p.onUpdate(v, p.cur);
              p.last = v;
            }
          }
        }
        // FIX v1.1: dulu onFrame dilewati di mode reduced-motion, jadi lensa dock (CSS) dan putaran matahari HUD
        // nggak pernah dilukis (karena mereka menulis style di onFrame). Sekarang dipanggil sekali per perubahan.
        if (this.onFrame) try { this.onFrame(dt); } catch {}
        if (!this._settledFired) {
          this._settledFired = true;
          if (this.onSettle) try { this.onSettle(); } catch {}
        }
        return false;
      }

      let allSettled = true;
      for (const k in this.props) {
        const p = this.props[k];
        if (p.cur === p.tgt && p.vel === 0) continue;
        _st.x = p.cur; _st.v = p.vel;
        const r = springStep(_st, p.tgt, p.cfg, dt);
        p.cur = r.x;
        p.vel = r.v;
        if (!r.settled) allSettled = false;
        if (p.onUpdate) {
          const v = p.fmt ? p.fmt(p.cur) : p.cur;
          if (v !== p.last) {
            p.onUpdate(v, p.cur);
            p.last = v;
          }
        }
      }
      if (this.onFrame) try { this.onFrame(dt); } catch {}
      if (allSettled) {
        if (!this._settledFired) {
          this._settledFired = true;
          if (this.onSettle) try { this.onSettle(); } catch {}
        }
        return false;
      }
      return true;
    }
  }

  /* ------------------------------------------------------------------
   * 5. Helpers
   * ------------------------------------------------------------------ */
  function transform(o) {
    const parts = [];
    if (o.tx || o.ty) {
      parts.push(`translate3d(${(o.tx || 0).toFixed(2)}px,${(o.ty || 0).toFixed(2)}px,0)`);
    }
    if (o.scale !== undefined) parts.push(`scale(${o.scale.toFixed(4)})`);
    if (o.scaleX !== undefined || o.scaleY !== undefined) {
      parts.push(`scale(${(o.scaleX !== undefined ? o.scaleX : 1).toFixed(4)},${(o.scaleY !== undefined ? o.scaleY : 1).toFixed(4)})`);
    }
    if (o.rotate) parts.push(`rotate(${o.rotate.toFixed(2)}deg)`);
    return parts.length ? parts.join(' ') : 'none';
  }

  function animate(el, keyframes, opts = {}) {
    if (!el || !el.animate) return null;
    if (reduced) {
      const last = Array.isArray(keyframes) ? keyframes[keyframes.length - 1] : keyframes;
      try { Object.assign(el.style, last); } catch {}
      return null;
    }
    const e = opts.ease ? (EASE[opts.ease] || opts.ease) : EASE.standard;
    const a = el.animate(keyframes, {
      duration: opts.duration || 300,
      easing: e,
      fill: opts.fill || 'both',
      delay: opts.delay || 0,
      iterations: opts.iterations || 1
    });
    if (opts.onFinish) a.finished.then(opts.onFinish).catch(() => {});
    return a;
  }

  function installCssVars(root) {
    if (!hasWin) return;
    const r = root || document.documentElement;
    for (const k in EASE) r.style.setProperty('--ease-' + k, EASE[k]);
    for (const k in SPRING_META) {
      const m = SPRING_META[k];
      r.style.setProperty('--spring-' + k, Math.round(m.settle * 1000) + 'ms');
    }
    r.style.setProperty('--sp', EASE.emphasized);
  }

  return {
    EASE, EASE_FN, SPRING, SPRING_META,
    motion: opts => new Motion(opts),
    Motion,
    springStep, cubicBezier, transform, animate, installCssVars,
    isReduced,
    liveCount: () => live.size,
    version: '1.2.0'
  };
})();

if (typeof module !== 'undefined') module.exports = Anim;
