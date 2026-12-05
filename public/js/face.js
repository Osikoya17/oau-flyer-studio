// Finds the main face in a photo so templates can keep it clear of titles and text.
// Returns { cx, cy, h } in the image's own pixels (centre and height of the face box), or null.
// Uses the browser's built-in FaceDetector where it exists, otherwise MediaPipe (loaded on demand).

const MP_VERSION = '0.10.14';
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;
const MP_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';

let mpDetector = null;

async function loadMediaPipe() {
  const { FaceDetector, FilesetResolver } = await import(`${MP_BASE}/vision_bundle.mjs`);
  const fileset = await FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
  return FaceDetector.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MP_MODEL, delegate: 'CPU' },
    runningMode: 'IMAGE',
    minDetectionConfidence: 0.45,
  });
}

// Draw (part of) the image onto a grey canvas, so cut-outs with transparent backgrounds work too.
function toCanvas(img, sx, sy, sw, sh, max = 1024) {
  const k = Math.min(1, max / Math.max(sw, sh));
  const c = document.createElement('canvas');
  c.width = Math.round(sw * k);
  c.height = Math.round(sh * k);
  const x = c.getContext('2d');
  x.fillStyle = '#808080';
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return { canvas: c, k, sx, sy };
}

function largest(boxes) {
  return boxes.sort((a, b) => b.width * b.height - a.width * a.height)[0] || null;
}

function mpDetect(canvas) {
  const res = mpDetector.detect(canvas);
  return largest((res.detections || []).map((d) => ({
    x: d.boundingBox.originX, y: d.boundingBox.originY, width: d.boundingBox.width, height: d.boundingBox.height,
  })));
}

const back = (box, view) => ({
  cx: view.sx + (box.x + box.width / 2) / view.k,
  cy: view.sy + (box.y + box.height / 2) / view.k,
  h: box.height / view.k,
});

export async function detectFace(img) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const full = toCanvas(img, 0, 0, iw, ih);

  if ('FaceDetector' in window) {
    try {
      const fd = new window.FaceDetector({ fastMode: false, maxDetectedFaces: 5 });
      const faces = await fd.detect(full.canvas);
      const b = largest(faces.map((f) => f.boundingBox));
      if (b) return back(b, full);
    } catch { /* fall through to MediaPipe */ }
  }

  try {
    mpDetector ??= await loadMediaPipe();
    let b = mpDetect(full.canvas);
    if (b) return back(b, full);
    // Small faces (full-length shots): look again in the upper middle of the photo, enlarged.
    const cw = Math.min(iw, ih * 0.6);
    const crop = toCanvas(img, (iw - cw) / 2, 0, cw, Math.min(ih, cw * 1.2), 1024);
    b = mpDetect(crop.canvas);
    if (b) return back(b, crop);
  } catch (err) {
    console.warn('Face detection unavailable', err);
  }
  return null;
}
