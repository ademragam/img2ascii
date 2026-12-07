import { RAMPS, fitGrid, toAscii, toBraille, toSprite } from './convert.mjs';

const $ = (id) => document.getElementById(id);
const workbench = $('workbench');
const image = $('image');
const mode = $('mode');
const width = $('width');
const charset = $('charset');
const custom = $('custom');
const contrast = $('contrast');
const brightness = $('brightness');
const color = $('color');
const invert = $('invert');
const dither = $('dither');
const ascii = $('ascii');
const sprite = $('sprite');
const original = $('original');
const stage = $('output-stage');
const status = $('status');
const copy = $('copy');
const exports = [...document.querySelectorAll('[data-export]')];
const work = document.createElement('canvas');
const pixels = work.getContext('2d', { willReadFrequently: true });
const meter = document.createElement('canvas').getContext('2d');
const monoFont = getComputedStyle(ascii).fontFamily;
meter.font = `100px ${monoFont}`;
const cellWidth = meter.measureText('M').width / 100;
const lineHeight = 1.2;
const SCREEN = '#141210';
const SCREEN_INK = '#e6dfd3';
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'];

// Settings survive a refresh in localStorage; the last image in IndexedDB.
const SETTINGS_KEY = 'img2ascii:settings';
const DEFAULTS = {
  mode: 'ascii', asciiWidth: 88, spriteWidth: 48, charset: 'standard', custom: ' .oO@',
  contrast: 1.25, brightness: 0, color: false, invert: false, dither: false,
};
let settings = { ...DEFAULTS };
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY)) ?? {}); } catch {}

let bitmap;
let sourceName;
let loading = 0;
let result;

function openStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('img2ascii', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function store(action, value) {
  try {
    const db = await openStore();
    return await new Promise((resolve, reject) => {
      const files = db.transaction('files', action === 'get' ? 'readonly' : 'readwrite').objectStore('files');
      const request = action === 'get' ? files.get('last') : action === 'put' ? files.put(value, 'last') : files.delete('last');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return undefined;
  }
}

function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {}
}

function applySettings() {
  mode.value = settings.mode;
  width.max = settings.mode === 'sprite' ? 64 : 200;
  width.value = settings.mode === 'sprite' ? settings.spriteWidth : settings.asciiWidth;
  charset.value = settings.charset;
  custom.value = settings.custom;
  contrast.value = settings.contrast;
  brightness.value = settings.brightness;
  color.checked = settings.color;
  invert.checked = settings.invert;
  dither.checked = settings.dither;
}

function readSettings() {
  settings.mode = mode.value;
  settings[mode.value === 'sprite' ? 'spriteWidth' : 'asciiWidth'] = Number(width.value);
  settings.charset = charset.value;
  settings.custom = custom.value;
  settings.contrast = Number(contrast.value);
  settings.brightness = Number(brightness.value);
  settings.color = color.checked;
  settings.invert = invert.checked;
  settings.dither = dither.checked;
  saveSettings();
}

function clearOutput() {
  result = undefined;
  ascii.hidden = sprite.hidden = true;
  copy.disabled = true;
  exports.forEach((button) => { button.disabled = true; });
  $('output-size').textContent = '';
}

function fitPreview() {
  if (!result || !stage.clientWidth) return;
  const style = getComputedStyle(stage);
  const availableWidth = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const availableHeight = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  if (result.kind === 'ascii') {
    ascii.style.fontSize = `${Math.min(availableWidth / (result.width * cellWidth), availableHeight / (result.height * lineHeight), 16)}px`;
  } else {
    const scale = Math.max(1, Math.floor(Math.min(availableWidth / sprite.width, availableHeight / sprite.height)));
    sprite.style.width = `${scale * sprite.width}px`;
    sprite.style.height = `${scale * sprite.height}px`;
  }
}

const escapeHtml = (text) => text.replace(/[&<>]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char]);

// Group neighbouring characters of the same (slightly rounded) color into one span.
function coloredHtml(lines, colors) {
  return lines.map((line, y) => {
    let html = '';
    let run = '';
    let current;
    [...line].forEach((char, x) => {
      const [r, g, b] = colors[y][x].map((value) => Math.min(255, Math.round(value / 8) * 8));
      const next = `rgb(${r} ${g} ${b})`;
      if (next !== current && run) {
        html += `<span style="color:${current}">${escapeHtml(run)}</span>`;
        run = '';
      }
      current = next;
      run += char;
    });
    if (run) html += `<span style="color:${current}">${escapeHtml(run)}</span>`;
    return html;
  }).join('\n');
}

function cellColors(rgba, sampleWidth, columns, rows, stepX, stepY) {
  return Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, column) => {
    const sum = [0, 0, 0];
    let count = 0;
    for (let dy = 0; dy < stepY; dy++) {
      for (let dx = 0; dx < stepX; dx++) {
        const i = ((row * stepY + dy) * sampleWidth + column * stepX + dx) * 4;
        if (i >= rgba.length) continue;
        sum[0] += rgba[i]; sum[1] += rgba[i + 1]; sum[2] += rgba[i + 2];
        count++;
      }
    }
    return sum.map((value) => (count ? value / count : 0));
  }));
}

function sample(columns, rows) {
  work.width = columns;
  work.height = rows;
  pixels.imageSmoothingQuality = 'high';
  pixels.clearRect(0, 0, columns, rows);
  pixels.drawImage(bitmap, 0, 0, columns, rows);
  return pixels.getImageData(0, 0, columns, rows).data;
}

function render() {
  readSettings();
  const isAscii = mode.value === 'ascii';
  const isBraille = isAscii && charset.value === 'braille';
  $('ascii-controls').hidden = !isAscii;
  $('custom-field').hidden = charset.value !== 'custom';
  copy.hidden = !isAscii;
  exports.forEach((button) => {
    const format = button.dataset.export;
    button.hidden = isAscii ? format === 'json' : format === 'txt' || format === 'html';
  });
  $('width-value').value = width.value;
  $('contrast-value').value = Number(contrast.value).toFixed(2);
  const light = Number(brightness.value);
  $('brightness-value').value = light > 0 ? `+${light.toFixed(2)}` : light.toFixed(2);
  clearOutput();
  if (!bitmap) return;

  if (isAscii) {
    const [columns, rows] = fitGrid(bitmap.width, bitmap.height, Number(width.value), 200, lineHeight / cellWidth);
    const stepX = isBraille ? 2 : 1;
    const stepY = isBraille ? 4 : 1;
    const rgba = sample(columns * stepX, rows * stepY);
    const options = {
      contrast: Number(contrast.value), brightness: light, invert: invert.checked, dither: dither.checked,
    };
    const ramp = charset.value === 'custom' ? custom.value : RAMPS[charset.value] ?? RAMPS.standard;
    const text = isBraille ? toBraille(rgba, columns * 2, rows * 4, options) : toAscii(rgba, columns, rows, { ...options, ramp });
    const lines = text.split('\n');
    const colors = color.checked ? cellColors(rgba, columns * stepX, columns, rows, stepX, stepY) : undefined;
    if (colors) ascii.innerHTML = coloredHtml(lines, colors);
    else ascii.textContent = text;
    ascii.classList.toggle('colored', Boolean(colors));
    ascii.hidden = false;
    result = {
      kind: 'ascii', width: columns, height: rows, lines, colors,
      text: lines.map((line) => line.trimEnd()).join('\n') + '\n',
    };
    status.textContent = `${sourceName} · ${columns} columns, ${rows} rows`;
  } else {
    const [columns, rows] = fitGrid(bitmap.width, bitmap.height, Math.min(Number(width.value), bitmap.width), Math.min(64, bitmap.height));
    try {
      result = { kind: 'sprite', ...toSprite(sample(columns, rows), columns, rows) };
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    sprite.width = result.width;
    sprite.height = result.height;
    const context = sprite.getContext('2d');
    context.clearRect(0, 0, sprite.width, sprite.height);
    result.sprite.forEach((row, y) => [...row].forEach((key, x) => {
      if (key === '.') return;
      context.fillStyle = result.palette[key];
      context.fillRect(x, y, 1, 1);
    }));
    sprite.hidden = false;
    status.textContent = `${sourceName} · ${result.width} × ${result.height} pixels, ${Object.keys(result.palette).length} colors`;
  }

  $('output-size').textContent = `${result.width} × ${result.height}`;
  copy.disabled = !isAscii;
  exports.forEach((button) => { button.disabled = false; });
  fitPreview();
}

async function openImage(name, getBlob, { remember = true } = {}) {
  const request = ++loading;
  setPreviewOpen(true);
  bitmap?.close();
  bitmap = undefined;
  original.hidden = true;
  $('source-size').textContent = '';
  clearOutput();
  status.textContent = 'Loading image …';
  try {
    const blob = await getBlob();
    if (!TYPES.includes(blob.type)) throw new Error('Choose a PNG, JPEG, WebP, GIF or AVIF image.');
    if (blob.size > 20 * 1024 * 1024) throw new Error('Choose an image of 20 MB or less.');
    if (request !== loading) return;
    const decoded = await createImageBitmap(blob);
    if (request !== loading) {
      decoded.close();
      return;
    }
    if (decoded.width * decoded.height > 32_000_000) {
      decoded.close();
      throw new Error('Choose an image of 32 megapixels or less.');
    }
    bitmap = decoded;
    sourceName = name;
    const scale = Math.min(1, 700 / Math.max(bitmap.width, bitmap.height));
    original.width = Math.max(1, Math.round(bitmap.width * scale));
    original.height = Math.max(1, Math.round(bitmap.height * scale));
    original.getContext('2d').drawImage(bitmap, 0, 0, original.width, original.height);
    original.hidden = false;
    $('source-size').textContent = `${bitmap.width} × ${bitmap.height}`;
    render();
    if (remember) store('put', { name, blob });
  } catch (error) {
    if (request !== loading) return;
    status.textContent = error instanceof DOMException ? 'This image could not be opened. Try another file.' : error.message;
  }
}

function loadDemo() {
  image.value = '';
  store('delete');
  return openImage('Moon mosaic (NASA)', async () => {
    const response = await fetch('assets/moon.jpg');
    if (!response.ok) throw new Error('The sample image could not be loaded. Open your own image instead.');
    return response.blob();
  }, { remember: false });
}

function openFile(file, name) {
  if (file) openImage(name ?? (file.name || 'Pasted image'), () => file);
}

function save(content, filename, type = 'text/plain') {
  const anchor = document.createElement('a');
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const baseName = () => (sourceName ?? 'image').replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'image';

function asciiCanvas() {
  const fontSize = 28;
  const context = document.createElement('canvas').getContext('2d');
  context.font = `${fontSize}px ${monoFont}`;
  const cell = context.measureText('M').width;
  const line = Math.round(fontSize * lineHeight);
  const padding = fontSize;
  const canvas = context.canvas;
  canvas.width = Math.ceil(result.width * cell + padding * 2);
  canvas.height = result.height * line + padding * 2;
  context.fillStyle = SCREEN;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.font = `${fontSize}px ${monoFont}`;
  context.textBaseline = 'top';
  result.lines.forEach((text, y) => [...text].forEach((char, x) => {
    if (char === ' ') return;
    const [r, g, b] = result.colors?.[y][x] ?? [];
    context.fillStyle = result.colors ? `rgb(${r} ${g} ${b})` : SCREEN_INK;
    context.fillText(char, padding + x * cell, padding + y * line);
  }));
  return canvas;
}

function asciiHtml() {
  const body = result.colors ? coloredHtml(result.lines, result.colors) : escapeHtml(result.lines.join('\n'));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(baseName())} · ASCII art</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: ${SCREEN}; color: ${SCREEN_INK}; }
  pre { margin: 24px; font: 10px/1.2 ui-monospace, Menlo, Consolas, monospace; }
</style>
</head>
<body>
<pre>${body}</pre>
<!-- Made with img2ascii: https://github.com/ademragam/img2ascii -->
</body>
</html>
`;
}

function spritePng() {
  const scale = Math.max(1, Math.floor(512 / Math.max(result.width, result.height)));
  const canvas = document.createElement('canvas');
  canvas.width = result.width * scale;
  canvas.height = result.height * scale;
  const context = canvas.getContext('2d');
  context.imageSmoothingEnabled = false;
  context.drawImage(sprite, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function exportResult(format) {
  const name = baseName();
  if (format === 'txt') save(result.text, `${name}-ascii.txt`);
  if (format === 'html') save(asciiHtml(), `${name}-ascii.html`, 'text/html');
  if (format === 'json') {
    save(`${JSON.stringify({ width: result.width, height: result.height, palette: result.palette, pixels: result.sprite }, null, 2)}\n`,
      `${name}-sprite.json`, 'application/json');
  }
  if (format === 'png') {
    const canvas = result.kind === 'ascii' ? asciiCanvas() : spritePng();
    canvas.toBlob((blob) => save(blob, `${name}-${result.kind}.png`), 'image/png');
  }
}

image.addEventListener('change', () => openFile(image.files[0]));
$('demo').addEventListener('click', loadDemo);

const previewWindow = $('preview-window');
const previewBar = $('preview-bar');
const comparison = $('comparison');
const source = $('source');
const previewDialog = $('preview-dialog');
const closePreview = $('close-preview');
const openPreview = $('open-preview');
const toggleOriginal = $('toggle-original');
const enlargePreview = $('enlarge-preview');

function setPreviewOpen(open) {
  previewBar.hidden = comparison.hidden = !open;
  openPreview.hidden = open;
}

closePreview.addEventListener('click', () => {
  if (previewDialog.open) {
    previewDialog.close();
    return;
  }
  setPreviewOpen(false);
  openPreview.focus();
});
openPreview.addEventListener('click', () => {
  setPreviewOpen(true);
  closePreview.focus();
});
toggleOriginal.addEventListener('click', () => {
  source.hidden = !source.hidden;
  toggleOriginal.setAttribute('aria-pressed', String(source.hidden));
  toggleOriginal.title = source.hidden ? 'Show original image' : 'Hide original image';
});
enlargePreview.addEventListener('click', () => {
  if (previewDialog.open) {
    previewDialog.close();
    return;
  }
  previewDialog.append(previewWindow);
  previewDialog.showModal();
  enlargePreview.setAttribute('aria-pressed', 'true');
  enlargePreview.title = 'Restore preview';
  enlargePreview.focus();
});
previewDialog.addEventListener('close', () => {
  previewDialog.before(previewWindow);
  enlargePreview.setAttribute('aria-pressed', 'false');
  enlargePreview.title = 'Enlarge preview';
  enlargePreview.focus();
});

mode.addEventListener('change', () => {
  settings.mode = mode.value;
  applySettings();
  render();
});
[width, contrast, brightness, custom].forEach((input) => input.addEventListener('input', render));
[charset, color, invert, dither].forEach((input) => input.addEventListener('change', render));
$('reset').addEventListener('click', () => {
  settings = { ...DEFAULTS, mode: mode.value };
  applySettings();
  render();
  status.textContent = 'Settings reset.';
});
new ResizeObserver(fitPreview).observe(stage);
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(result.text);
    status.textContent = 'ASCII text copied.';
  } catch {
    status.textContent = 'Copying is not available here. Download the text instead.';
  }
});
exports.forEach((button) => button.addEventListener('click', () => exportResult(button.dataset.export)));

// Drop anywhere on the page, or paste with Ctrl/Cmd + V.
let dragDepth = 0;
addEventListener('dragenter', (event) => {
  if (!event.dataTransfer?.types.includes('Files')) return;
  dragDepth++;
  workbench.classList.add('dragging');
});
addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) workbench.classList.remove('dragging');
});
addEventListener('dragover', (event) => event.preventDefault());
addEventListener('drop', (event) => {
  event.preventDefault();
  dragDepth = 0;
  workbench.classList.remove('dragging');
  openFile(event.dataTransfer?.files[0]);
});
addEventListener('paste', (event) => {
  const item = [...(event.clipboardData?.items ?? [])].find((entry) => entry.type.startsWith('image/'));
  if (!item) return;
  event.preventDefault();
  openFile(item.getAsFile(), 'Pasted image');
});

applySettings();
// Fall back to the sample if browser storage is slow or blocked.
Promise.race([store('get'), new Promise((resolve) => { setTimeout(resolve, 1500); })]).then((saved) => {
  if (saved?.blob) openImage(saved.name, async () => saved.blob, { remember: false });
  else loadDemo();
});
