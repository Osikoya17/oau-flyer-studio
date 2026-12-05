// Flyer templates. Every design is drawn on a 1080 x 1350 canvas (4:5, Instagram portrait).
// Each template has three layers: bg (background), title (big headline that can sit
// behind the person's head when the photo is a cut-out) and fg (all other text).

export const W = 1080;
export const H = 1350;

/* ------------------------------------------------------------------ helpers */

export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function setFont(ctx, { family = 'Poppins', size = 24, weight = 400, style = 'normal' }) {
  ctx.font = `${style} ${weight} ${size}px "${family}"`;
}

function measure(ctx, str, spacingPx = 0) {
  if (!spacingPx) return ctx.measureText(str).width;
  const chars = [...str];
  let w = 0;
  for (const ch of chars) w += ctx.measureText(ch).width;
  return w + spacingPx * Math.max(0, chars.length - 1);
}

// Draw one line of text. tracking is letter-spacing in em. maxWidth shrinks the font to fit.
export function text(ctx, str, x, y, o = {}) {
  const {
    family = 'Poppins', size = 24, weight = 400, style = 'normal', color = '#fff',
    align = 'left', baseline = 'alphabetic', tracking = 0, maxWidth, shadow, alpha = 1,
  } = o;
  if (!str) return { width: 0, size, x0: x };
  let sz = size;
  setFont(ctx, { family, size: sz, weight, style });
  let w = measure(ctx, str, tracking * sz);
  if (maxWidth && w > maxWidth) {
    sz = (sz * maxWidth) / w;
    setFont(ctx, { family, size: sz, weight, style });
    w = measure(ctx, str, tracking * sz);
  }
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.textBaseline = baseline;
  if (shadow) {
    ctx.shadowColor = shadow.color || 'rgba(0,0,0,.6)';
    ctx.shadowBlur = shadow.blur ?? 12;
    ctx.shadowOffsetY = shadow.y ?? 2;
  }
  let x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  if (tracking) {
    ctx.textAlign = 'left';
    let cx = x0;
    for (const ch of str) {
      ctx.fillText(ch, cx, y);
      cx += ctx.measureText(ch).width + tracking * sz;
    }
  } else {
    ctx.textAlign = 'left';
    ctx.fillText(str, x0, y);
  }
  ctx.restore();
  return { width: w, size: sz, x0 };
}

// Several coloured pieces on one line (e.g. GRADU + ATE).
export function textParts(ctx, parts, x, y, o = {}) {
  const { family = 'Poppins', size = 24, weight = 400, style = 'normal', align = 'left', maxWidth, shadow } = o;
  let sz = size;
  setFont(ctx, { family, size: sz, weight, style });
  let w = parts.reduce((a, p) => a + ctx.measureText(p.t).width, 0);
  if (maxWidth && w > maxWidth) {
    sz = (sz * maxWidth) / w;
    setFont(ctx, { family, size: sz, weight, style });
    w = parts.reduce((a, p) => a + ctx.measureText(p.t).width, 0);
  }
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const x0 = cx;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (shadow) {
    ctx.shadowColor = shadow.color; ctx.shadowBlur = shadow.blur; ctx.shadowOffsetY = shadow.y || 0;
  }
  for (const p of parts) {
    ctx.fillStyle = p.color;
    ctx.fillText(p.t, cx, y);
    cx += ctx.measureText(p.t).width;
  }
  ctx.restore();
  return { width: w, size: sz, x0 };
}

export function wrap(ctx, str, maxWidth, fontOpts, tracking = 0) {
  if (!str) return [];
  setFont(ctx, fontOpts);
  const out = [];
  for (const para of String(str).split('\n')) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = '';
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (measure(ctx, test, tracking * fontOpts.size) > maxWidth && line) {
        out.push(line);
        line = word;
      } else line = test;
    }
    if (line) out.push(line);
  }
  return out;
}

function lines(ctx, arr, x, y, lh, o) {
  arr.forEach((l, i) => text(ctx, l, x, y + i * lh, o));
  return y + (arr.length - 1) * lh;
}

function logo(ctx, img, cx, cy, size, alpha = 1) {
  if (!img) return;
  const r = Math.min(size / img.width, size / img.height);
  const w = img.width * r, h = img.height * r;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
}

function cross(ctx, x, y, size, color = '#fff') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - size / 2, y); ctx.lineTo(x + size / 2, y);
  ctx.moveTo(x, y - size / 2); ctx.lineTo(x, y + size / 2);
  ctx.stroke();
  ctx.restore();
}

function barcode(ctx, x, y, w, h, digits, o = {}) {
  const { bg = '#fff', fg = '#000', label = digits, labelSize = 15 } = o;
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  const pad = 10;
  const barsH = h - pad - labelSize - 8;
  const r = rng([...digits].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  ctx.fillStyle = fg;
  let cx = x + pad;
  while (cx < x + w - pad - 3) {
    const bw = 1 + Math.floor(r() * 4);
    if (r() > 0.42) ctx.fillRect(cx, y + pad, bw, barsH);
    cx += bw + 1;
  }
  text(ctx, label, x + w / 2, y + h - 7, { family: 'Space Mono', size: labelSize, color: fg, align: 'center', tracking: 0.08, maxWidth: w - 12 });
  ctx.restore();
}

function vignette(ctx, strength = 0.6) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.8);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function vgrad(ctx, y0, y1, c0, c1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);
  ctx.fillStyle = g;
  ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
}

function noise(ctx, seed, count, color, maxAlpha) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = `rgba(${color},${r() * maxAlpha})`;
    ctx.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
}

/* ------------------------------------------------------------------ photo */

// Grey figure shown until the user uploads a photo.
function silhouette(ctx, box, s) {
  const p = s.photo;
  const hh = box.h * p.zoom;
  const cx = box.x + box.w / 2 + p.dx;
  const top = box.y + box.h - hh + p.dy;
  ctx.save();
  const g = ctx.createLinearGradient(0, top, 0, top + hh);
  g.addColorStop(0, '#a3a3a3');
  g.addColorStop(1, '#4f4f4f');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, top + hh * 0.2, hh * 0.095, hh * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - hh * 0.05, top + hh * 0.3);
  ctx.lineTo(cx + hh * 0.05, top + hh * 0.3);
  ctx.lineTo(cx + hh * 0.06, top + hh * 0.37);
  ctx.bezierCurveTo(cx + hh * 0.29, top + hh * 0.39, cx + hh * 0.33, top + hh * 0.5, cx + hh * 0.35, top + hh);
  ctx.lineTo(cx - hh * 0.35, top + hh);
  ctx.bezierCurveTo(cx - hh * 0.33, top + hh * 0.5, cx - hh * 0.29, top + hh * 0.39, cx - hh * 0.06, top + hh * 0.37);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'YOUR PHOTO', cx, top + hh * 0.5, { size: 30, weight: 700, color: 'rgba(255,255,255,.75)', align: 'center', tracking: 0.15 });
  ctx.restore();
}

// Where the photo goes. Each template names a spot for the face, one for normal photos (`full`,
// kept below the title because the title is drawn over the photo) and one for cut-outs (`cut`,
// which may overlap the title because the head is drawn in front of it). The photo is scaled
// and moved so the detected face lands there; the user's zoom/drag then apply on top.
function placement(tpl, s) {
  const p = s.photo;
  const img = p.img;
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const box = tpl.photoBox;
  const clip = tpl.photoClip && !p.cutout;
  const zone = (p.cutout ? tpl.face?.cut : tpl.face?.full) || tpl.face?.full;
  let face = p.face;
  if (!face && !p.cutout) face = { cx: iw / 2, cy: ih * 0.3, h: ih * 0.2 }; // typical portrait framing

  let scale, x, y, ax, ay;
  if (p.cutout && (!face || !zone)) {
    // No face found: stand the person on the bottom edge of the photo area.
    scale = box.h / ih;
    x = box.x + (box.w - iw * scale) / 2;
    y = box.y + box.h - ih * scale;
    ax = box.x + box.w / 2; ay = box.y + box.h;
  } else if (p.cutout) {
    scale = Math.min(Math.max(zone.h / face.h, (box.h * 0.35) / ih), (box.h * 3) / ih);
    x = zone.cx - face.cx * scale;
    y = zone.cy - face.cy * scale;
    // Let the body reach the bottom if that only means moving down a little; else it fades out.
    const gap = box.y + box.h - (y + ih * scale);
    if (gap > 0) y += Math.min(gap, 150);
    ax = zone.cx; ay = zone.cy;
  } else if (clip) {
    // Photo inside a frame (newspaper): cover the frame, face at the zone where possible.
    scale = Math.max(zone.h / face.h, box.w / iw, box.h / ih);
    x = Math.min(box.x, Math.max(box.x + box.w - iw * scale, zone.cx - face.cx * scale));
    y = Math.min(box.y, Math.max(box.y + box.h - ih * scale, zone.cy - face.cy * scale));
    ax = zone.cx; ay = zone.cy;
  } else {
    // Normal photo. Mid and full-length shots fill the flyer's width and bottom; a gap left at
    // the top (to bring the face below the title) fades into the background. Close-ups would
    // need a giant face to fill the flyer, so they are sized by the face and fade at the edges.
    const cover = Math.max(W / iw, (H - zone.cy) / Math.max(1, ih - face.cy));
    scale = cover * face.h <= zone.h * 1.6 ? Math.max(zone.h / face.h, cover) : (zone.h * 1.3) / face.h;
    x = zone.cx - face.cx * scale;
    if (iw * scale >= W) x = Math.min(0, Math.max(W - iw * scale, x));
    y = zone.cy - face.cy * scale;
    if (ih * scale >= H && y + ih * scale < H) y = H - ih * scale;
    ax = zone.cx; ay = zone.cy;
  }
  // user zoom around the face (or the feet), then drag
  const z = p.zoom;
  return {
    x: ax - (ax - x) * z + p.dx,
    y: ay - (ay - y) * z + p.dy,
    w: iw * scale * z,
    h: ih * scale * z,
    clip,
  };
}

let fadeCanvas = null;
function drawPhoto(ctx, s, tpl) {
  const p = s.photo;
  const box = tpl.photoBox;
  ctx.save();
  if (tpl.photoClip) {
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
  }
  if (!p.img) {
    silhouette(ctx, box, s);
    ctx.restore();
    return;
  }
  const r = placement(tpl, s);
  const filter = s.grayscale ? 'grayscale(1) contrast(1.12) brightness(0.95)' : 'none';
  // Edges of the photo that fall inside the flyer get faded so they blend into the background.
  const fade = r.clip ? {} : {
    top: !p.cutout && r.y > 0.5,
    bottom: r.y + r.h < H - 0.5,
    left: !p.cutout && r.x > 0.5,
    right: !p.cutout && r.x + r.w < W - 0.5,
  };
  const shadow = p.cutout && tpl.photoShadow;
  if (!fade.top && !fade.bottom && !fade.left && !fade.right) {
    ctx.filter = filter;
    if (shadow) {
      ctx.shadowColor = tpl.photoShadow;
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 10;
    }
    ctx.drawImage(p.img, r.x, r.y, r.w, r.h);
  } else {
    fadeCanvas ??= document.createElement('canvas');
    fadeCanvas.width = W; fadeCanvas.height = H;
    const f = fadeCanvas.getContext('2d');
    f.clearRect(0, 0, W, H);
    f.filter = filter;
    f.drawImage(p.img, r.x, r.y, r.w, r.h);
    f.filter = 'none';
    f.globalCompositeOperation = 'destination-in';
    const mask = (x0, y0, x1, y1, len) => {
      const g = f.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(Math.min(1, len), 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
      f.fillStyle = g;
      f.fillRect(0, 0, W, H);
    };
    const fy = Math.min(240, r.h * 0.3), fx = Math.min(200, r.w * 0.25);
    if (fade.top) mask(0, r.y, 0, r.y + fy, 1);
    if (fade.bottom) mask(0, r.y + r.h, 0, r.y + r.h - fy, 1);
    if (fade.left) mask(r.x, 0, r.x + fx, 0, 1);
    if (fade.right) mask(r.x + r.w, 0, r.x + r.w - fx, 0, 1);
    f.globalCompositeOperation = 'source-over';
    if (shadow) {
      ctx.shadowColor = tpl.photoShadow;
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 10;
    }
    ctx.drawImage(fadeCanvas, 0, 0);
  }
  ctx.restore();
  if (!p.cutout && tpl.scrim) tpl.scrim(ctx, s);
}

function drawCardPhoto(ctx, img, x, y, w, h, s) {
  const scale = Math.max(w / img.width, h / img.height);
  const iw = img.width * scale, ih = img.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (s.grayscale) ctx.filter = 'grayscale(1)';
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  ctx.restore();
}

/* ------------------------------------------------------------------ render */

export function render(ctx, tpl, s) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.filter = 'none';
  tpl.bg(ctx, s);
  if (s.titleBehind) {
    tpl.title(ctx, s);
    drawPhoto(ctx, s, tpl);
  } else {
    drawPhoto(ctx, s, tpl);
    tpl.title(ctx, s);
  }
  tpl.fg(ctx, s);
  drawCredit(ctx, tpl);
  ctx.restore();
}

/* ------------------------------------------------------------------ designer credit */

export const CREDIT = 'DESIGNED BY RANMI';

// Small credit in the bottom-right corner. Templates can move it or change its colour with `credit`.
function drawCredit(ctx, tpl) {
  const c = { x: W - 32, y: H - 22, color: 'rgba(255,255,255,.7)', family: 'Poppins', shadow: true, ...tpl.credit };
  text(ctx, CREDIT, c.x, c.y, {
    family: c.family, size: 13, weight: 600, color: c.color, align: 'right', tracking: 0.25,
    shadow: c.shadow ? { color: 'rgba(0,0,0,.55)', blur: 6, y: 1 } : undefined,
  });
}

/* ------------------------------------------------------------------ templates */

const GOLD = '#E6BE73';

const gradNoir = {
  id: 'grad-noir',
  face: { full: { cx: 540, cy: 600, h: 210 }, cut: { cx: 540, cy: 430, h: 200 } },
  event: 'convocation',
  name: 'Graduate · Noir',
  grayscale: true,
  photoBox: { x: 120, y: 240, w: 840, h: 1110 },
  bg(ctx) {
    ctx.fillStyle = '#151515';
    ctx.fillRect(0, 0, W, H);
    const r = rng(11);
    const words = ['GRADUATE', 'GREAT IFE', 'OAU', 'CLASS OF', 'HONOURS', '2026', 'ALUMNI', 'CONVOCATION', 'DEGREE',
      'SCHOLAR', 'LEGACY', 'FUTURE', 'FOR LEARNING', 'AND CULTURE', 'No. 1', 'EDITION', 'ILE-IFE', 'GOWN', 'CAP'];
    const fams = ['Anton', 'Oswald', 'Playfair Display', 'Space Mono'];
    for (let i = 0; i < 170; i++) {
      const fam = fams[Math.floor(r() * fams.length)];
      text(ctx, words[Math.floor(r() * words.length)], r() * W - 120, 20 + r() * 860, {
        family: fam, size: 14 + r() * 64, weight: fam === 'Oswald' ? 600 : 400, color: '#fff', alpha: 0.03 + r() * 0.13,
      });
    }
    noise(ctx, 5, 6000, '255,255,255', 0.09);
    vgrad(ctx, 560, 900, 'rgba(10,10,10,0)', 'rgba(10,10,10,.85)');
    ctx.fillStyle = 'rgba(10,10,10,.9)';
    ctx.fillRect(0, 900, W, H - 900);
    vignette(ctx, 0.75);
  },
  scrim(ctx) {
    vgrad(ctx, 0, 420, 'rgba(0,0,0,.65)', 'rgba(0,0,0,0)');
    vgrad(ctx, 700, H, 'rgba(0,0,0,0)', 'rgba(0,0,0,.8)');
  },
  title(ctx) {
    textParts(ctx, [{ t: 'GRADU', color: '#fff' }, { t: 'ATE', color: GOLD }], W / 2, 345, {
      family: 'Rubik Dirt', size: 270, align: 'center', maxWidth: 1000,
    });
  },
  fg(ctx, s) {
    logo(ctx, s.assets.oau, 98, 96, 70);
    text(ctx, s.uniUpper, 145, 92, { size: 15, weight: 600, color: '#fff', tracking: 0.05, maxWidth: 420 });
    text(ctx, `CONVOCATION ${s.year}`, 145, 114, { size: 13, weight: 500, color: GOLD, tracking: 0.25 });
    text(ctx, s.d.long, 1020, 106, { size: 24, weight: 500, color: '#fff', align: 'right', tracking: 0.04 });

    cross(ctx, 125, 470, 64);
    cross(ctx, 972, 958, 64);

    let y = 790;
    text(ctx, s.credentialsUpper, 65, y, { family: 'Oswald', size: 36, weight: 500, color: '#fff', maxWidth: 360, shadow: { blur: 10 } });
    const dept = wrap(ctx, s.departmentUpper, 360, { family: 'Oswald', size: 52, weight: 600 });
    lines(ctx, dept, 65, y + 62, 54, { family: 'Oswald', size: 52, weight: 600, color: '#fff', maxWidth: 380, shadow: { blur: 10 } });

    const names = [s.surnameUpper, s.firstUpper, s.middleUpper].filter(Boolean);
    const lh = 78;
    names.forEach((n, i) => {
      text(ctx, n, 1015, 1190 - (names.length - 1 - i) * lh, {
        family: 'Oswald', size: 76, weight: 700, color: '#fff', align: 'right', maxWidth: 480, shadow: { blur: 14 },
      });
    });
    if (s.prefixUpper) {
      text(ctx, s.prefixUpper, 1015, 1190 - names.length * lh + 18, { family: 'Oswald', size: 34, weight: 500, color: GOLD, align: 'right' });
    }

    barcode(ctx, 68, 1128, 205, 80, s.barcode);

    ctx.save();
    ctx.translate(1048, 560);
    ctx.rotate(-Math.PI / 2);
    text(ctx, `OAU · CLASS OF ${s.year}`, 0, 0, { size: 13, weight: 600, color: 'rgba(255,255,255,.7)', align: 'center', tracking: 0.25 });
    ctx.restore();
  },
};

const MAROON = '#9E1B1E';

const gradEditorial = {
  id: 'grad-editorial',
  face: { full: { cx: 560, cy: 420, h: 210 }, cut: { cx: 560, cy: 340, h: 200 } },
  event: 'convocation',
  name: 'Graduate · Editorial',
  grayscale: false,
  photoBox: { x: 160, y: 190, w: 760, h: 1160 },
  photoShadow: 'rgba(40,20,10,.35)',
  bg(ctx, s) {
    const g = ctx.createRadialGradient(W / 2, 560, 80, W / 2, 620, 950);
    g.addColorStop(0, '#a8917d');
    g.addColorStop(1, '#6b5645');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    noise(ctx, 21, 3500, '255,255,255', 0.05);
    // big faint first name at the foot of the cover
    text(ctx, s.firstUpper || 'GRADUATE', W / 2, 1385, { family: 'Playfair Display', size: 380, weight: 700, color: 'rgba(70,45,30,.28)', align: 'center', maxWidth: 1040 });
    // barcode stripes running down both edges
    const r = rng(3);
    for (const x of [0, W - 42]) {
      ctx.fillStyle = '#f4f1ec';
      ctx.fillRect(x, 120, 42, 1060);
      ctx.fillStyle = '#111';
      let y = 120;
      while (y < 1180) {
        const h = 6 + r() * 26;
        if (r() > 0.45) ctx.fillRect(x, y, 42, Math.min(h, 1180 - y));
        y += h + 4 + r() * 10;
      }
    }
  },
  scrim(ctx) {
    vgrad(ctx, 0, 300, 'rgba(60,40,30,.55)', 'rgba(60,40,30,0)');
    vgrad(ctx, 650, H, 'rgba(40,25,15,0)', 'rgba(40,25,15,.75)');
  },
  title(ctx) {
    textParts(ctx, [{ t: 'GRADU', color: '#fff' }, { t: 'ATE', color: MAROON }], W / 2, 172, {
      family: 'Playfair Display', size: 220, weight: 700, align: 'center', maxWidth: 1010,
    });
  },
  fg(ctx, s) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(145, 270, 2, 640);
    text(ctx, 'Class of', 190, 318, { size: 40, weight: 400, color: '#fff' });
    text(ctx, String(s.year), 190, 368, { size: 40, weight: 400, color: '#fff' });

    // OAU crest badge
    ctx.save();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(905, 450, 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    logo(ctx, s.assets.oau, 905, 450, 92);

    const nm = text(ctx, s.displayName, 190, 752, { size: 46, weight: 600, color: '#fff', maxWidth: 560, shadow: { color: 'rgba(0,0,0,.35)', blur: 10 } });
    ctx.fillStyle = '#fff';
    ctx.fillRect(190, 774, Math.min(nm.width, 330), 2);
    let y = 826;
    text(ctx, s.degree, 190, y, { size: 32, weight: 700, color: '#fff', maxWidth: 560 });
    const dept = wrap(ctx, s.department, 560, { family: 'Poppins', size: 32, weight: 400 });
    y = lines(ctx, dept, 190, y + 42, 40, { size: 32, weight: 400, color: '#fff' });
    if (s.classOfDegree) text(ctx, s.classOfDegree, 190, y + 42, { size: 32, weight: 700, color: '#fff', maxWidth: 600 });

    ctx.save();
    ctx.translate(835, 1010);
    ctx.rotate(-0.12);
    text(ctx, s.signature, 0, 0, { family: 'Great Vibes', size: 112, color: '#fff', align: 'center', maxWidth: 420 });
    ctx.restore();

    // info strip
    ctx.save();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(115, 1080, 850, 172);
    ctx.fillStyle = '#fff';
    ctx.fillRect(140, 1112, 592, 112);
    ctx.fillStyle = '#222';
    ctx.fillRect(440, 1130, 2, 78);
    ctx.restore();
    infoIcon(ctx, 290, 1112, 'calendar');
    infoIcon(ctx, 586, 1112, 'pin');
    text(ctx, s.d.short, 290, 1170, { size: 23, weight: 500, color: '#222', align: 'center', maxWidth: 280 });
    text(ctx, `${s.t.lower} prompt`, 290, 1202, { size: 23, weight: 500, color: '#222', align: 'center', maxWidth: 280 });
    const v = wrap(ctx, s.venue, 270, { family: 'Poppins', size: 20, weight: 500 }).slice(0, 3);
    lines(ctx, v, 586, 1176 - (v.length - 1) * 13 + 7, 26, { size: 20, weight: 500, color: '#222', align: 'center', maxWidth: 280 });
    barcode(ctx, 760, 1122, 180, 98, s.barcode, { label: 'LIMITED EDITION', labelSize: 16 });
  },
};

function infoIcon(ctx, cx, cy, kind) {
  ctx.save();
  ctx.fillStyle = MAROON;
  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 3;
  if (kind === 'calendar') {
    ctx.strokeRect(cx - 17, cy - 13, 34, 30);
    ctx.fillRect(cx - 17, cy - 13, 34, 8);
    ctx.fillRect(cx - 10, cy - 20, 3, 9);
    ctx.fillRect(cx + 7, cy - 20, 3, 9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) ctx.fillRect(cx - 11 + i * 9, cy + j * 8, 5, 4);
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 13, Math.PI, 0);
    ctx.lineTo(cx, cy + 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = MAROON;
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const RED = '#B0232A';
const YELLOW = '#F2C94C';

function checkerFloor(ctx, yTop) {
  const horizon = yTop - 380;
  const F = 1900;
  const zTop = F / (yTop - horizon);
  const proj = (X, z) => [W / 2 + (X * F) / z, horizon + F / z];
  ctx.save();
  let row = 0;
  for (let z = zTop; z > 1.8; z -= 0.55, row++) {
    const z2 = z - 0.55;
    for (let col = -14; col < 14; col++) {
      const X = col * 0.55;
      const a = proj(X, z), b = proj(X + 0.55, z), c = proj(X + 0.55, z2), d = proj(X, z2);
      ctx.fillStyle = (row + col) % 2 === 0 ? '#151515' : '#f2f2f2';
      ctx.beginPath();
      ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d);
      ctx.closePath();
      ctx.fill();
    }
  }
  const g = ctx.createLinearGradient(0, yTop, 0, yTop + 120);
  g.addColorStop(0, 'rgba(225,225,225,.95)');
  g.addColorStop(1, 'rgba(225,225,225,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, yTop, W, 120);
  ctx.restore();
}

function card(ctx, cx, cy, w, h, rot, s, img, logoImg, blur = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  if (blur) ctx.filter = `blur(${blur}px)`;
  ctx.shadowColor = 'rgba(0,0,0,.35)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#fbfbfb';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 14);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#9a9a9a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32);
  if (img) {
    drawCardPhoto(ctx, img, -w / 2 + 18, -h / 2 + 18, w - 36, h - 36, s);
  } else {
    // damask-like pattern + crest
    ctx.globalAlpha = 0.12;
    const r = rng(Math.round(cx));
    ctx.fillStyle = '#000';
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.arc(-w / 2 + 20 + r() * (w - 40), -h / 2 + 20 + r() * (h - 40), 3 + r() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    logo(ctx, logoImg, 0, 0, Math.min(w, h) * 0.55);
  }
  ctx.fillStyle = '#111';
  ctx.font = '700 30px "Bodoni Moda"';
  ctx.textAlign = 'left';
  ctx.fillText('E', -w / 2 + 24, -h / 2 + 52);
  ctx.save();
  ctx.rotate(Math.PI);
  ctx.fillText('E', -w / 2 + 24, -h / 2 + 52);
  ctx.restore();
  ctx.restore();
}

const oath = {
  id: 'induction-oath',
  face: { full: { cx: 540, cy: 670, h: 200 }, cut: { cx: 540, cy: 520, h: 180 } },
  event: 'induction',
  name: 'Induction & Oath',
  grayscale: false,
  usesExtras: true,
  photoBox: { x: 260, y: 300, w: 560, h: 1050 },
  photoShadow: 'rgba(0,0,0,.35)',
  bg(ctx, s) {
    const g = ctx.createRadialGradient(W / 2, 560, 60, W / 2, 620, 900);
    g.addColorStop(0, '#fafafa');
    g.addColorStop(1, '#9d9d9d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // blurred wall frames
    ctx.save();
    ctx.filter = 'blur(7px)';
    ctx.strokeStyle = 'rgba(40,40,40,.45)';
    ctx.lineWidth = 14;
    ctx.strokeRect(-20, 260, 150, 330);
    ctx.strokeRect(960, 300, 150, 280);
    ctx.fillStyle = 'rgba(60,60,60,.25)';
    ctx.fillRect(0, 280, 110, 290);
    ctx.fillRect(975, 315, 110, 250);
    ctx.restore();
    checkerFloor(ctx, 1050);
    // soft light behind the person
    const l = ctx.createRadialGradient(W / 2, 520, 20, W / 2, 520, 420);
    l.addColorStop(0, 'rgba(255,255,255,.85)');
    l.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = l;
    ctx.fillRect(0, 0, W, H);
    // cards
    card(ctx, 70, 1150, 230, 330, -0.18, s, null, s.assets.nse, 5);
    card(ctx, 1010, 1060, 230, 330, 0.22, s, null, s.assets.oau, 5);
    card(ctx, 275, 712, 228, 388, -0.1, s, s.extras[0], s.assets.oau);
    card(ctx, 800, 700, 228, 388, 0.12, s, s.extras[1], s.assets.nse);
  },
  scrim(ctx) {
    vgrad(ctx, 0, 480, 'rgba(255,255,255,.85)', 'rgba(255,255,255,0)');
    vgrad(ctx, 950, H, 'rgba(0,0,0,0)', 'rgba(0,0,0,.65)');
  },
  title(ctx) {
    text(ctx, 'INDUCTION', W / 2, 305, { family: 'Bodoni Moda', size: 230, weight: 400, color: '#111', align: 'center', maxWidth: 990 });
    ctx.fillStyle = RED;
    ctx.fillRect(110, 318, 860, 64);
    text(ctx, '& OATH TAKING', 138, 368, { size: 46, weight: 600, color: '#fff' });
    text(ctx, 'CEREMONY', 945, 363, { size: 30, weight: 500, color: '#fff', align: 'right', tracking: 0.35 });
  },
  fg(ctx, s) {
    // header: crests + institution lines, centred as one block
    const hl = [s.deptLine, `${s.facultyLine},`, `${s.uniUpper}, ILE-IFE.`];
    ctx.font = '700 15px "Poppins"';
    const tw = Math.min(480, Math.max(...hl.map((l) => ctx.measureText(l).width)));
    const bw = 150 + tw;
    const x0 = (W - bw) / 2;
    logo(ctx, s.assets.oau, x0 + 32, 78, 62);
    logo(ctx, s.assets.nse, x0 + 104, 78, 62);
    ctx.fillStyle = '#222';
    ctx.fillRect(x0 + 140, 50, 2, 58);
    hl.forEach((l, i) => text(ctx, l, x0 + 152, 66 + i * 19, { size: 15, weight: 700, color: '#1a1a1a', maxWidth: 480 }));

    text(ctx, 'INTO THE ENGINEERING', 115, 418, { size: 22, weight: 700, color: '#111' });
    text(ctx, 'PROFESSION', 115, 446, { size: 22, weight: 700, color: '#111' });
    text(ctx, s.d.weekday, 690, 418, { size: 22, weight: 700, color: '#111' });
    text(ctx, `${s.d.ord} ${s.d.month}, ${s.d.year}`, 690, 446, { size: 22, weight: 700, color: '#111', maxWidth: 300 });

    const sh = { color: 'rgba(0,0,0,.75)', blur: 16, y: 2 };
    text(ctx, s.t.short, 85, 1080, { size: 64, weight: 800, color: '#fff', shadow: sh });
    text(ctx, 'PROMPT', 85, 1124, { size: 42, weight: 500, color: '#fff', shadow: sh });
    barcode(ctx, 85, 1160, 215, 92, s.barcode);

    const cx = 545;
    let y = 1118;
    if (s.prefixUpper) text(ctx, s.prefixUpper, cx, y, { size: 36, weight: 600, color: '#fff', align: 'center', shadow: sh });
    text(ctx, s.surnameUpper, cx, y + 56, { size: 54, weight: 800, color: '#fff', align: 'center', maxWidth: 470, shadow: sh });
    text(ctx, [s.firstUpper, s.middleUpper].filter(Boolean).join(' '), cx, y + 112, { size: 54, weight: 800, color: '#fff', align: 'center', maxWidth: 470, shadow: sh });
    text(ctx, s.credentials, cx, y + 152, { size: 28, weight: 600, color: YELLOW, align: 'center', maxWidth: 470, shadow: sh });

    const v = wrap(ctx, s.venueUpper, 250, { family: 'Poppins', size: 21, weight: 600 }).slice(0, 4);
    ctx.fillStyle = YELLOW;
    ctx.fillRect(790, 1162, 5, v.length * 28 + 6);
    lines(ctx, v, 808, 1186, 28, { size: 21, weight: 600, color: '#fff', shadow: sh, maxWidth: 270 });
  },
};

const PINK = '#F6B8C6';

const engineer = {
  id: 'induction-engineer',
  face: { full: { cx: 600, cy: 560, h: 200 }, cut: { cx: 600, cy: 450, h: 190 } },
  event: 'induction',
  name: 'The Engineer',
  grayscale: false,
  photoBox: { x: 300, y: 280, w: 600, h: 1070 },
  photoShadow: 'rgba(20,0,5,.45)',
  bg(ctx) {
    ctx.fillStyle = '#6A0F22';
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, 600, 50, W / 2, 650, 900);
    g.addColorStop(0, 'rgba(140,35,60,.55)');
    g.addColorStop(1, 'rgba(40,0,10,.45)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    noise(ctx, 41, 9000, '255,255,255', 0.05);
    noise(ctx, 42, 6000, '0,0,0', 0.12);
  },
  scrim(ctx) {
    ctx.fillStyle = 'rgba(80,10,25,.35)';
    ctx.fillRect(0, 0, W, H);
    vgrad(ctx, 0, 380, 'rgba(70,5,20,.8)', 'rgba(70,5,20,0)');
    vgrad(ctx, 900, H, 'rgba(50,0,12,0)', 'rgba(50,0,12,.85)');
  },
  title(ctx) {
    const t = textParts(ctx, [{ t: 'ENGI', color: '#fff' }, { t: 'NEER', color: PINK }], W / 2, 262, {
      family: 'Playfair Display', size: 240, weight: 500, align: 'center', maxWidth: 1010,
    });
    text(ctx, 'THE', t.x0 + 6, 262 - t.size * 0.71 - 16, { family: 'Playfair Display', size: 30, weight: 500, color: '#fff', tracking: 0.1 });
  },
  fg(ctx, s) {
    text(ctx, s.deptLine, 50, 308, { family: 'Playfair Display', size: 23, color: '#fff', maxWidth: 620 });
    text(ctx, `${s.uniUpper}, ILE-IFE`, 50, 336, { family: 'Playfair Display', size: 23, color: '#fff', maxWidth: 620 });
    logo(ctx, s.assets.oau, 930, 318, 58);
    logo(ctx, s.assets.nse, 1000, 318, 58);

    text(ctx, s.t.long, 1030, 430, { family: 'Playfair Display', size: 34, color: '#fff', align: 'right' });
    text(ctx, 'PROMPT', 1030, 470, { family: 'Playfair Display', size: 34, color: PINK, align: 'right' });

    text(ctx, 'YOU ARE CORDIALLY INVITED TO MY', 50, 566, { size: 16, weight: 500, color: '#fff', tracking: 0.04 });
    text(ctx, 'INDUCTION &', 50, 636, { family: 'Playfair Display', size: 64, color: '#fff', maxWidth: 440 });
    text(ctx, 'OATH-TAKING', 50, 706, { family: 'Playfair Display', size: 64, color: '#fff', maxWidth: 440 });
    text(ctx, 'Ceremony', 120, 780, { family: 'Great Vibes', size: 86, color: PINK });

    text(ctx, s.d.wk, 50, 945, { family: 'Playfair Display', size: 40, color: PINK });
    text(ctx, s.d.ord, 50, 1032, { family: 'Playfair Display', size: 96, color: '#fff' });
    text(ctx, `${s.d.month} ${s.d.year}`, 50, 1076, { family: 'Playfair Display', size: 36, color: PINK });

    if (s.quote) {
      const q = wrap(ctx, `“${s.quote}”`, 400, { family: 'Poppins', size: 27, weight: 500 }).slice(0, 7);
      const yEnd = lines(ctx, q, 1030, 820, 38, { size: 27, weight: 500, color: '#fff', align: 'right', shadow: { color: 'rgba(0,0,0,.4)', blur: 8 } });
      if (s.quoteRef) text(ctx, s.quoteRef, 1030, yEnd + 52, { size: 22, weight: 500, color: '#fff', align: 'right' });
    }

    text(ctx, 'VENUE:', 50, 1222, { size: 26, weight: 400, color: PINK });
    const v = wrap(ctx, s.venueUpper, 420, { family: 'Poppins', size: 24, weight: 400 }).slice(0, 3);
    lines(ctx, v, 50, 1254, 30, { size: 24, weight: 400, color: '#fff', maxWidth: 440 });

    const names = [[s.prefixUpper, s.surnameUpper].filter(Boolean).join(' '), s.firstUpper, s.middleUpper].filter(Boolean);
    const lh = 70;
    const sh = { color: 'rgba(30,0,8,.6)', blur: 14 };
    names.forEach((n, i) => {
      text(ctx, n, 1040, 1250 - (names.length - 1 - i) * lh, { family: 'Playfair Display', size: 78, color: '#fff', align: 'right', maxWidth: 620, shadow: sh });
    });
    text(ctx, s.credentialsUpper, 1040, 1290, { family: 'Playfair Display', size: 24, color: PINK, align: 'right', maxWidth: 620 });
  },
};

const congrats = {
  id: 'induction-congrats',
  credit: { y: H - 12, color: 'rgba(17,17,17,.55)', shadow: false },
  face: { full: { cx: 557, cy: 665, h: 220 }, cut: { cx: 557, cy: 540, h: 210 } },
  event: 'induction',
  name: 'Congratulations',
  grayscale: false,
  photoBox: { x: 190, y: 330, w: 700, h: 1020 },
  photoShadow: 'rgba(0,0,0,.18)',
  bg(ctx) {
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,.08)';
    for (let y = 7; y < H; y += 16) {
      for (let x = 7; x < W; x += 16) {
        const d = Math.hypot(x - W / 2, y - H / 2) / (H * 0.7);
        const r = 0.4 + d * 2.2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const g = ctx.createRadialGradient(W / 2, 640, 40, W / 2, 640, 620);
    g.addColorStop(0, 'rgba(255,255,255,.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  },
  scrim(ctx) {
    vgrad(ctx, 0, 480, 'rgba(240,240,240,.9)', 'rgba(240,240,240,0)');
    vgrad(ctx, 980, H, 'rgba(240,240,240,0)', 'rgba(240,240,240,.92)');
  },
  title(ctx, s) {
    text(ctx, 'CONGRATULATIONS ON YOUR', W / 2, 212, { size: 34, weight: 600, color: '#111', align: 'center', tracking: 0.12, maxWidth: 780 });
    text(ctx, 'INDUCTION', W / 2, 400, { family: 'Archivo Black', size: 220, color: '#111', align: 'center', maxWidth: 1020 });
    if (!s.titleBehind) return; // the white panel would sit over the face of a normal photo
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.12)';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#fff';
    ctx.fillRect(265, 418, 585, 240);
    ctx.restore();
    ctx.fillStyle = '#fff';
    for (const x of [265, 850]) {
      ctx.beginPath();
      ctx.arc(x, 538, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  fg(ctx, s) {
    logo(ctx, s.assets.oau, 505, 58, 54);
    logo(ctx, s.assets.nse, 575, 58, 54);
    text(ctx, `${s.uniUpper}, ILE-IFE`, W / 2, 120, { size: 15, weight: 700, color: '#222', align: 'center', tracking: 0.12, maxWidth: 760 });
    text(ctx, s.deptLine, W / 2, 142, { size: 15, weight: 700, color: '#222', align: 'center', tracking: 0.12, maxWidth: 760 });

    text(ctx, 'Into Engineering', 55, 446, { size: 26, weight: 600, style: 'italic', color: '#111' });
    text(ctx, 'Profession', 55, 478, { size: 26, weight: 600, style: 'italic', color: '#111' });
    text(ctx, `${s.d.monAbbr} ${s.d.ord}, ${s.d.year}`, 1025, 446, { size: 25, weight: 700, color: '#111', align: 'right', tracking: 0.12, maxWidth: 300 });

    text(ctx, s.t.short, 55, 885, { size: 25, weight: 700, color: '#111', tracking: 0.12 });
    text(ctx, 'PROMPT', 55, 917, { size: 25, weight: 700, color: '#111', tracking: 0.12 });
    const v = wrap(ctx, s.venueUpper, 340, { family: 'Poppins', size: 25, weight: 700 }, 0.12).slice(0, 5);
    lines(ctx, v, 1025, 885, 32, { size: 25, weight: 700, color: '#111', align: 'right', tracking: 0.12, maxWidth: 360 });

    const sh = { color: 'rgba(255,255,255,.9)', blur: 18, y: 0 };
    if (s.prefixUpper) text(ctx, s.prefixUpper, W / 2, 1118, { size: 26, weight: 600, color: '#111', align: 'center', tracking: 0.1, shadow: sh });
    text(ctx, s.surnameUpper, W / 2, 1232, { family: 'Archivo Black', size: 128, color: '#111', align: 'center', maxWidth: 940, shadow: sh });
    text(ctx, [s.firstUpper, s.middleUpper].filter(Boolean).join(' '), W / 2, 1282, { size: 34, weight: 500, color: '#111', align: 'center', tracking: 0.75, maxWidth: 900, shadow: sh });
    text(ctx, `(${s.credentialsUpper})`, W / 2, 1326, { size: 25, weight: 600, color: '#111', align: 'center', tracking: 0.1, maxWidth: 800, shadow: sh });
  },
};

/* ------------------------------------------------------------------ more convocation */

const OAU_BLUE = '#14217a';
const OAU_GOLD = '#F2B705';

function vertical(ctx, str, x, y, o) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  text(ctx, str, 0, 0, { align: 'center', ...o });
  ctx.restore();
}

const greatIfe = {
  id: 'grad-great-ife',
  credit: { y: H - 9, color: 'rgba(242,183,5,.85)' },
  face: { full: { cx: 540, cy: 685, h: 210 }, cut: { cx: 540, cy: 480, h: 200 } },
  event: 'convocation',
  name: 'Great Ifẹ',
  grayscale: false,
  photoBox: { x: 170, y: 290, w: 740, h: 1060 },
  photoShadow: 'rgba(0,0,30,.5)',
  bg(ctx, s) {
    const g = ctx.createRadialGradient(W / 2, 520, 60, W / 2, 600, 950);
    g.addColorStop(0, '#2638a8');
    g.addColorStop(1, '#0a1248');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // sunburst rays, like the crest
    ctx.save();
    ctx.translate(W / 2, 470);
    ctx.fillStyle = 'rgba(242,183,5,.07)';
    for (let i = 0; i < 36; i += 2) {
      const a0 = (i / 36) * Math.PI * 2, a1 = ((i + 1) / 36) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * 1400, Math.sin(a0) * 1400);
      ctx.lineTo(Math.cos(a1) * 1400, Math.sin(a1) * 1400);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    logo(ctx, s.assets.oau, W / 2, 720, 980, 0.06);
    noise(ctx, 61, 4000, '255,255,255', 0.05);
  },
  scrim(ctx) {
    vgrad(ctx, 0, 520, 'rgba(10,18,72,.85)', 'rgba(10,18,72,0)');
  },
  title(ctx, s) {
    logo(ctx, s.assets.oau, W / 2, 98, 96);
    text(ctx, 'GREAT IFẸ', W / 2, 182, { size: 26, weight: 700, color: OAU_GOLD, align: 'center', tracking: 0.5 });
    text(ctx, 'GRADUATE', W / 2, 430, { family: 'Anton', size: 280, color: '#fff', align: 'center', maxWidth: 960 });
  },
  fg(ctx, s) {
    vgrad(ctx, 930, 1110, 'rgba(10,18,72,0)', 'rgba(10,18,72,.92)');
    ctx.fillStyle = 'rgba(10,18,72,.92)';
    ctx.fillRect(0, 1110, W, H - 1110);

    ctx.save();
    ctx.strokeStyle = OAU_GOLD;
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, W - 56, H - 56);
    ctx.restore();

    vertical(ctx, 'FOR LEARNING AND CULTURE', 62, 760, { size: 15, weight: 600, color: OAU_GOLD, tracking: 0.45 });
    vertical(ctx, `CLASS OF ${s.year}`, 1030, 760, { size: 15, weight: 600, color: OAU_GOLD, tracking: 0.45 });

    const sh = { color: 'rgba(0,0,30,.7)', blur: 14 };
    text(ctx, [s.prefixUpper, s.firstUpper, s.middleUpper].filter(Boolean).join(' '), W / 2, 1082, { size: 32, weight: 600, color: OAU_GOLD, align: 'center', tracking: 0.3, maxWidth: 900, shadow: sh });
    text(ctx, s.surnameUpper, W / 2, 1188, { family: 'Anton', size: 112, color: '#fff', align: 'center', maxWidth: 940, shadow: sh });
    ctx.fillStyle = OAU_GOLD;
    ctx.fillRect(390, 1212, 300, 2);
    const prog = [`${s.credentials} ${s.department}`, s.classOfDegree].filter(Boolean).join(' · ');
    text(ctx, prog, W / 2, 1256, { size: 26, weight: 500, color: '#fff', align: 'center', maxWidth: 940 });
    text(ctx, `${s.d.short} · ${s.t.long} · ${s.venue}`, W / 2, 1298, { size: 21, weight: 400, color: 'rgba(255,255,255,.85)', align: 'center', maxWidth: 940 });
  },
};

const INK = '#1b1b1b';
const NEWS_RED = '#b3191f';

const gazette = {
  id: 'grad-gazette',
  credit: { y: H - 14, color: 'rgba(27,27,27,.65)', family: 'Space Mono', shadow: false },
  face: { full: { cx: 350, cy: 700, h: 200 }, cut: { cx: 350, cy: 700, h: 200 } },
  event: 'convocation',
  name: 'The Graduate Times',
  grayscale: true,
  photoClip: true,
  photoBox: { x: 40, y: 505, w: 620, h: 660 },
  bg(ctx) {
    ctx.fillStyle = '#f1ece1';
    ctx.fillRect(0, 0, W, H);
    noise(ctx, 71, 9000, '60,40,20', 0.07);
    ctx.fillStyle = '#d9d3c6';
    ctx.fillRect(40, 505, 620, 660);
  },
  title(ctx, s) {
    ctx.fillStyle = INK;
    ctx.fillRect(40, 44, W - 80, 4);
    text(ctx, 'The Graduate Times', W / 2, 160, { family: 'UnifrakturMaguntia', size: 118, color: INK, align: 'center', maxWidth: 980 });
    ctx.fillRect(40, 184, W - 80, 1);
    ctx.fillRect(40, 189, W - 80, 3);
    text(ctx, 'VOL. L · ILE-IFE', 40, 216, { family: 'Space Mono', size: 15, color: INK });
    text(ctx, s.d.prose.toUpperCase(), W / 2, 216, { family: 'Space Mono', size: 15, color: INK, align: 'center', maxWidth: 420 });
    text(ctx, 'CONVOCATION SPECIAL', W - 40, 216, { family: 'Space Mono', size: 15, color: NEWS_RED, align: 'right' });
    ctx.fillStyle = INK;
    ctx.fillRect(40, 230, W - 80, 1);
  },
  fg(ctx, s) {
    const headline = `${s.surnameUpper} BAGS ${s.degree.toUpperCase()} IN ${s.departmentUpper}`;
    const hOpts = { family: 'Playfair Display', size: 62, weight: 700 };
    let hl = wrap(ctx, headline, 1000, hOpts);
    let size = 62;
    if (hl.length > 3) { size = 50; hl = wrap(ctx, headline, 1000, { ...hOpts, size }); }
    const yEnd = lines(ctx, hl.slice(0, 3), 40, 300, size * 1.08, { family: 'Playfair Display', size, weight: 700, color: INK, maxWidth: 1000 });
    const sub = s.classOfDegree
      ? `Graduates with ${s.classOfDegree} from Obafemi Awolowo University`
      : 'Officially joins the graduates of Obafemi Awolowo University';
    text(ctx, sub, 40, Math.min(yEnd + 48, 480), { family: 'Playfair Display', size: 27, style: 'italic', color: '#333', maxWidth: 1000 });

    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 505, 620, 660);
    ctx.restore();
    text(ctx, `Pictured: ${s.fullName}, ${s.credentials}.`, 40, 1198, { family: 'Playfair Display', size: 20, style: 'italic', color: '#333', maxWidth: 620 });

    // article column
    ctx.fillStyle = INK;
    ctx.fillRect(680, 505, 1, 700);
    text(ctx, `CONVOCATION ${s.year}`, 700, 528, { size: 15, weight: 700, color: NEWS_RED, tracking: 0.2 });
    const faculty = s.faculty ? `, Faculty of ${s.faculty}` : '';
    const cls = s.classOfDegree ? ` with ${s.classOfDegree}` : '';
    const body = `ILE-IFE — ${s.fullName} has graduated from the Department of ${s.department}${faculty}, ` +
      `Obafemi Awolowo University${cls}. The convocation ceremony holds on ${s.d.prose} at ${s.venue} by ${s.t.long}. ` +
      'Family, friends and well-wishers are warmly invited to share in this milestone.';
    const bl = wrap(ctx, body, 340, { family: 'Playfair Display', size: 22, weight: 400 }).slice(0, 19);
    lines(ctx, bl, 700, 570, 31, { family: 'Playfair Display', size: 22, color: '#222' });
    barcode(ctx, 700, 1120, 340, 70, s.barcode, { bg: 'transparent', fg: INK, labelSize: 13 });

    ctx.fillStyle = INK;
    ctx.fillRect(40, 1222, W - 80, 3);
    text(ctx, 'CONGRATULATIONS, GRADUATE!', W / 2, 1306, { family: 'Anton', size: 80, color: INK, align: 'center', maxWidth: 1000 });
  },
};

function ticketPath(ctx, x, y, w, h, r, px, nr) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(px - nr, y);
  ctx.arc(px, y, nr, Math.PI, 0, true);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(px + nr, y + h);
  ctx.arc(px, y + h, nr, 0, Math.PI, true);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function field(ctx, label, value, x, y, maxWidth, o = {}) {
  text(ctx, label, x, y, { family: 'Space Mono', size: 13, color: '#7a7f8c', tracking: 0.1 });
  text(ctx, value, x, y + 36, { size: 24, weight: 600, color: '#121633', maxWidth, ...o });
}

const boarding = {
  id: 'grad-boarding',
  face: { full: { cx: 540, cy: 675, h: 220 }, cut: { cx: 540, cy: 520, h: 210 } },
  event: 'convocation',
  name: 'Boarding Pass',
  grayscale: false,
  photoBox: { x: 190, y: 270, w: 700, h: 720 },
  photoShadow: 'rgba(0,0,30,.45)',
  bg(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0f1a5c');
    g.addColorStop(1, '#2a3fb8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // dotted flight path
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 3;
    ctx.setLineDash([2, 14]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-40, 900);
    ctx.bezierCurveTo(200, 420, 860, 380, 1120, 620);
    ctx.stroke();
    ctx.restore();
    const r = rng(91);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`;
      ctx.beginPath();
      ctx.arc(r() * W, r() * 880, r() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  scrim(ctx) {
    vgrad(ctx, 0, 480, 'rgba(15,26,92,.85)', 'rgba(15,26,92,0)');
  },
  title(ctx, s) {
    logo(ctx, s.assets.oau, 90, 92, 70);
    text(ctx, `FLIGHT OAU-${s.year}`, 140, 100, { family: 'Space Mono', size: 18, color: '#fff', tracking: 0.1 });
    text(ctx, 'CLEARED FOR', W / 2, 180, { size: 34, weight: 700, color: OAU_GOLD, align: 'center', tracking: 0.45 });
    text(ctx, 'TAKE-OFF', W / 2, 420, { family: 'Anton', size: 250, color: '#fff', align: 'center', maxWidth: 980 });
  },
  fg(ctx, s) {
    const x = 60, y = 960, w = 960, h = 340, px = 790;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,20,.45)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 14;
    ticketPath(ctx, x, y, w, h, 22, px, 20);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.restore();
    ctx.save();
    ticketPath(ctx, x, y, w, h, 22, px, 20);
    ctx.clip();
    ctx.fillStyle = OAU_BLUE;
    ctx.fillRect(x, y, w, 58);
    ctx.restore();
    text(ctx, 'BOARDING PASS', 90, y + 39, { size: 22, weight: 700, color: '#fff', tracking: 0.3 });
    text(ctx, `GRADUATION · CLASS OF ${s.year}`, px - 30, y + 39, { family: 'Space Mono', size: 14, color: OAU_GOLD, align: 'right' });
    text(ctx, 'BOARDING PASS', px + 115, y + 39, { size: 15, weight: 700, color: '#fff', align: 'center', tracking: 0.2 });

    ctx.save();
    ctx.strokeStyle = '#b8bdcc';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(px, y + 26);
    ctx.lineTo(px, y + h - 26);
    ctx.stroke();
    ctx.restore();

    text(ctx, 'PASSENGER', 90, y + 92, { family: 'Space Mono', size: 13, color: '#7a7f8c', tracking: 0.1 });
    text(ctx, [s.prefixUpper, s.firstUpper, s.middleUpper, s.surnameUpper].filter(Boolean).join(' '), 90, y + 146, { family: 'Anton', size: 54, color: '#121633', maxWidth: 670 });
    field(ctx, 'DEGREE', s.credentials, 90, y + 186, 210);
    field(ctx, 'DEPARTMENT', s.department, 320, y + 186, 440);
    field(ctx, 'DATE', s.d.short, 90, y + 262, 210, { size: 21 });
    field(ctx, 'BOARDING', s.t.long, 320, y + 262, 130, { size: 21 });
    field(ctx, 'GATE', s.venue, 470, y + 262, 300, { size: 21 });

    text(ctx, 'FROM', px + 30, y + 92, { family: 'Space Mono', size: 13, color: '#7a7f8c' });
    text(ctx, 'OAU', px + 30, y + 140, { family: 'Anton', size: 46, color: '#121633' });
    text(ctx, 'TO', px + 135, y + 92, { family: 'Space Mono', size: 13, color: '#7a7f8c' });
    text(ctx, 'WORLD', px + 135, y + 140, { family: 'Anton', size: 46, color: NEWS_RED, maxWidth: 90 });
    field(ctx, 'SEAT', s.classShort, px + 30, y + 186, 190, { family: 'Anton', weight: 400, size: 30 });
    barcode(ctx, px + 24, y + 248, 186, 74, s.barcode, { labelSize: 12 });
  },
};

/* ------------------------------------------------------------------ more induction */

function gear(ctx, cx, cy, r, teeth, depth) {
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i * Math.PI) / teeth, a1 = ((i + 1) * Math.PI) / teeth;
    ctx.arc(cx, cy, i % 2 ? r - depth : r, a0, a1);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2);
  ctx.stroke();
}

function arrowHead(ctx, x, y, dir) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - dir * 14, y - 6);
  ctx.lineTo(x - dir * 14, y + 6);
  ctx.closePath();
  ctx.fill();
}

const BP = '#0f3d8f';
const BP_LIGHT = '#9fd3ff';

const blueprint = {
  id: 'induction-blueprint',
  face: { full: { cx: 730, cy: 680, h: 210 }, cut: { cx: 730, cy: 540, h: 200 } },
  event: 'induction',
  name: 'Blueprint',
  grayscale: false,
  photoBox: { x: 420, y: 300, w: 640, h: 885 },
  photoShadow: 'rgba(0,10,40,.5)',
  bg(ctx) {
    ctx.fillStyle = BP;
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, 600, 50, W / 2, 600, 900);
    g.addColorStop(0, 'rgba(60,120,210,.45)');
    g.addColorStop(1, 'rgba(0,20,70,.5)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    for (let x = 0; x <= W; x += 30) {
      ctx.fillStyle = x % 150 === 0 ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.06)';
      ctx.fillRect(x, 0, 1, H);
    }
    for (let y = 0; y <= H; y += 30) {
      ctx.fillStyle = y % 150 === 0 ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.06)';
      ctx.fillRect(0, y, W, 1);
    }
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 2;
    gear(ctx, 890, 560, 190, 14, 26);
    gear(ctx, 1040, 790, 80, 9, 18);
    gear(ctx, 150, 620, 110, 11, 20);
    // truss bridge sketch
    ctx.beginPath();
    const by = 900;
    ctx.moveTo(40, by); ctx.lineTo(560, by);
    ctx.moveTo(80, by - 100); ctx.lineTo(520, by - 100);
    for (let i = 0; i <= 8; i++) {
      const x = 40 + i * 65;
      ctx.moveTo(x, by);
      ctx.lineTo(Math.min(520, Math.max(80, x + (i % 2 ? -32 : 32))), by - 100);
    }
    ctx.stroke();
    ctx.restore();
  },
  scrim(ctx) {
    ctx.fillStyle = 'rgba(15,61,143,.35)';
    ctx.fillRect(0, 0, W, H);
    vgrad(ctx, 0, 460, 'rgba(15,61,143,.85)', 'rgba(15,61,143,0)');
    vgrad(ctx, 880, 1180, 'rgba(15,61,143,0)', 'rgba(15,61,143,.85)');
  },
  title(ctx) {
    text(ctx, 'INDUCTION', W / 2, 390, { family: 'Oswald', size: 250, weight: 700, color: '#fff', align: 'center', maxWidth: 1000, tracking: 0.02 });
  },
  fg(ctx, s) {
    logo(ctx, s.assets.oau, 80, 86, 62);
    logo(ctx, s.assets.nse, 150, 86, 62);
    text(ctx, 'NIGERIAN SOCIETY OF ENGINEERS', 200, 80, { family: 'Space Mono', size: 17, color: '#fff', tracking: 0.08, maxWidth: 820 });
    text(ctx, `${s.uniUpper}, ILE-IFE`, 200, 106, { family: 'Space Mono', size: 15, color: BP_LIGHT, maxWidth: 820 });

    // dimension line under the title
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.fillRect(60, 430, 960, 2);
    ctx.fillRect(60, 412, 2, 38);
    ctx.fillRect(1018, 412, 2, 38);
    arrowHead(ctx, 62, 431, -1);
    arrowHead(ctx, 1018, 431, 1);
    ctx.font = '400 18px "Space Mono"';
    const label = 'INTO THE ENGINEERING PROFESSION';
    const lw = ctx.measureText(label).width + 30;
    ctx.fillStyle = BP;
    ctx.fillRect(W / 2 - lw / 2, 416, lw, 30);
    ctx.restore();
    text(ctx, label, W / 2, 437, { family: 'Space Mono', size: 18, color: '#fff', align: 'center' });

    const sh = { color: 'rgba(0,15,50,.7)', blur: 14 };
    if (s.prefixUpper) text(ctx, s.prefixUpper, 60, 962, { family: 'Space Mono', size: 26, color: BP_LIGHT, shadow: sh });
    text(ctx, s.surnameUpper, 60, 1052, { family: 'Oswald', size: 96, weight: 700, color: '#fff', maxWidth: 620, shadow: sh });
    text(ctx, [s.firstUpper, s.middleUpper].filter(Boolean).join(' '), 60, 1106, { family: 'Oswald', size: 46, weight: 500, color: '#fff', maxWidth: 620, shadow: sh });
    text(ctx, s.credentialsUpper, 60, 1146, { family: 'Space Mono', size: 20, color: BP_LIGHT, maxWidth: 620, shadow: sh });

    // drawing title block
    const x0 = 40, y0 = 1180, w = 1000, rh = 68;
    ctx.save();
    ctx.fillStyle = 'rgba(10,40,100,.88)';
    ctx.fillRect(x0, y0, w, rh * 2);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x0, y0, w, rh * 2);
    ctx.beginPath();
    ctx.moveTo(x0, y0 + rh); ctx.lineTo(x0 + w, y0 + rh);
    for (const x of [520]) { ctx.moveTo(x, y0); ctx.lineTo(x, y0 + rh); }
    for (const x of [330, 480, 840]) { ctx.moveTo(x, y0 + rh); ctx.lineTo(x, y0 + rh * 2); }
    ctx.stroke();
    ctx.restore();
    const cell = (label, value, x, y, cw) => {
      text(ctx, label, x + 12, y + 20, { family: 'Space Mono', size: 12, color: BP_LIGHT, tracking: 0.1 });
      text(ctx, value, x + 12, y + 54, { family: 'Oswald', size: 26, weight: 500, color: '#fff', maxWidth: cw - 24 });
    };
    cell('FACULTY', s.facultyLine, x0, y0, 480);
    cell('DEPARTMENT', s.departmentUpper, 520, y0, 520);
    cell('DATE', `${s.d.weekday.slice(0, 3)} ${s.d.dots}`, x0, y0 + rh, 290);
    cell('TIME', s.t.long, 330, y0 + rh, 150);
    cell('VENUE', s.venueUpper, 480, y0 + rh, 360);
    cell('DRG NO.', `NSE-${s.barcode.slice(0, 6)}`, 840, y0 + rh, 200);
  },
};

const HAZARD = '#FFC20E';
const STAMP_RED = '#E03C31';

function hazard(ctx, y, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y, W, h);
  ctx.clip();
  ctx.fillStyle = HAZARD;
  ctx.fillRect(0, y, W, h);
  ctx.fillStyle = '#111';
  for (let x = -h; x < W + h; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + 40, y + h);
    ctx.lineTo(x + 40 + h, y);
    ctx.lineTo(x + h, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function stamp(ctx, cx, cy, rot, rows) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = STAMP_RED;
  ctx.lineWidth = 6;
  ctx.strokeRect(-170, -78, 340, 156);
  ctx.lineWidth = 2;
  ctx.strokeRect(-158, -66, 316, 132);
  text(ctx, rows[0], 0, -6, { family: 'Anton', size: 64, color: STAMP_RED, align: 'center', tracking: 0.08, maxWidth: 290 });
  text(ctx, rows[1], 0, 26, { family: 'Space Mono', size: 18, color: STAMP_RED, align: 'center', maxWidth: 290 });
  text(ctx, rows[2], 0, 52, { family: 'Space Mono', size: 18, color: STAMP_RED, align: 'center', maxWidth: 290 });
  ctx.restore();
}

const siteReady = {
  id: 'induction-site',
  credit: { y: H - 70 },
  face: { full: { cx: 540, cy: 680, h: 210 }, cut: { cx: 540, cy: 560, h: 200 } },
  event: 'induction',
  name: 'Site Ready',
  grayscale: false,
  photoBox: { x: 200, y: 300, w: 700, h: 996 },
  photoShadow: 'rgba(0,0,0,.6)',
  bg(ctx) {
    ctx.fillStyle = '#1c1c1c';
    ctx.fillRect(0, 0, W, H);
    noise(ctx, 81, 12000, '255,255,255', 0.06);
    noise(ctx, 82, 8000, '0,0,0', 0.25);
    const g = ctx.createRadialGradient(W / 2, 380, 40, W / 2, 420, 760);
    g.addColorStop(0, 'rgba(255,194,14,.16)');
    g.addColorStop(1, 'rgba(255,194,14,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  },
  scrim(ctx) {
    vgrad(ctx, 0, 480, 'rgba(20,20,20,.85)', 'rgba(20,20,20,0)');
    vgrad(ctx, 850, H, 'rgba(20,20,20,0)', 'rgba(20,20,20,.9)');
  },
  title(ctx) {
    text(ctx, 'INDUCTED INTO THE PROFESSION AS AN', W / 2, 178, { size: 25, weight: 700, color: '#fff', align: 'center', tracking: 0.2, maxWidth: 960 });
    text(ctx, 'ENGINEER', W / 2, 450, { family: 'Anton', size: 290, color: HAZARD, align: 'center', maxWidth: 1000 });
  },
  fg(ctx, s) {
    hazard(ctx, 0, 56);
    hazard(ctx, H - 56, 56);
    logo(ctx, s.assets.oau, W / 2 - 34, 110, 58);
    logo(ctx, s.assets.nse, W / 2 + 34, 110, 58);

    stamp(ctx, 885, 865, -0.2, ['INDUCTED', 'N.S.E · O.A.U.', s.d.dots]);

    const sh = { color: 'rgba(0,0,0,.85)', blur: 16 };
    if (s.prefixUpper) text(ctx, s.prefixUpper, 60, 1010, { size: 32, weight: 700, color: HAZARD, tracking: 0.1, shadow: sh });
    text(ctx, s.surnameUpper, 60, 1128, { family: 'Anton', size: 120, color: '#fff', maxWidth: 620, shadow: sh });
    text(ctx, [s.firstUpper, s.middleUpper].filter(Boolean).join(' '), 60, 1180, { size: 36, weight: 600, color: '#fff', tracking: 0.08, maxWidth: 620, shadow: sh });
    text(ctx, s.credentialsUpper, 60, 1222, { family: 'Space Mono', size: 22, color: HAZARD, maxWidth: 620, shadow: sh });

    const bx = 720, by = 1000, bw = 310, bh = 230;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.6)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = HAZARD;
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.restore();
    const row = (label, value, y) => {
      text(ctx, label, bx + 20, y, { family: 'Space Mono', size: 14, color: HAZARD, tracking: 0.1 });
      text(ctx, value, bx + 20, y + 28, { size: 22, weight: 600, color: '#fff', maxWidth: bw - 40 });
    };
    row('DATE', `${s.d.weekday.slice(0, 3)}, ${s.d.ord} ${s.d.month} ${s.d.year}`, by + 34);
    row('TIME', `${s.t.long} PROMPT`, by + 104);
    row('VENUE', s.venueUpper, by + 174);
  },
};

export const TEMPLATES = [gradNoir, gradEditorial, greatIfe, gazette, boarding, oath, engineer, congrats, blueprint, siteReady];
