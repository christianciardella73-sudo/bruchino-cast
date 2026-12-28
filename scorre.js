// ---------- The landscape that runs towards us (loaded by index.html: on the phone, and on the TVs that keep up with it, see rollProbe) ----------
// Sky and hills stay far away, as in the painting; the ground runs under us in strips; what grows on it is decided row by row from the distance flown, so there is no list to keep.
const RL_FAR = 36, RL_CELL = 1.8; // how far the scenery is born; a row of it every so many units
/** Each season: the prefix of its pictures (img/fl_<pre>_<name>.webp, made by art.py, art_seasons.py and, the illustrated plants, plants.py), the width of each full picture (1/2, 1/4 and 1/8 stand beside it), the painting's rows above the horizon,
 *  the ground (units and pixels of a tile, how far it is seen, the colour beyond) and its clouds [picture, x, height, size, direction]. */
/** The world being flown: the season, or the garden of the night. */
const rlW = F => F.night ? "night" : F.season;
const RLS = {
  winter: { pre: "w", ver: 6, pics: { sky: 0, cloud0: 0, cloud1: 0, cloud2: 0, ground: 0, bells: 320, drift0: 640, drift1: 560, berries: 280, reed: 260, pond: 420 }, hor: 346, tx: 11, tz: 8, pw: 256, ph: 256, n: 6, half: false, see: 18, base: "#F3F5FF", top: "#9BD2FF",
    clouds: [["cloud1", .10, .30, .3, 1], ["cloud0", .42, .17, .11, 1], ["cloud2", .66, .23, .13, 1], ["cloud1", .93, .27, .26, -1], ["cloud0", .22, .12, .09, -1]] },
  spring: { pre: "p", ver: 2, pics: { sky: 0, "w_cloud0": 0, "w_cloud2": 0, ground: 0, flora0: 300, flora1: 300, grass: 220, puffs: 250 }, hor: 285, base: "#BFD183", top: "#8CC0F5", clouds: [["w_cloud0", .36, .28, .1, 1], ["w_cloud2", .72, .33, .1, -1]] },
  summer: { pre: "s", ver: 2, pics: { sky: 0, cloud0: 0, cloud2: 0, ground: 0, suns: 330, wheat: 260, poppies: 280 }, hor: 326, base: "#DDB860", top: "#A5809E", clouds: [["cloud0", .3, .24, .08, 1], ["cloud2", .74, .3, .09, -1]] },
  autumn: { pre: "a", ver: 3, pics: { sky: 0, cloud0: 0, cloud2: 0, ground: 0, mums: 340, grass: 220, leaf0: 220, leaf1: 220, leaf2: 220 }, hor: 337, base: "#DBA649", top: "#FDB676", clouds: [["cloud0", .4, .3, .1, 1], ["cloud2", .66, .22, .1, -1]] },
  night: { pre: "n", ver: 3, pics: { sky: 0, ground: 0, flora0: 300, flora1: 300, flora2: 300, shroom: 300, grass: 220, bush: 340 }, hor: 288, base: "#2B7F8E", top: "#0B1650", clouds: [] },
};
["spring", "summer", "autumn", "night"].forEach(s => Object.assign(RLS[s], { tx: 22, tz: 16, pw: 512, ph: 512, n: 4, half: true, see: 34 }));
/** On the phone the illustrated plants come twice as big (img/fl_hd_<pre>_<name>.webp, with a 1/16 beside them too): right under us they used to be blown up. */
const RL_HD = PHONE ? { winter: ["bells", "berries", "pond"], spring: ["flora0", "flora1", "puffs"], summer: ["suns", "poppies"], autumn: ["mums"] } : {}; Object.entries(RL_HD).forEach(([s, l]) => l.forEach(n => RLS[s].pics[n] *= 2));
/** Asks for the pictures of a season (only once); rlReady says when they are all here. */
function rlLoad(s) { const S = RLS[s]; if (!S || S.im) return; const box = S.im = {}; Object.keys(S.pics).forEach(n => { const im = new Image(); let tries = 0; im.fetchPriority = "high"; im.onload = () => box[n] = im;
  im.onerror = () => { if (++tries < 3) setTimeout(() => im.src = src + "&r=" + tries, 700 * tries); else S.bad = true; }; // a bad moment of the network: asked for again; bad = nobody waits any more
  const src = "img/fl_" + ((RL_HD[s] || []).includes(n) ? "hd_" : "") + (n.startsWith("w_") ? n : S.pre + "_" + (n === "ground" && s === "winter" ? "snow" : n)) + ".webp?v=" + (n.startsWith("w_") ? 6 : S.ver); im.src = src; }); } // the browser keeps old pictures: raise ver when they change
/** A season flown is about 28 MB of pictures, a lot for a TV: only those named are kept, the others are given back (and asked for again if needed). */
function rlKeep(...keep) { Object.entries(RLS).forEach(([s, S]) => { if (!S.im || keep.includes(s)) return; Object.values(S.im).forEach(im => { im.onload = im.onerror = null; im.src = ""; }); S.im = null; }); }
/** How much of a season is here, 0..1. */
function rlPart(s) { const S = RLS[s]; return S && S.im ? Object.keys(S.im).length / Object.keys(S.pics).length : 0; }
function rlReady(s) { const S = RLS[s]; return !!S && !!S.im && Object.keys(S.im).length === Object.keys(S.pics).length; }
const RL_SIDE = .7; // the course is this much narrower than over the still painting: the camera follows less sideways (ground and obstacles together) and the butterfly still stays on the screen
/** A slow screen gets less scenery, one step at a time. 0 = everything, 1 = fewer fine things, 2 = no clouds either; only on a TV: 3 = plants born nearer, thicker strips, 4 = fewer lines too (see resize). A TV starts from 1.
 *  While flying a TV never goes to 4 or leaves it: changing the lines shows black for a moment on the Shield (rollJudge does it between seasons). */
const RL_LEAST = 4; let rlLite = PHONE ? 0 : 1, rlSlow = 0, rlFast = 0, rlTop = 0, rlUp = false; // rlTop: the richest level still allowed; one climbed to (rlUp) and found too heavy is not tried again
/** For TVs; a phone has its own ladder (phonePace). */
function rlPace(fps) { rlSlow = fps > 3 && fps < (rlLite ? 18 : 30) ? rlSlow + 1 : 0; rlFast = fps >= 32 ? rlFast + 1 : 0;
  if (rlSlow >= 3 && rlLite < 3) { rlLite++; rlSlow = 0; if (rlUp) rlTop = rlLite; }
  else if (rlLite === 3 && rlFast >= 5 && rlTop < 3) { rlLite = 2; rlFast = 0; rlUp = true; } } // it was only a slow start
/** Sky, hills, drifting clouds and the ground running under us. */
function rlGround(F, t, proj, cx, ch, hy) { const S = RLS[rlW(F)], RL = S.im;
  // the hills stay far away, as big as in the painting: they only slide a little (turns, and a long slow curve) and come closer by a hair
  const im = RL.sky, near = 1 + .08 * Math.min(1, F.dist / F.L), sw = W * 1.4 * near, sh = H * 1.3 * S.hor / 720 * near, slide = Math.sin(F.dist * .03) * W * .05, sx = (W - sw) / 2 - cx * W * .028 - slide;
  g.fillStyle = S.top; g.fillRect(-W * .2, -H * .4, W * 1.4, hy - sh + H * .4 + 4); // only what the picture leaves free
  g.drawImage(im, 0, 0, im.width, S.hor, sx, hy - sh + H * .004, sw, sh);
  if (rlW(F) === "spring") { g.save(); g.globalAlpha = .3; g.lineWidth = H * .026; ["#FF5252", "#FFB74D", "#FFF176", "#81C784", "#64B5F6", "#BA68C8"].forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(W * .72 - cx * W * .03 - slide, hy + H * .06, H * (.4 - i * .025), Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }); g.restore(); } // the rainbow stands behind the meadow
  S.clouds.slice(0, Math.max(0, 5 - rlLite * 2)).forEach(([n, x, y, h, dir]) => { const c = RL[n], hh = H * h * .8, w = hh * c.width / c.height, sp = 1.5; // wider than the screen: they come in and go out unseen
    const px = (((x + t * (.0035 + h * .012)) % sp + sp) % sp - .25) * W - cx * W * .03 * (1 + h) - slide * .6; g.save(); g.translate(px, hy - H * (.4 - y) - hh * .2); g.scale(dir, 1); g.drawImage(c, -w / 2, -hh / 2, w, hh); g.restore(); });
  // the ground, one strip after the other: far ones thin, near ones thick
  const tex = RL.ground, bot = H * 1.18, x0 = -W * .12, wd = W * 1.24, D = ch * H * 1.1, row = S.ph + 48, solid = S.see * .39; g.fillStyle = S.base; g.fillRect(x0, hy, wd, D / solid + H * .03); // under the far strips only: the near ones are solid
  for (let y = hy + D / S.see; y < bot;) { const st = Math.max(2, Math.min(H * (.018 + Math.min(3, rlLite) * .004), (y - hy) * (.055 + Math.min(3, rlLite) * .008))), z = D / (y + st / 2 - hy), z1 = D / (y + st - hy), z0 = D / (y - hy);
    const jump = (z0 - z1) / S.tz * S.ph, lv = jump < 5 ? 0 : jump < 11 ? 1 : jump < 24 ? 2 : 3; // pixels skipped from a strip to the next: the smoother version hides them
    const small = S.half && lv > 1, pw = small ? S.pw / 2 : S.pw, n = small ? S.n * 2 : S.n; // far away many tiles fit: they are stored half as wide
    const k = W * .4 / z, u = ((cx + (x0 - W / 2) / k) / S.tx % 1 + 1) % 1, un = wd / k / S.tx; // where the strip starts, in tiles, and how many it spans
    const v = ((-(F.dist + z0) / S.tz) % 1 + 1) % 1, vh = Math.min(46, Math.max(1, jump));
    const near = S.half ? Math.min(1, Math.max(0, rlLite > 2 ? (z - 4) / 1.5 : (z - 3.2) / 4.5)) : 1; // right under us only the soft colours: the real plants give the detail
    if (near < 1) { g.globalAlpha = 1; g.drawImage(tex, u * S.pw, v * S.ph + 4 * row, un * S.pw, vh, x0, y, wd, st + .6); }
    if (near > 0 && u + un < n) { g.globalAlpha = near * Math.max(0, Math.min(1, (S.see - z) / (S.see - solid))); g.drawImage(tex, u * pw, v * S.ph + lv * row, un * pw, vh, x0, y, wd, st + .6); }
    y += st; }
  g.globalAlpha = 1; }
/** How visible at that distance: from nothing at the horizon, slowly, so nobody sees it being born (obstacles too). */
function rlFade(z) { const k = Math.max(0, Math.min(1, (RL_FAR - z) / 20)); return k * k * (3 - 2 * k); }
/** The same for what grows on the ground: on the slowest TVs it is born nearer (a third fewer things to draw). */
function rlGrow(z) { if (rlLite < 3) return rlFade(z); const k = Math.max(0, Math.min(1, (24 - z) / 12)); return k * k * (3 - 2 * k); }
/** What grows on one row. put(picture, x, height, distance, mirrored, sway) stands it up; flat(picture, x, distance, width, depth) lays it down. Nothing taller than the grass stands where obstacles do (|x| < 2.8). */
function rlRow(F, t, proj, i) { const z = i * RL_CELL - F.dist; const end = rlLite > 2 ? 23.5 : RL_FAR - 2.5; if (z < -.9 || z > end + 2.5) return; const S = RLS[rlW(F)], RL = S.im, RL_W = S.pics;
  const pick = (n, w, max) => { const lv = Math.max(0, Math.min((RL_HD[rlW(F)] || []).includes(n) ? 4 : 3, Math.floor(Math.log2(max / w)))); let lx = 0; for (let j = 0; j < lv; j++) lx += (RL_W[n] >> j) + 4; return [lx, lv]; }; // the stored size nearest to the one needed
  const late = i < 16 ? [] : null, put = (n, x, h, zz, flip, sway) => { if (zz < .5 || zz > end) return; if (late) late.push([zz, () => stand(n, x, h, zz, flip, sway)]); else stand(n, x, h, zz, flip, sway); };
  const stand = (n, x, h, zz, flip, sway) => { // each thing by its own distance, not by its row's: it fades in and out, never at once
    const im = RL[n], p = proj(x, 0, zz), hh = h * H * 1.1 * p.k, w = hh * RL_W[n] / im.height; if (p.x + w < -W * .15 || p.x - w > W * 1.15) return; const [lx, lv] = pick(n, hh, im.height);
    g.globalAlpha = Math.min(rlGrow(zz), (zz - .5) / .5); g.save(); g.translate(p.x, p.y + hh * .05); if (sway) g.rotate(sway); if (flip) g.scale(-1, 1); g.drawImage(im, lx, 0, RL_W[n] >> lv, im.height >> lv, -w / 2, -hh, w, hh); g.restore(); };
  const flat = (n, x, zz, w, d) => { if (zz < .5 || zz > end) return; const a = proj(x, 0, zz), b = proj(x, 0, zz + d), sw = w * W * .4 * a.k; if (a.x + sw < -W * .15 || a.x - sw > W * 1.15 || a.y - b.y < .8) return; const im = RL[n], [lx, lv] = pick(n, sw, RL_W[n]);
    g.globalAlpha = rlGrow(zz) * Math.min(1, (zz - .5) / .5); g.drawImage(im, lx, 0, RL_W[n] >> lv, im.height >> lv, a.x - sw / 2, b.y, sw, a.y - b.y); };
  const R = k => rlRnd(i, k), side = R(50) < .5 ? -1 : 1; if (late) rlStart(F, t, i, put, flat); RL_ROWS[rlW(F)]({ F, t, proj, i, z, R, put, flat, side });
  if (late) late.sort((a, b) => b[0] - a[0]).forEach(q => q[1]()); }
/** The garden we start from: as full as the painting just seen, big flowers right in front of us (the countdown is spent looking at it). It stands in the world, so at the start we fly over it, and it thins out until only the rows are left; nothing of it is drawn after that.
 *  Bands of things as wide as the screen at their distance. Each season: what stands there (x of the screen's half width, -1..1, a = |x|, r = 0..1) as [picture, height], or [picture, width, true] lying down. */
const RL_START = {
  winter: (a, r) => r < (a > .55 ? .6 : .4) ? ["bells", a > .55 ? .32 : .15] : r < .66 && a > .7 ? ["berries", .36] : null,
  spring: (a, r) => a < .13 ? null : r < .4 ? ["flora0", .15 + a * .13] : r < .8 ? ["flora1", .15 + a * .13] : r < .87 && a > .5 ? ["puffs", .3] : ["grass", .14 + a * .1],
  summer: (a, r) => a < .16 ? null : r < (a > .4 ? .68 : .3) ? ["wheat", .17 + a * .2] : r < .95 ? ["poppies", .12 + a * .08] : null,
  autumn: (a, r) => r < .5 ? ["leaf" + Math.floor(r * 6), .2 + a * .16, true] : r < .74 ? ["grass", .12 + a * .08] : a > .62 ? ["mums", .3] : null,
  night: (a, r) => a < .3 ? null : r < .7 ? ["flora" + Math.floor(r * 4.28), .14 + a * .16] : ["grass", .2],
};
const RL_PLANTS = []; for (let j = 0, z = 1.04; z < 24; j++, z *= rlLite ? 1.24 : 1.16) for (let k = 0, n = rlLite ? 9 : 14; k < n; k++) { const q = j * 20 + k, u = ((k + .5 + (rlRnd(q, 901) - .5) * .8) / n * 2 - 1) * 1.6; // wider than the screen: we may look a little aside
  if (rlRnd(q, 902) < 1.2 - z / 20) RL_PLANTS.push({ u, x: u * 1.25 * z, z: z * (1 + rlRnd(q, 903) * .14), r: rlRnd(q, 904), b: .85 + rlRnd(q, 905) * .35 }); }
for (let k = 0, n = rlLite ? 22 : 60; k < n; k++) { const z = 4 + 22 * Math.pow(k / n, 1.3), x = (rlRnd(k, 911) - .5) * 9; RL_PLANTS.push({ u: x / 5, x, z, r: rlRnd(k, 912), b: .85 + rlRnd(k, 913) * .35 }); } // and those met just after the start, fewer and fewer
function rlStart(F, t, i, put, flat) { const kind = RL_START[rlW(F)]; for (const o of RL_PLANTS) { if (rlLite > 2 && o.b > 1.02 || Math.floor(o.z / RL_CELL) !== i || Math.abs(o.x) > 7) continue; const w = kind(Math.min(1, Math.abs(o.u)), o.r); if (!w) continue;
  if (w[2]) flat(w[0], o.x, o.z - F.dist, w[1] * o.b, w[1] * o.b * 1.15); else put(w[0], o.x, w[1] * o.b, o.z - F.dist, o.b > 1, Math.sin(t * 1.5 + o.x * 2 + o.z) * .03); } }
const RL_ROWS = {
  winter({ F, t, proj, i, z, R, put, flat, side }) {
    // a frozen pond now and then, never across the footprints. Nothing taller than the grass stands where obstacles do: only flat things there
    const d = i * RL_CELL, prints = Math.sin(d * .11) * 2.3 + Math.sin(d * .043) * 1.2; if (R(51) < (rlLite ? .05 : .16)) flat("pond", (prints > 0 ? -1 : 1) * (1.3 + R(52) * 3.4), z, 1 + R(54) * .9, .5 + R(53) * .5);
    if (!rlLite) { // the finer things, for screens that keep up
    if (z > .5 && z < 13) { g.fillStyle = "#B4C1EE"; g.globalAlpha = Math.min(.9, (13 - z) / 5) * Math.min(1, (z - .5) / .5); g.beginPath(); // a hare's footprints, one long wandering line
      for (let j = 0; j < 2; j++) { const zz = z + j * .9, d = F.dist + zz, x = Math.sin(d * .11) * 2.3 + Math.sin(d * .043) * 1.2; [[-.09, .2, .055], [.09, .2, .055], [-.03, -.1, .035], [.03, -.22, .035]].forEach(([dx, dz, r]) => { const p = proj(x + dx, 0, Math.max(.4, zz + dz)), rx = r * W * .4 * p.k, ry = Math.max(.6, (p.y - H * .4) * r * 2.4 * p.k); g.moveTo(p.x + rx, p.y); g.ellipse(p.x, p.y, rx, Math.min(ry, rx * .62), 0, 0, TAU); }); }
      g.fill(); }
    if (R(60) < .42) put("reed", -side * (2.9 + R(61) * 4), .42 + R(62) * .3, z + R(63), R(64) < .5, Math.sin(t * 1.7 + i) * .04);
    if (z > .8 && z < 12) for (let k = 0; k < 4; k++) { const tw = Math.sin(t * 2.6 + R(70 + k) * 40); if (tw < .55) continue; // sunlight caught by the snow
      const p = proj((R(74 + k) - .5) * 9, 0, z + R(78 + k) * RL_CELL), r = H * .011 * (tw - .5) * 2 * Math.min(2, .6 + p.k * 2); g.globalAlpha = Math.min(1, (12 - z) / 4); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(p.x, p.y - r); g.quadraticCurveTo(p.x, p.y, p.x + r, p.y); g.quadraticCurveTo(p.x, p.y, p.x, p.y + r); g.quadraticCurveTo(p.x, p.y, p.x - r, p.y); g.quadraticCurveTo(p.x, p.y, p.x, p.y - r); g.fill(); }
  }
    if (R(55) < (rlLite ? .1 : .3)) put("berries", side * (3 + R(56) * 3), .5 + R(57) * .25, z + R(58), R(59) < .5, Math.sin(t * 1.1 + i) * .015);
  if (R(1) < .4) put(R(2) < .5 ? "drift0" : "drift1", (R(3) - .5) * 17, .3 + R(4) * .25, z + .3, R(5) < .5);
  for (let k = 0; k < (rlLite ? 3 : 4); k++) { const q = 30 + k * 6, x = (R(q) - .5) * 13, mid = Math.abs(x) < 3.4; if (R(q + 1) < (mid ? .45 : .95))
    put("bells", x, mid ? .13 + R(q + 3) * .07 : (R(q + 2) < .8 ? .3 : .18) + R(q + 3) * .24, z + R(q + 4) * .6, R(q + 5) < .5, Math.sin(t * 1.6 + x * 2) * .03); }
  },
  // the painting's long rows of flowers, one every 2.75 units (they are painted on the ground too): low next to the course, taller outside
  spring({ t, i, z, R, put }) { for (let half = 1; half >= 0; half--) for (let j = -4; j < 4; j++) { const q = 100 + half * 40 + j * 4, x = (j + .5) * 2.75, inner = Math.abs(x) < 2.8, out = Math.abs(x) > 9; if (R(q) > (rlLite ? .45 : inner ? .97 : out ? .55 : .9) || (rlLite > 1 && out)) continue;
      const r = R(q + 1), n = inner && r > .85 ? "grass" : r < .42 ? "flora0" : r < .84 ? "flora1" : "puffs"; put(n, x + (R(q + 2) - .5) * (inner ? .7 : .9), (inner ? .17 : .42) + R(q + 3) * (inner ? .07 : .2), z + (half + R(q + 2) * .8) * .9, r * 10 % 1 < .5, Math.sin(t * 1.6 + x * 2 + i) * .03); }
    for (let k = 0; k < 4; k++) if (R(400 + k) < (rlLite ? .3 : .7)) put("grass", (R(410 + k) - .5) * 14, .1 + R(420 + k) * .08, z + R(430 + k), R(440 + k) < .5, Math.sin(t * 1.9 + i + k) * .04); },
  // two walls of sunflowers, wheat between them and the path, daisies and poppies along it
  summer({ t, i, z, R, put }) { for (let half = 1; half >= 0; half--) { const zz = z + half * .9;
      for (const s of [-1, 1]) for (let l = 2; l >= 0; l--) { const q = 100 + half * 60 + l * 6 + s * 2; if (R(q) > (rlLite ? .55 : .92) || (rlLite > 1 && l === 2)) continue; put("suns", s * (4.5 + l * .95 + R(q + 2) * .5), 1.0 + l * .12 + R(q + 3) * .22, zz + l * .25, s < 0, Math.sin(t * 1.1 + i + l) * .015); }
      for (const s of [-1, 1]) { const q = 200 + half * 20 + s * 5; if (R(q) < (rlLite ? .4 : .8)) put("wheat", s * (2.9 + R(q + 1) * .9), .3 + R(q + 2) * .14, zz, R(q + 3) < .5, Math.sin(t * 1.5 + i * .7 + half) * .06); if (R(q + 1) < .45) put("poppies", s * (.9 + R(q + 3) * 1.5), .14 + R(q + 4) * .07, zz + .2, R(q) < .3, Math.sin(t * 1.8 + i) * .03); } } },
  // leaves lying everywhere, beds of autumn flowers on the two sides
  autumn({ t, i, z, R, put, flat }) { for (let k = 0; k < (rlLite ? 4 : 12); k++) { const q = 300 + k * 6, w = .16 + R(q) * .2; flat("leaf" + Math.floor(R(q + 1) * 3), (R(q + 2) - .5) * 11, z + R(q + 3) * RL_CELL, w, w * 1.15); }
    for (let half = 1; half >= 0; half--) for (const s of [-1, 1]) for (let l = 1; l >= 0; l--) { const q = 100 + half * 60 + l * 8 + s * 3; if (R(q) > (rlLite ? .5 : .88)) continue; put("mums", s * (3.7 + l * 1.5 + R(q + 2) * .8), .35 + R(q + 3) * .19, z + half * .9 + l * .3, R(q + 4) < .5, Math.sin(t * 1.3 + i + l) * .02); }
    for (let k = 0; k < 4; k++) if (R(400 + k) < (rlLite ? .4 : .75)) put("grass", (R(410 + k) - .5) * 13, .11 + R(420 + k) * .09, z + R(430 + k), R(440 + k) < .5, Math.sin(t * 1.7 + i + k) * .05); },
};
Object.assign(RL_ROWS, { // beds of glowing flowers on the two sides, higher and thicker outside, a few small ones and grass along the path, a luminous mushroom now and then
  night({ t, i, z, R, put }) { for (let half = 1; half >= 0; half--) for (const s of [-1, 1]) for (let l = 2; l >= 0; l--) { const q = 100 + half * 60 + l * 8 + s * 3; if (R(q) > (rlLite ? .5 : .85) || (rlLite > 1 && l === 2)) continue; put("flora" + Math.floor(R(q + 1) * 3), s * (3.5 + l * 1.45 + R(q + 2) * .8), .36 + l * .07 + R(q + 3) * .2, z + half * .9 + l * .3, R(q + 4) < .5, Math.sin(t * 1.3 + i + l) * .03); }
    for (let k = 0; k < 4; k++) if (R(300 + k) < (rlLite ? .3 : .6)) put("flora" + Math.floor(R(304 + k) * 3), (R(308 + k) < .5 ? -1 : 1) * (1.5 + R(312 + k) * 1.5), .15 + R(316 + k) * .08, z + R(320 + k), R(324 + k) < .5, Math.sin(t * 1.7 + i + k) * .04);
    if (R(340) < (rlLite ? .3 : .5)) put("bush", (R(341) < .5 ? -1 : 1) * (3.5 + R(342) * 4), .5 + R(343) * .35, z + R(344), R(345) < .5, Math.sin(t * .9 + i) * .012);
    if (R(330) < .22) put("shroom", (R(331) < .5 ? -1 : 1) * (4.2 + R(332) * 3.5), .4 + R(333) * .35, z + R(334), R(335) < .5);
    for (let k = 0; k < 6; k++) if (R(400 + k) < (rlLite ? .35 : .75)) put("grass", (R(410 + k) < .5 ? -1 : 1) * (1.4 + R(414 + k) * 6), .17 + R(420 + k) * .13, z + R(430 + k), R(440 + k) < .5, Math.sin(t * 1.7 + i + k) * .05); } });
/** Everything painted further away than z (and not drawn yet), far to near: called between one obstacle and the next. */
let rlAt = 0; function rlTo(F, t, proj, z) { g.save(); const stop = Math.ceil((F.dist + z) / RL_CELL); for (; rlAt >= stop; rlAt--) { flPalsTo(F, t, proj, rlAt * RL_CELL - F.dist); rlRow(F, t, proj, rlAt); } g.restore(); }
/** Only on a phone that keeps up (RICH): the light of the season. The sun with soft rays, haze where the meadow meets the hills, shadows of clouds running over the ground, and towards the end the hour gets golden.
 *  sun (where the painting has it): x and height above the horizon (of the screen), how strong, colour; late = the colour of the last part. */
const RL_SUN = { winter: [.16, .3, .13, "255,250,225", "120,105,215"], spring: [.52, .02, .2, "255,244,190", "255,150,170"], summer: [.535, .055, .3, "255,232,150", "255,140,60"], autumn: [.6, .1, .38, "255,205,120", "225,80,50"], night: [.72, .28, .2, "170,200,255", "120,70,190"] };
let RLSHADE = null;
function rlLight(F, t, proj, cx, hy) { const [sx, sy, st, c, late] = RL_SUN[rlW(F)], x = W * sx - cx * W * .028 - Math.sin(F.dist * .03) * W * .05, y = hy - H * sy, r = H * (.62 + .02 * Math.sin(t * .8)), p = F.night ? 0 : Math.max(0, Math.min(1, F.dist / F.L * 1.5 - .5)); g.save();
  // the shadows of the clouds: far apart, coming towards us with the ground, slowly drifting aside
  if (rlW(F) !== "night") { if (!RLSHADE) { RLSHADE = document.createElement("canvas"); RLSHADE.width = RLSHADE.height = 128; const q = RLSHADE.getContext("2d"), gr = q.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, "rgba(25,40,80,.9)"); gr.addColorStop(.55, "rgba(25,40,80,.55)"); gr.addColorStop(1, "rgba(25,40,80,0)"); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); }
    const D = 44; for (let k = 0; k < 4; k++) { const run = F.dist + k * D / 4 + t * .15, lap = Math.floor(run / D), z = D - run % D, w = 2.6 + rlRnd(lap * 7 + k, 81) * 2, d = 2.4 + rlRnd(lap * 7 + k, 82) * 2; if (z > 32) continue; const a = proj((rlRnd(lap * 7 + k, 83) - .5) * 12 + Math.sin(t * .1 + k), 0, Math.max(.7, z)), b = proj(0, 0, z + d), ww = w * W * .4 * a.k * 1.6;
      g.globalAlpha = .26 * Math.min(1, (32 - z) / 12) * Math.min(1, z / 2.5); g.drawImage(RLSHADE, a.x - ww / 2, b.y, ww, Math.max(1, (a.y - b.y) * 1.15)); } }
  g.globalAlpha = 1; const hz = g.createLinearGradient(0, hy - H * .05, 0, hy + H * .09); hz.addColorStop(0, `rgba(${c},0)`); hz.addColorStop(.4, `rgba(${c},.34)`); hz.addColorStop(1, `rgba(${c},0)`); g.fillStyle = hz; g.fillRect(-W * .2, hy - H * .05, W * 1.4, H * .14);
  if (p) { const q = g.createLinearGradient(0, -H * .1, 0, H * 1.1); q.addColorStop(0, `rgba(${late},${.24 * p})`); q.addColorStop(.42, `rgba(${late},${.1 * p})`); q.addColorStop(1, `rgba(${late},${.16 * p})`); g.fillStyle = q; g.fillRect(-W * .2, -H * .4, W * 1.4, H * 1.8); }
  g.globalCompositeOperation = "lighter"; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${st * 1.5})`); q.addColorStop(.18, `rgba(${c},${st * .75})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
  for (let j = 0; j < 6; j++) { const an = Math.PI / 2 - (.5 - sx) * 1.6 + (j - 2.5) * .34 + Math.sin(t * .16 + j * 1.9) * .08, l = H * (.8 + .22 * Math.sin(t * .4 + j * 2.3)), al = (.05 + st * .5) * (.17 + .08 * Math.sin(t * .7 + j * 1.3)); const f = g.createLinearGradient(x, y, x + Math.cos(an) * l, y + Math.sin(an) * l); f.addColorStop(0, `rgba(${c},${al})`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f;
    for (let k = 1; k < 4; k++) { const e = .022 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an - e) * l, y + Math.sin(an - e) * l); g.lineTo(x + Math.cos(an + e) * l, y + Math.sin(an + e) * l); g.fill(); } }
  g.restore(); }
/** Plants right in front of the lens, out of focus (img/fl_hd_near_<pre>.webp): they slide out at the two lower corners, where there is nothing to dodge. */
const RLNEAR = {}; function rlFront(F, t, proj) { const S = RLS[F.season]; if (F.night) return; let im = RLNEAR[S.pre]; if (!im) { im = RLNEAR[S.pre] = new Image(); im.src = "img/fl_hd_near_" + S.pre + ".webp"; } if (!im.complete || !im.naturalWidth) return; const C = 1.6; g.save();
  for (let i = Math.ceil((F.dist + .5) / C); i * C - F.dist < 1.5; i++) { if (rlRnd(i, 91) < .35) continue; const z = i * C - F.dist, sd = i % 2 ? 1 : -1, k = 1 / z, p = proj(0, 0, z), h = H * (.4 + rlRnd(i, 92) * .12) * k * .8, w = h * im.width / im.height, x = W / 2 + sd * W * (.5 + rlRnd(i, 93) * .08) * Math.sqrt(k) * 1.02; g.globalAlpha = Math.min(.95, (1.5 - z) / .35); g.save(); g.translate(x, p.y + h * .2); if (rlRnd(i, 94) < .5) g.scale(-1, 1); g.rotate(Math.sin(t * 1.5 + i) * .03); g.drawImage(im, -w / 2, -h, w, h); g.restore(); }
  g.restore(); }
/** What is in the air, in the world and not on the glass, so it comes towards us and passes by: snow, petals, golden dust, small leaves. And a puff from the ground when the butterfly skims it. */
const RL_AIR = { winter: { n: 26, more: 26, cols: ["#fff"] }, spring: { n: 22, more: 8, cols: ["#FFC2DA", "#FFFFFF", "#FFE9A8"], petal: 1.5 }, summer: { n: 24, more: 12, cols: ["#FFF3A0"], glow: true }, autumn: { n: 12, more: 4, cols: ["#E65100", "#F9A825", "#C62828"], petal: 2 } };
RL_AIR.night = { n: 22, more: 0, cols: ["#FFE98A", "#B9FFF2"], glow: true };
const RL_PUFF = { night: "#9FE8E0", winter: "#fff", spring: "#FFE3F0", summer: "#F6D98A", autumn: "#E9A23B" };
function rlAirborne(F, t, proj, cx) { const A = RL_AIR[rlW(F)], n = Math.round((A.n + A.more * Math.min(1, F.dist / F.L)) / (1 + rlLite)), D = 9; g.save();
  for (let layer = 0; layer < 3; layer++) for (let ci = 0; ci < A.cols.length; ci++) { g.globalAlpha = [.95, .8, .5][layer] * (A.glow ? .8 : A.petal ? .85 : 1); g.fillStyle = A.cols[ci]; g.beginPath();
    for (let k = ci; k < n; k += A.cols.length) { const run = F.dist * .9 + t * .25 + rlRnd(k, 1) * D, z = D - (run % D) + .35, near = z < 1.6 ? 2 : z < 4 ? 0 : 1; if (near !== layer) continue;
      const lap = Math.floor(run / D), x = cx + (rlRnd(k + lap * 71, 2) - .5) * 2.7 * z + Math.sin(t * .9 + k) * (A.petal ? .25 : .12), y = 1.9 - ((rlRnd(k + lap * 71, 3) * 2 + t * (A.glow ? .02 : .16)) % 2), p = proj(x, y * .5 * Math.min(2.4, z) + (z < 1 ? .3 : 0), z), r = Math.min(H * .011, H * .0062 * (.7 + rlRnd(k, 4)) * Math.max(.45, Math.min(1.8, p.k * 1.6))) * (A.glow ? .5 + .5 * Math.sin(t * 3 + k) ** 2 : A.petal || 1);
      const a = t * 2 + k; if (A.petal) { g.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); g.ellipse(p.x, p.y, r, r * (.25 + .35 * Math.abs(Math.sin(t * 1.7 + k))), a, 0, TAU); } else { g.moveTo(p.x + r, p.y); g.arc(p.x, p.y, r, 0, TAU); } }
    g.fill(); }
  g.fillStyle = RL_PUFF[rlW(F)];
  if (!rlLite && F.alt < .4 && F.dist > 1 && !F.crash) { const s = 1 - F.alt / .4, b = proj(F.px, 0, FL_BZ); g.beginPath(); g.globalAlpha = .75 * s;
    for (let k = 0; k < 12; k++) { const a = (t * 1.6 + k / 12) % 1, d = k % 2 ? 1 : -1, r = H * .011 * (1 - a) * (1 + (k % 3) * .4); g.moveTo(b.x + d * H * (.03 + a * .13) + r, 0); g.arc(b.x + d * H * (.03 + a * (.08 + (k % 4) * .03)), b.y - Math.sin(a * Math.PI) * H * (.03 + (k % 3) * .015) + a * H * .05, r, 0, TAU); } g.fill(); }
  g.restore(); }
/** Up high it was empty: some of the same obstacles move up there (whoever flies in that season) and a few more join, so flying over everything no longer works (few of them in the first season, see FL_HARD). */
function rlAir(c, seed, ss) { const r = dayRng(seed, 7), obs = [], rows = {};
  const air = (x, z) => flFlyer(ss, r, x, 1 + r() * .75, z);
  for (const o of c.obs) { const p = o.z / c.L, low = FLK[o.k], row = Math.round(o.z / 3);
    if (low && p > .06 && r() < .12 * c.hard) obs.push(air(o.x, o.z)); else obs.push(o);
    if (low && p > .12 && p < .93 && !rows[row]) { rows[row] = 1; if (r() < .95 * c.hard) obs.push(air(FL_LANES[Math.floor(r() * 7)] * .95, o.z + .8)); } }
  for (const o of obs) { o.x *= RL_SIDE; if (o.amp) o.amp *= RL_SIDE; }
  return obs; }
