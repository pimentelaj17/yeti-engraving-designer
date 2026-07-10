const canvas = document.getElementById('tumbler');
const ctx = canvas.getContext('2d');

// ---- Design state ----
const state = {
  mode: 'text',
  text: 'Adventure Awaits',
  font: 'F2 - Great Vibes', // label shown to the engraver in the email
  fontCss: 'Great Vibes', // actual web font used to render the preview
  fontSize: 44,
  orientation: 'horizontal',
  curve: 40,
  rotation: 0,
  color: '#e9e9ec',
  tumblerColor: '#8a8d93',
  align: 'center',
  scale: 100,
  image: null, // HTMLImageElement once uploaded
  pos: { x: 260, y: 410 }, // anchor point in canvas coords
};

// YETI 20oz Rambler silhouette geometry (canvas is 520x720)
const geo = {
  cx: 260,
  bodyTop: 150,
  bodyBottom: 665,
  topHalf: 152, // half width at top of body
  bottomHalf: 116, // half width at bottom of body
  lidTop: 92,
};

// ---- Tumbler drawing ----
function bodyPath() {
  const p = new Path2D();
  const { cx, bodyTop, bodyBottom, topHalf, bottomHalf } = geo;
  p.moveTo(cx - topHalf, bodyTop);
  p.lineTo(cx + topHalf, bodyTop);
  p.lineTo(cx + bottomHalf, bodyBottom);
  // rounded bottom
  p.quadraticCurveTo(cx + bottomHalf, bodyBottom + 24, cx, bodyBottom + 24);
  p.quadraticCurveTo(cx - bottomHalf, bodyBottom + 24, cx - bottomHalf, bodyBottom);
  p.closePath();
  return p;
}

function drawTumbler() {
  const { cx, bodyTop, bodyBottom, topHalf, lidTop } = geo;

  // Lid (MagSlider style cap)
  ctx.save();
  const lidGrad = ctx.createLinearGradient(cx - topHalf, 0, cx + topHalf, 0);
  lidGrad.addColorStop(0, '#2c2f34');
  lidGrad.addColorStop(0.5, '#4a4e55');
  lidGrad.addColorStop(1, '#2c2f34');
  ctx.fillStyle = lidGrad;
  roundedRect(ctx, cx - topHalf - 6, lidTop, (topHalf + 6) * 2, bodyTop - lidTop + 6, 16);
  ctx.fill();
  ctx.restore();

  // Body with metallic sheen based on chosen color
  const body = bodyPath();
  const base = state.tumblerColor;
  const grad = ctx.createLinearGradient(cx - topHalf, 0, cx + topHalf, 0);
  grad.addColorStop(0, shade(base, -0.35));
  grad.addColorStop(0.28, shade(base, 0.18));
  grad.addColorStop(0.5, shade(base, 0.32));
  grad.addColorStop(0.72, shade(base, 0.18));
  grad.addColorStop(1, shade(base, -0.35));
  ctx.fillStyle = grad;
  ctx.fill(body);

  // top rim highlight
  ctx.save();
  ctx.clip(body);
  const rim = ctx.createLinearGradient(0, bodyTop, 0, bodyTop + 40);
  rim.addColorStop(0, 'rgba(255,255,255,0.35)');
  rim.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, bodyTop, canvas.width, 40);
  // bottom shadow
  const bot = ctx.createLinearGradient(0, bodyBottom - 50, 0, bodyBottom + 24);
  bot.addColorStop(0, 'rgba(0,0,0,0)');
  bot.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = bot;
  ctx.fillRect(0, bodyBottom - 50, canvas.width, 74);
  ctx.restore();

  // outline
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.stroke(body);
}

// ---- Art drawing ----
function drawArt() {
  const body = bodyPath();
  ctx.save();
  ctx.clip(body); // keep art on the tumbler surface
  ctx.translate(state.pos.x, state.pos.y);
  ctx.rotate((state.rotation * Math.PI) / 180);

  if (state.mode === 'image' && state.image) {
    const maxW = 220 * (state.scale / 100);
    const ratio = state.image.height / state.image.width || 1;
    const w = maxW;
    const h = maxW * ratio;
    ctx.globalAlpha = 0.96;
    ctx.drawImage(state.image, -w / 2, -h / 2, w, h);
  } else if (state.mode === 'text') {
    drawText();
  }
  ctx.restore();
}

function drawText() {
  const text = state.text || '';
  ctx.fillStyle = state.color;
  ctx.font = `${state.fontSize}px "${state.fontCss}"`;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 2;

  if (state.orientation === 'vertical') {
    ctx.textAlign = 'center';
    const chars = text.replace(/\n/g, '').split('');
    const lh = state.fontSize * 1.02;
    const startY = -((chars.length - 1) * lh) / 2;
    chars.forEach((ch, i) => ctx.fillText(ch, 0, startY + i * lh));
    return;
  }

  if (state.orientation === 'curve-up' || state.orientation === 'curve-down') {
    drawCurvedText(text.replace(/\n/g, ' '));
    return;
  }

  // horizontal, supports multiple lines
  ctx.textAlign = state.align;
  const lines = text.split('\n');
  const lh = state.fontSize * 1.15;
  const startY = -((lines.length - 1) * lh) / 2;
  lines.forEach((line, i) => ctx.fillText(line, 0, startY + i * lh));
}

function drawCurvedText(text) {
  const up = state.orientation === 'curve-up';
  const radius = 260 - state.curve * 1.8; // smaller radius = tighter arch
  ctx.textAlign = 'center';
  const chars = text.split('');
  // approximate angular width per character
  const totalWidth = ctx.measureText(text).width;
  const arc = totalWidth / radius; // radians spanned
  let angle = -arc / 2;
  chars.forEach((ch) => {
    const w = ctx.measureText(ch).width;
    const step = w / radius;
    angle += step / 2;
    ctx.save();
    if (up) {
      ctx.rotate(angle);
      ctx.translate(0, -radius);
      ctx.fillText(ch, 0, 0);
    } else {
      ctx.rotate(-angle);
      ctx.translate(0, radius);
      ctx.rotate(Math.PI);
      ctx.fillText(ch, 0, 0);
    }
    ctx.restore();
    angle += step / 2;
  });
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawTumbler();
  drawArt();
}

// ---- Helpers ----
function roundedRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function shade(hex, amt) {
  const c = hex.replace('#', '');
  let r = parseInt(c.substring(0, 2), 16);
  let g = parseInt(c.substring(2, 4), 16);
  let b = parseInt(c.substring(4, 6), 16);
  const adj = (v) => Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v : 255 - v) * amt)));
  r = adj(r); g = adj(g); b = adj(b);
  return `rgb(${r},${g},${b})`;
}

function ensureFontThenDraw() {
  const spec = `${state.fontSize}px "${state.fontCss}"`;
  if (document.fonts && document.fonts.load) {
    document.fonts.load(spec).then(draw).catch(draw);
  } else {
    draw();
  }
}

// ---- Wiring controls ----
const $ = (id) => document.getElementById(id);

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    state.mode = tab.dataset.mode;
    $('text-controls').hidden = state.mode !== 'text';
    $('image-controls').hidden = state.mode !== 'image';
    draw();
  });
});

$('text').addEventListener('input', (e) => { state.text = e.target.value; draw(); });
$('font').addEventListener('change', (e) => {
  state.font = e.target.value;
  state.fontCss = e.target.selectedOptions[0].dataset.css || e.target.value;
  ensureFontThenDraw();
});
$('fontSize').addEventListener('input', (e) => {
  state.fontSize = +e.target.value; $('fontSizeVal').textContent = e.target.value; ensureFontThenDraw();
});
$('orientation').addEventListener('change', (e) => {
  state.orientation = e.target.value;
  $('curve-row').style.display = e.target.value.startsWith('curve') ? '' : 'none';
  draw();
});
$('curve').addEventListener('input', (e) => { state.curve = +e.target.value; $('curveVal').textContent = e.target.value; draw(); });
$('rotation').addEventListener('input', (e) => { state.rotation = +e.target.value; $('rotationVal').textContent = e.target.value; draw(); });
$('color').addEventListener('input', (e) => { state.color = e.target.value; draw(); });
$('tumblerColor').addEventListener('change', (e) => { state.tumblerColor = e.target.value; draw(); });
$('scale').addEventListener('input', (e) => { state.scale = +e.target.value; $('scaleVal').textContent = e.target.value; draw(); });

$('imageFile').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => { state.image = img; state.mode = 'image'; draw(); };
    img.src = reader.result;
    state.artworkDataUrl = reader.result;
  };
  reader.readAsDataURL(file);
});

document.querySelectorAll('[data-align]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-align]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.align = btn.dataset.align;
    if (state.align === 'left') state.pos.x = geo.cx - 90;
    else if (state.align === 'right') state.pos.x = geo.cx + 90;
    else state.pos.x = geo.cx;
    draw();
  });
});

document.querySelector('[data-reset]').addEventListener('click', () => {
  state.pos = { x: 260, y: 410 };
  state.rotation = 0;
  $('rotation').value = 0; $('rotationVal').textContent = '0';
  draw();
});

// ---- Dragging on the canvas ----
let dragging = false;
function toCanvasCoords(evt) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return { x: (evt.clientX - rect.left) * scaleX, y: (evt.clientY - rect.top) * scaleY };
}
canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  canvas.setPointerCapture(e.pointerId);
  const p = toCanvasCoords(e);
  state.pos.x = p.x; state.pos.y = p.y;
  draw();
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const p = toCanvasCoords(e);
  // clamp roughly within body
  state.pos.x = Math.max(geo.cx - geo.topHalf + 20, Math.min(geo.cx + geo.topHalf - 20, p.x));
  state.pos.y = Math.max(geo.bodyTop + 20, Math.min(geo.bodyBottom - 20, p.y));
  draw();
});
canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('pointercancel', () => { dragging = false; });

// ---- Submit ----
$('orderForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('submitBtn');
  const status = $('status');
  status.textContent = '';
  status.className = 'status';

  const name = $('custName').value.trim();
  const email = $('custEmail').value.trim();
  if (!name || !email) return;

  btn.disabled = true;
  btn.textContent = 'Sending...';

  const specs = {
    tumbler: 'YETI 20oz Rambler',
    mode: state.mode,
    text: state.mode === 'text' ? state.text : '(image upload)',
    font: state.mode === 'text' ? state.font : '',
    fontSize: state.mode === 'text' ? state.fontSize : '',
    orientation: state.mode === 'text' ? state.orientation : '',
    curve: state.orientation.startsWith('curve') ? state.curve : '',
    color: state.color,
    tumblerColor: $('tumblerColor').selectedOptions[0].textContent,
    align: state.mode === 'text' ? state.align : '',
    rotation: state.rotation,
    scale: state.mode === 'image' ? state.scale : '',
    posX: Math.round(((state.pos.x - (geo.cx - geo.topHalf)) / (geo.topHalf * 2)) * 100),
    posY: Math.round(((state.pos.y - geo.bodyTop) / (geo.bodyBottom - geo.bodyTop)) * 100),
  };

  try {
    const res = await fetch('/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        email,
        notes: $('notes').value.trim(),
        specs,
        previewImage: canvas.toDataURL('image/png'),
        artworkImage: state.mode === 'image' ? state.artworkDataUrl : null,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to send.');
    status.textContent = 'Design sent! We\u2019ll be in touch shortly. Thank you!';
    status.className = 'status ok';
    btn.textContent = 'Sent \u2713';
  } catch (err) {
    status.textContent = err.message || 'Something went wrong. Please try again.';
    status.className = 'status err';
    btn.disabled = false;
    btn.textContent = 'Send my design';
  }
});

// initial paint (after fonts are ready)
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(draw);
}
$('curve-row').style.display = 'none';
ensureFontThenDraw();
