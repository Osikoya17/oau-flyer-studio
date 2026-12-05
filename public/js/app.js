import { TEMPLATES, W, H, render } from './templates.js';
import { detectFace } from './face.js';

/* ===================================================================
   EVENT SETTINGS: set these once per year for everybody.
   Dates and venues below are SAMPLES until the real ones are confirmed.
   =================================================================== */
const CONFIG = {
  university: 'Obafemi Awolowo University',
  degreeSuffix: '(Ife)',
  events: {
    convocation: {
      prefix: '',
      faculty: '',
      date: '2026-12-18',
      time: '10:00',
      venue: 'Oduduwa Hall, OAU, Ile-Ife',
    },
    induction: {
      prefix: 'Engr.',
      faculty: 'Technology',
      date: '2026-12-12',
      time: '10:00',
      venue: 'Oduduwa Hall, OAU, Ile-Ife',
      quote: 'Through God we shall do valiantly.',
      quoteRef: 'Psalm 60:12',
    },
  },
};

const FACULTIES = [
  'Administration', 'Agriculture', 'Arts', 'Basic Medical Sciences', 'Clinical Sciences', 'Dentistry',
  'Education', 'Environmental Design and Management', 'Law', 'Pharmacy', 'Science', 'Social Sciences', 'Technology',
];

// Engineering departments (Faculty of Technology) for the NSE induction.
const ENGINEERING_DEPTS = [
  'Agricultural and Environmental Engineering', 'Chemical Engineering', 'Civil Engineering',
  'Computer Science and Engineering', 'Electronic and Electrical Engineering',
  'Materials Science and Engineering', 'Mechanical Engineering',
];

/* ------------------------------------------------------------------ setup */

const $ = (sel) => document.querySelector(sel);
const form = $('#form');
const stage = $('#stage');
const ctx = stage.getContext('2d');
const STORE = 'oau-flyer-v1';

const assets = { oau: null, nse: null };
const photo = { img: null, file: null, originalSrc: null, cutoutSrc: null, cutout: false, face: null, zoom: 1, dx: 0, dy: 0 };
const extras = [null, null];
let current = { event: 'convocation', template: {} };
let titleBehindTouched = false;
let grayscaleTouched = false;

const perEventFields = ['prefix', 'date', 'time', 'venue', 'faculty', 'quote', 'quoteRef'];
let eventFields = { convocation: {}, induction: {} };

function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

const facultySel = form.elements.faculty;
facultySel.innerHTML = '<option value="">Select faculty</option>' +
  FACULTIES.map((f) => `<option value="${f}">Faculty of ${f}</option>`).join('');

/* ------------------------------------------------------------------ state */

const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const DAY_SHORT = ['SUN', 'MON', 'TUES', 'WED', 'THURS', 'FRI', 'SAT'];
const title = (s) => s.charAt(0) + s.slice(1).toLowerCase();
const ordinal = (n) => {
  const v = n % 100;
  const suf = v >= 11 && v <= 13 ? 'TH' : ({ 1: 'ST', 2: 'ND', 3: 'RD' }[n % 10] || 'TH');
  return n + suf;
};
const cap = (s) => s.trim().replace(/\s+/g, ' ').replace(/\b([a-z])/g, (m) => m.toUpperCase());

function dateParts(value) {
  const d = value ? new Date(value + 'T00:00:00') : null;
  if (!d || isNaN(d)) {
    return { long: 'DATE TBA', weekday: 'DATE', wk: 'DATE', ord: 'TBA', month: '', year: '', monAbbr: '', short: 'Date to be announced', prose: 'a date to be announced', dots: 'TBA' };
  }
  const day = d.getDate(), m = d.getMonth(), y = d.getFullYear(), w = d.getDay();
  return {
    long: `${day} ${MONTHS[m]}, ${y}`,
    weekday: DAYS[w],
    wk: DAY_SHORT[w],
    ord: ordinal(day),
    month: MONTHS[m],
    year: y,
    monAbbr: MONTHS[m].slice(0, 3) + '.',
    short: `${title(DAYS[w]).slice(0, 3)}, ${ordinal(day).toLowerCase()} ${title(MONTHS[m])} ${y}`,
    prose: `${title(DAYS[w])}, ${day} ${title(MONTHS[m])} ${y}`,
    dots: `${String(day).padStart(2, '0')}.${String(m + 1).padStart(2, '0')}.${y}`,
  };
}

function timeParts(value) {
  if (!value) return { short: '10AM', long: '10:00AM', lower: '10:00am' };
  let [h, mi] = value.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  const mm = String(mi).padStart(2, '0');
  return { short: mi ? `${h}:${mm}${ap}` : `${h}${ap}`, long: `${h}:${mm}${ap}`, lower: `${h}:${mm}${ap.toLowerCase()}` };
}

function hashDigits(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  let out = '';
  for (let i = 0; i < 12; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    out += String(Math.abs(h) % 10);
  }
  return out;
}

function autoCredentials(ev, degree) {
  const deg = degree || 'B.Sc.';
  return ev === 'induction' ? `${deg} ${CONFIG.degreeSuffix}` : `${deg} (Hons)`;
}

function buildState(tpl) {
  const v = Object.fromEntries(new FormData(form));
  const ev = current.event;
  const surname = cap(v.surname || '') || 'Surname';
  const first = cap(v.firstName || '') || 'Firstname';
  const middle = cap(v.middleName || '');
  const department = cap((v.department || '').replace(/^department of\s+/i, '')) || 'Your Department';
  const degree = (v.degree || '').trim() || 'B.Sc.';
  const credentials = (v.credentials || '').trim() || autoCredentials(ev, degree);
  const faculty = v.faculty ? `FACULTY OF ${v.faculty.toUpperCase()}` : 'FACULTY OF TECHNOLOGY';
  const d = dateParts(v.date);
  const year = v.year || (d.year || new Date().getFullYear());
  const prefix = (v.prefix || '').trim();

  return {
    event: ev,
    prefixUpper: prefix.toUpperCase(),
    surnameUpper: surname.toUpperCase(),
    firstUpper: first.toUpperCase(),
    middleUpper: middle.toUpperCase(),
    displayName: [first, middle ? middle[0] + '.' : '', surname].filter(Boolean).join(' '),
    signature: `${first} ${surname[0]}.`,
    department,
    departmentUpper: department.toUpperCase(),
    deptLine: `DEPARTMENT OF ${department.toUpperCase()}`,
    facultyLine: faculty,
    degree,
    classOfDegree: v.classOfDegree || '',
    classShort: ({ 'First Class Honours': '1ST CLASS', 'Second Class Honours (Upper Division)': '2:1', 'Second Class Honours (Lower Division)': '2:2', 'Third Class Honours': '3RD CLASS', Pass: 'PASS' })[v.classOfDegree] || 'HONOURS',
    fullName: [first, middle, surname].filter(Boolean).join(' '),
    faculty: v.faculty || '',
    credentials,
    credentialsUpper: credentials.toUpperCase(),
    year,
    d,
    t: timeParts(v.time),
    venue: (v.venue || '').trim() || 'Venue to be announced',
    venueUpper: ((v.venue || '').trim() || 'Venue to be announced').toUpperCase(),
    quote: (v.quote || '').trim(),
    quoteRef: (v.quoteRef || '').trim(),
    uniUpper: CONFIG.university.toUpperCase(),
    barcode: hashDigits(surname + first + middle),
    photo,
    extras,
    cutout: photo.img ? photo.cutout : true,
    titleBehind: $('#titleBehind').checked,
    grayscale: $('#grayscale').checked,
    assets,
  };
}

/* ------------------------------------------------------------------ rendering */

const tplFor = (ev) => TEMPLATES.find((t) => t.id === current.template[ev]) || TEMPLATES.find((t) => t.event === ev);

let raf = 0;
function draw() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    const tpl = tplFor(current.event);
    render(ctx, tpl, buildState(tpl));
    scheduleThumbs();
  });
}

let thumbTimer = 0;
const scratch = document.createElement('canvas');
scratch.width = W; scratch.height = H;
function scheduleThumbs() {
  clearTimeout(thumbTimer);
  thumbTimer = setTimeout(drawThumbs, 350);
}
function drawThumbs() {
  const sctx = scratch.getContext('2d');
  document.querySelectorAll('.design').forEach((btn) => {
    const tpl = TEMPLATES.find((t) => t.id === btn.dataset.id);
    const st = buildState(tpl);
    st.grayscale = tpl.grayscale; // thumbnails show each design's own look
    render(sctx, tpl, st);
    const c = btn.querySelector('canvas');
    c.getContext('2d').drawImage(scratch, 0, 0, c.width, c.height);
  });
}

function buildDesignPicker() {
  const box = $('#designs');
  box.innerHTML = '';
  for (const tpl of TEMPLATES.filter((t) => t.event === current.event)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'design';
    b.dataset.id = tpl.id;
    b.setAttribute('aria-pressed', String(tpl.id === tplFor(current.event).id));
    b.innerHTML = `<canvas width="216" height="270"></canvas><span>${tpl.name}</span>`;
    b.addEventListener('click', () => selectTemplate(tpl.id));
    box.appendChild(b);
  }
}

function selectTemplate(id) {
  current.template[current.event] = id;
  const tpl = tplFor(current.event);
  document.querySelectorAll('.design').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
  if (!grayscaleTouched) $('#grayscale').checked = !!tpl.grayscale;
  $('#extrasBox').hidden = !tpl.usesExtras;
  $('#quoteBox').hidden = tpl.id !== 'induction-engineer';
  save();
  draw();
}

/* ------------------------------------------------------------------ event switching */

function applyEvent(ev, { initial = false } = {}) {
  if (!initial) {
    // remember this event's own fields before switching
    for (const k of perEventFields) eventFields[current.event][k] = form.elements[k].value;
  }
  current.event = ev;
  const saved = eventFields[ev] || {};
  const def = CONFIG.events[ev];
  for (const k of perEventFields) {
    form.elements[k].value = saved[k] ?? def[k] ?? '';
  }
  document.querySelectorAll('.conv-only').forEach((el) => (el.hidden = ev !== 'convocation'));
  $('#departments').innerHTML = (ev === 'induction' || form.elements.faculty.value === 'Technology' ? ENGINEERING_DEPTS : [])
    .map((d) => `<option value="${d}">`).join('');
  form.elements.credentials.placeholder = autoCredentials(ev, form.elements.degree.value.trim());
  document.querySelector(`input[name=event][value=${ev}]`).checked = true;
  buildDesignPicker();
  selectTemplate(tplFor(ev).id);
}

/* ------------------------------------------------------------------ persistence */

function save() {
  const data = Object.fromEntries(new FormData(form));
  for (const k of perEventFields) eventFields[current.event][k] = form.elements[k].value;
  localStorage.setItem(STORE, JSON.stringify({ data, eventFields, current }));
}

function restore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (!raw) return false;
    for (const [k, v] of Object.entries(raw.data || {})) if (form.elements[k] && k !== 'event') form.elements[k].value = v;
    eventFields = { convocation: {}, induction: {}, ...raw.eventFields };
    current = { ...current, ...raw.current, template: { ...(raw.current?.template || {}) } };
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ photo */

function detectCutout(img) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0, 64, 64);
  const px = x.getImageData(0, 0, 64, 64).data;
  let clear = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] < 200) clear++;
  return clear / (64 * 64) > 0.05;
}

// photo.originalSrc = the uploaded photo, photo.cutoutSrc = the same photo with the
// background removed (kept so the user can switch back and forth without re-running).
const faceCache = new Map();
async function setPhoto(src, { force = false } = {}) {
  const img = await loadImage(src);
  photo.img = img;
  photo.cutout = detectCutout(img);
  photo.face = faceCache.get(src) || null;
  photo.zoom = 1; photo.dx = 0; photo.dy = 0;
  $('#zoom').value = 1;
  if (!titleBehindTouched || force) $('#titleBehind').checked = photo.cutout;
  updateBgButtons();
  draw();
  if (!faceCache.has(src)) {
    const hint = $('.hint');
    hint.textContent = 'Finding your face to position the photo…';
    const face = await detectFace(img);
    faceCache.set(src, face);
    hint.textContent = face
      ? 'Photo positioned around your face. Drag to move it, scroll or pinch to zoom.'
      : 'Drag the photo to move it. Scroll or pinch to zoom.';
    if (photo.img === img) {
      photo.face = face;
      draw();
    }
  }
}

function updateBgButtons() {
  const remove = $('#removeBg');
  const restore = $('#restoreBg');
  const status = $('#bgStatus');
  const showingRemoved = photo.img && photo.cutout && photo.cutoutSrc && photo.img.src === photo.cutoutSrc;
  restore.hidden = !showingRemoved;
  remove.hidden = !!showingRemoved;
  remove.disabled = !photo.img || photo.cutout;
  if (showingRemoved) status.textContent = 'Background removed.';
  else if (photo.img && photo.cutout) status.textContent = 'Cut-out photo detected.';
  else status.textContent = '';
}

$('#photo').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  photo.file = file;
  if (photo.originalSrc) URL.revokeObjectURL(photo.originalSrc);
  if (photo.cutoutSrc) URL.revokeObjectURL(photo.cutoutSrc);
  photo.originalSrc = URL.createObjectURL(file);
  photo.cutoutSrc = null;
  e.target.closest('.upload').classList.add('has-file');
  e.target.nextElementSibling.textContent = file.name;
  try {
    await setPhoto(photo.originalSrc);
  } catch {
    photo.img = null; photo.file = null; photo.originalSrc = null;
    e.target.nextElementSibling.textContent = 'Upload photo';
    e.target.closest('.upload').classList.remove('has-file');
    $('#bgStatus').textContent = "That file couldn't be opened as a picture. Try a JPG or PNG.";
    updateBgButtons();
    draw();
  }
});

let bgLib = null;
$('#removeBg').addEventListener('click', async () => {
  if (!photo.file) return;
  if (photo.cutoutSrc) return setPhoto(photo.cutoutSrc, { force: true });
  const btn = $('#removeBg');
  const status = $('#bgStatus');
  btn.disabled = true;
  try {
    status.textContent = 'Loading the background remover (first time takes a while)…';
    bgLib ??= await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1/+esm');
    status.textContent = 'Removing background…';
    const blob = await bgLib.removeBackground(photo.file, {
      progress: (key, cur, total) => {
        if (key.startsWith('fetch') && total) status.textContent = `Downloading model… ${Math.round((cur / total) * 100)}%`;
        else if (key.startsWith('compute')) status.textContent = 'Removing background…';
      },
    });
    photo.cutoutSrc = URL.createObjectURL(blob);
    await setPhoto(photo.cutoutSrc, { force: true });
  } catch (err) {
    console.error(err);
    btn.disabled = false;
    status.textContent = 'Could not remove the background here. Try remove.bg, then upload the PNG.';
  }
});

$('#restoreBg').addEventListener('click', () => {
  if (photo.originalSrc) setPhoto(photo.originalSrc, { force: true });
});

for (const i of [0, 1]) {
  $(`#extra${i}`).addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.closest('.upload').classList.add('has-file');
    extras[i] = await loadImage(URL.createObjectURL(file));
    draw();
  });
}

$('#zoom').addEventListener('input', (e) => { photo.zoom = Number(e.target.value); draw(); });
$('#resetPhoto').addEventListener('click', () => { photo.zoom = 1; photo.dx = 0; photo.dy = 0; $('#zoom').value = 1; draw(); });
$('#grayscale').addEventListener('change', () => { grayscaleTouched = true; draw(); });
$('#titleBehind').addEventListener('change', () => { titleBehindTouched = true; draw(); });

// drag + wheel + pinch on the preview
const pointers = new Map();
let pinchStart = null;
const toCanvas = () => W / stage.getBoundingClientRect().width;
stage.addEventListener('pointerdown', (e) => {
  stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinchStart = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: photo.zoom };
  }
});
stage.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2 && pinchStart) {
    const [a, b] = [...pointers.values()];
    setZoom(pinchStart.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / pinchStart.dist));
  } else if (pointers.size === 1) {
    const k = toCanvas();
    photo.dx += (e.clientX - prev.x) * k;
    photo.dy += (e.clientY - prev.y) * k;
    draw();
  }
});
const endPointer = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchStart = null; };
stage.addEventListener('pointerup', endPointer);
stage.addEventListener('pointercancel', endPointer);
stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  setZoom(photo.zoom * (e.deltaY < 0 ? 1.05 : 1 / 1.05));
}, { passive: false });
function setZoom(z) {
  photo.zoom = Math.min(2.5, Math.max(0.4, z));
  $('#zoom').value = photo.zoom;
  draw();
}

/* ------------------------------------------------------------------ form events */

form.addEventListener('input', (e) => {
  if (e.target.classList.contains('invalid') && e.target.value.trim()) e.target.classList.remove('invalid');
  if (e.target.name === 'degree') form.elements.credentials.placeholder = autoCredentials(current.event, e.target.value.trim());
  if (e.target.name === 'faculty') applyDeptList();
  save();
  draw();
});
form.addEventListener('change', () => { save(); draw(); });
form.addEventListener('submit', (e) => e.preventDefault());

function applyDeptList() {
  $('#departments').innerHTML = (current.event === 'induction' || form.elements.faculty.value === 'Technology' ? ENGINEERING_DEPTS : [])
    .map((d) => `<option value="${d}">`).join('');
}

document.querySelectorAll('input[name=event]').forEach((r) =>
  r.addEventListener('change', () => { applyEvent(r.value); save(); }));

/* ------------------------------------------------------------------ export */

function validate() {
  const missing = [];
  for (const name of ['surname', 'firstName', 'department']) {
    const el = form.elements[name];
    if (!el.value.trim()) { el.classList.add('invalid'); missing.push(el); }
  }
  const msg = $('#formError');
  if (missing.length) {
    msg.textContent = 'Please fill in your surname, first name and department first.';
    missing[0].focus();
    return false;
  }
  if (!photo.img) {
    msg.textContent = 'Please upload your photo first.';
    $('#photo').focus();
    return false;
  }
  msg.textContent = '';
  return true;
}

function fileName() {
  const v = Object.fromEntries(new FormData(form));
  const slug = [v.surname, v.firstName].join('-').toLowerCase().replace(/[^a-z0-9-]+/g, '');
  return `oau-${current.event}-${slug || 'flyer'}.png`;
}

function toBlob() {
  const tpl = tplFor(current.event);
  render(ctx, tpl, buildState(tpl));
  return new Promise((res) => stage.toBlob(res, 'image/png'));
}

$('#download').addEventListener('click', async () => {
  if (!validate()) return;
  const blob = await toBlob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});

const shareBtn = $('#share');
if (navigator.canShare && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] })) {
  shareBtn.hidden = false;
  shareBtn.addEventListener('click', async () => {
    if (!validate()) return;
    const blob = await toBlob();
    try {
      await navigator.share({ files: [new File([blob], fileName(), { type: 'image/png' })] });
    } catch { /* cancelled */ }
  });
}

/* ------------------------------------------------------------------ boot */

async function boot() {
  const restored = restore();
  const [oau, nse] = await Promise.all([loadImage('assets/oau-logo.png'), loadImage('assets/nse-logo.png')]);
  assets.oau = oau; assets.nse = nse;
  const fonts = ['400 20px "Poppins"', '500 20px "Poppins"', '600 20px "Poppins"', '700 20px "Poppins"', '800 20px "Poppins"',
    'italic 600 20px "Poppins"', '20px "Rubik Dirt"', '500 20px "Oswald"', '600 20px "Oswald"', '700 20px "Oswald"', '20px "Anton"',
    '400 20px "Playfair Display"', '500 20px "Playfair Display"', '700 20px "Playfair Display"', '400 20px "Bodoni Moda"',
    '700 20px "Bodoni Moda"', '20px "Great Vibes"', '20px "Archivo Black"', '20px "Space Mono"', '20px "UnifrakturMaguntia"', 'italic 400 20px "Playfair Display"'];
  await Promise.race([Promise.allSettled(fonts.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 4000))]);
  applyEvent(restored ? current.event : 'convocation', { initial: true });
  if (!form.elements.year.value) form.elements.year.value = new Date().getFullYear();
  draw();
}
boot();
