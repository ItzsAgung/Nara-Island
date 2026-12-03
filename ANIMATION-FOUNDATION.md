# Nara-Island — Animation Foundation v1.0.0

## Analysis Summary

### Existing animation inventory

| Layer | Location | Technique |
|---|---|---|
| Pill morph | island.css #island, #clip | CSS transition, var(--sp) |
| Open/close | island.css #exp, .page | CSS transitions, staggered |
| Page switch | island.css .page | translate+opacity, cubic-bezier(.16,1,.3,1) |
| Equalizer | island.css .eq i | CSS keyframes |
| Mascot breathe | island.css .mas | CSS keyframes |
| Play/pause morph | island.css .ctl .pp .ic | CSS transitions + rotate/scale |
| Prev/next skip | island.css @keyframes skipL/R | CSS keyframes |
| HUD bars | island.js hudStep | rAF loop, scaleX |
| Sun rotation | island.js SUN | rAF spring (W=9) |
| Menu lens | island.js CL + liquid.js LS | Two duplicate rAF springs |
| Cover card | island.css #cvc | CSS transitions |
| Card resize | island.js rzMove | Direct clamp, no spring |
| Notification | island.css @keyframes ntfDrop | CSS keyframes |

### Bottlenecks found

1. Three independent rAF spring loops (CL, LS, SUN) with different constants.
2. Mixed easings — no semantic naming.
3. Card resize reflows every pointermove.
4. Repeated `void offsetWidth` to restart animations.
5. Lens writes `width` (layout) per frame instead of transform.
6. Scattered prefers-reduced-motion blocks; JS ignores it.
7. Magic spring numbers undocumented.

## Foundation Design

### Easing presets (semantic names)

- `standard` — cubic-bezier(.4,0,.2,1)
- `enter` — cubic-bezier(.16,1,.3,1)
- `exit` — cubic-bezier(.4,0,1,1)
- `emphasized` — cubic-bezier(.32,1.2,.5,1) (= existing --sp)
- `smooth` — cubic-bezier(.25,.1,.25,1)
- `snap` — cubic-bezier(.2,0,0,1)
- `overshoot` — cubic-bezier(.34,1.56,.64,1)
- `linear`

### Spring presets (stiffness / damping / mass)

| Name | k | c | m | ζ | settle |
|---|---:|---:|---:|---:|---|
| snappy | 420 | 30 | 1 | 0.73 | ~150ms |
| smooth | 260 | 32 | 1 | 0.99 | ~250ms |
| bouncy | 340 | 22 | 1 | 0.60 | ~350ms |
| gentle | 180 | 26 | 1 | 0.97 | ~400ms |
| rigid | 900 | 60 | 1 | 1.00 | ~100ms |
| lens | 260 | 20 | 1 | 0.62 | (= liquid.js LS) |
| sun | 81 | 18 | 1 | 1.00 | (= island.js SUN) |
| glide | 170 | 26 | 1 | ~1.00 | V0.6: brightness HUD + slider bars (critically damped, ~0.4s) |

### Motion class

Group of properties, single global rAF scheduler, fixed sub-steps (1/240s).

`to(name, target, preset, {onUpdate, fmt})` — animate one property.  
`jump(name, target)` — instant.  
`get(name)` / `getFmt(name)` — read current.

### Reduced motion

`Anim.isReduced()` reads `prefers-reduced-motion` centrally.  
All Motion instances snap to target automatically when true.

## Migration plan (next phase — NOT done yet)

1. Add `<script src="anim.js"></script>` after icons.js in island.html.
2. Call `Anim.installCssVars()` once at boot. Sets `--sp` to the same value as today → zero visual change until call sites migrate.
3. Replace `CL` (island.js) and `LS` (liquid.js) with one shared Motion using preset `lens`.
4. Replace `SUN` with `to('angle', deg, 'sun')`.
5. Collapse `hudStep` + `paintHud` into `to('vol', v, 'rigid')` and `to('br', v, 'sun')`.
6. Card resize: `motion.to('w', target, 'smooth')` instead of per-pointermove reflow.
7. Replace `void offsetWidth` with `el.getAnimations().forEach(a=>a.cancel())`.
8. Scattered `@media (prefers-reduced-motion)` → `Anim.isReduced()` checks.
9. `will-change` added on Motion start, removed on settle.

## Files

- `anim.js` — the foundation (this release)
- `ANIMATION-FOUNDATION.md` — this document

## Version history

- 1.0.0 — initial foundation. No existing files modified. No dependencies.
