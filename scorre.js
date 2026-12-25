// ---------- Trial: the painted winter that runs towards us (loaded by index.html only when it is chosen: see rollLoad) ----------
const RL_FAR = 36, RL_CELL = 1.8, RL_TX = 11, RL_TZ = 8, RL_PX = 256, RL_N = 6, RL_ROW = 304; // how far the scenery is born; a row of it every so many units; size of the snow pattern in the world and in fl_w_snow (which holds it RL_N times side by side and a bit more below: RL_ROW, so a strip never crosses its edge; four versions, smoother and smoother)
const RL = {}; ["sky", "cloud0", "cloud1", "cloud2", "drop0", "drop1", "drop2", "drift0", "drift1", "snow"].forEach(n => { const im = new Image(); im.onload = () => RL[n] = im; im.src = "img/fl_w_" + n + ".webp?v=4"; }); // the browser keeps old pictures: raise it when art.py changes them
const RL_W = { drop0: 340, drop1: 240, drop2: 130, drift0: 640, drift1: 560 }; // width of the full picture: 1/2, 1/4 and 1/8 stand beside it
function rlReady() { return Object.keys(RL).length === 10; }
/** The same number for the same row and thing: the scenery needs no list and starts again together with the course. */
const rlRnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const RL_SIDE = .7; // the course is this much narrower than today's: the camera follows less sideways (ground and obstacles together) and the butterfly still stays on the screen
/** A slow screen gets fewer clouds and snowflakes, one step at a time (0 = everything, 2 = least); the ground keeps all its snowdrops; it never goes back during the visit, so nothing flickers. */
let rlLite = 0, rlSlow = 0; function rlPace(fps) { rlSlow = fps > 3 && fps < 26 ? rlSlow + 1 : 0; if (rlSlow >= 3 && rlLite < 2) { rlLite++; rlSlow = 0; } }
/** Sky, hills, drifting clouds and the snow running under us. */
function rlGround(F, t, proj, cx, ch, hy) {
  // hills and firs stay far away, as big as in the painting: they only slide a little (turns, and a long slow curve) and come closer by a hair
  const im = RL.sky, near = 1 + .08 * Math.min(1, F.dist / F.L), sw = W * 1.4 * near, sh = H * .625 * near, slide = Math.sin(F.dist * .03) * W * .05, sx = (W - sw) / 2 - cx * W * .028 - slide;
  g.fillStyle = "#9BD2FF"; g.fillRect(-W * .2, -H * .4, W * 1.4, hy - sh + H * .4 + 4); // only what the picture leaves free
  g.drawImage(im, 0, 0, im.width, 346, sx, hy - sh + H * .004, sw, sh);
  [["cloud1", .10, .30, .3, 1], ["cloud0", .42, .17, .11, 1], ["cloud2", .66, .23, .13, 1], ["cloud1", .93, .27, .26, -1], ["cloud0", .22, .12, .09, -1]].slice(0, 5 - rlLite * 2).forEach(([n, x, y, h, dir], i) => { const c = RL[n], hh = H * h * .8, w = hh * c.width / c.height, sp = 1.5; // wider than the screen: they come in and go out unseen
    const px = (((x + t * (.0035 + h * .012)) % sp + sp) % sp - .25) * W - cx * W * .03 * (1 + h) - slide * .6; g.save(); g.translate(px, hy - H * (.4 - y) - hh * .2); g.scale(dir, 1); g.drawImage(c, -w / 2, -hh / 2, w, hh); g.restore(); });
  // the ground, one strip after the other: far ones thin, near ones thick
  const tex = RL.snow, bot = H * 1.18, x0 = -W * .12, wd = W * 1.24; g.fillStyle = "#F3F5FF"; g.fillRect(x0, hy, wd, ch * H * 1.1 / 7 + H * .03); // under the far strips only: the near ones are solid
  for (let y = hy + ch * H * 1.1 / 18; y < bot;) { const st = Math.max(2, Math.min(H * (.018 + rlLite * .004), (y - hy) * (.055 + rlLite * .008))), z = ch * H * 1.1 / (y + st / 2 - hy), z1 = ch * H * 1.1 / (y + st - hy), z0 = ch * H * 1.1 / (y - hy);
    const k = W * .4 / z, u = ((cx + (x0 - W / 2) / k) / RL_TX % 1 + 1) % 1, un = wd / k / RL_TX; // where the strip starts, in patterns, and how many it spans
    const v = ((-(F.dist + z0) / RL_TZ) % 1 + 1) % 1, vh = Math.min(46, Math.max(1, (z0 - z1) / RL_TZ * RL_PX));
    const jump = (z0 - z1) / RL_TZ * RL_PX, lv = jump < 5 ? 0 : jump < 11 ? 1 : jump < 24 ? 2 : 3; // texels skipped from a strip to the next: the smoother version hides them
    if (u + un < RL_N) { g.globalAlpha = Math.max(0, Math.min(1, (18 - z) / 11)); g.drawImage(tex, u * RL_PX, v * RL_PX + lv * RL_ROW, un * RL_PX, vh, x0, y, wd, st + .6); }
    y += st; }
  g.globalAlpha = 1; }
/** How visible at that distance: from nothing at the horizon, slowly, so nobody sees it being born (obstacles too). */
function rlFade(z) { const k = Math.max(0, Math.min(1, (RL_FAR - z) / 20)); return k * k * (3 - 2 * k); }
/** The painted things of one row: snowdrops and drifts, that is only what belongs to the ground. */
function rlRow(F, t, proj, i) { const z = i * RL_CELL - F.dist; if (z < -.7 || z > RL_FAR) return;
  const put = (n, x, h, zz, flip, sway) => { if (zz < .5 || zz > RL_FAR - 2.5) return; // each thing by its own distance, not by its row's: it fades in and out, never at once
    const im = RL[n], p = proj(x, 0, zz), hh = h * H * 1.1 * p.k, w = hh * RL_W[n] / im.height, lv = Math.max(0, Math.min(3, Math.floor(Math.log2(im.height / hh)))), lw = RL_W[n] >> lv; let lx = 0; for (let j = 0; j < lv; j++) lx += (RL_W[n] >> j) + 4; if (p.x + w < -W * .15 || p.x - w > W * 1.15) return;
    g.globalAlpha = Math.min(rlFade(zz), (zz - .5) / .5); g.save(); g.translate(p.x, p.y + hh * .05); if (sway) g.rotate(sway); if (flip) g.scale(-1, 1); g.drawImage(im, lx, 0, lw, im.height >> lv, -w / 2, -hh, w, hh); g.restore(); };
  const R = k => rlRnd(i, k);
  if (R(1) < .4) put(R(2) < .5 ? "drift0" : "drift1", (R(3) - .5) * 17, .3 + R(4) * .25, z + .3, R(5) < .5);
  for (let k = 0; k < 3; k++) { const q = 30 + k * 6, x = (R(q) - .5) * 13, mid = Math.abs(x) < 3.4; if (R(q + 1) < (mid ? .45 : .95))
    put(mid ? "drop2" : R(q + 2) < .45 ? "drop0" : R(q + 2) < .8 ? "drop1" : "drop2", x, mid ? .16 + R(q + 3) * .08 : .36 + R(q + 3) * .32, z + R(q + 4) * .6, R(q + 5) < .5, Math.sin(t * 1.6 + x * 2) * .03); }
}
/** Everything painted further away than z (and not drawn yet), far to near: called between one obstacle and the next. */
let rlAt = 0; function rlTo(F, t, proj, z) { g.save(); const stop = Math.ceil((F.dist + z) / RL_CELL); for (; rlAt >= stop; rlAt--) rlRow(F, t, proj, rlAt); g.restore(); }
/** Up high it was empty: some of the same obstacles move up there (branches, birds) and a few more join, so flying over everything no longer works. */
function rlAir(c, seed) { const r = rng(seed * 31 + 7), obs = [], rows = {};
  const air = (x, z) => r() < .6 ? { k: "branch", x, z, lift: .5 + r() * .45 } : { k: "mover", m: "bird", x, y: 1.05 + r() * .7, z, amp: .5 + r() * .9, f: .8 + r() * .8, ph: r() * 6 };
  for (const o of c.obs) { const p = o.z / c.L, low = FLK[o.k], row = Math.round(o.z / 3);
    if (low && p > .06 && r() < .12) obs.push(air(o.x, o.z)); else obs.push(o);
    if (low && p > .12 && p < .93 && !rows[row]) { rows[row] = 1; if (r() < .95) obs.push(air(FL_LANES[Math.floor(r() * 7)] * .95, o.z + .8)); } }
  for (const o of obs) { o.x *= RL_SIDE; if (o.amp) o.amp *= RL_SIDE; }
  return obs; }
