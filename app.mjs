import { fitGrid, toAscii, toSprite } from './convert.mjs';

const $ = (id) => document.getElementById(id);
const image = $('image');
const mode = $('mode');
const width = $('width');
const contrast = $('contrast');
const ascii = $('ascii');
const sprite = $('sprite');
const original = $('original');
const stage = $('output-stage');
const status = $('status');
const copy = $('copy');
const download = $('download');
const palette = $('palette');
const work = document.createElement('canvas');
const pixels = work.getContext('2d', { willReadFrequently: true });
const meter = document.createElement('canvas').getContext('2d');
meter.font = `100px ${getComputedStyle(ascii).fontFamily}`;
const cellWidth = meter.measureText('M').width / 100;
const lineHeight = 1.2;

let bitmap;
let sourceName;
let loading = 0;
let result;
const widths = { ascii: 88, sprite: 48 };
const types = ['image/png', 'image/jpeg', 'image/webp'];

function clearOutput() {
  result = undefined;
  ascii.hidden = sprite.hidden = true;
  copy.disabled = download.disabled = palette.disabled = true;
  $('output-size').textContent = '';
}

function fitPreview() {
  if (!result) return;
  const style = getComputedStyle(stage);
  const availableWidth = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const availableHeight = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  if (mode.value === 'ascii') {
    ascii.style.fontSize = `${Math.min(availableWidth / (result.width * cellWidth), availableHeight / (result.height * lineHeight), 16)}px`;
  } else {
    const scale = Math.max(1, Math.floor(Math.min(availableWidth / sprite.width, availableHeight / sprite.height)));
    sprite.style.width = `${scale * sprite.width}px`;
    sprite.style.height = `${scale * sprite.height}px`;
  }
}

function render() {
  const isAscii = mode.value === 'ascii';
  $('ascii-controls').hidden = !isAscii;
  copy.hidden = !isAscii;
  palette.hidden = isAscii;
  download.textContent = isAscii ? 'Download .txt' : 'Download PNG';
  $('width-value').value = width.value;
  $('contrast-value').value = Number(contrast.value).toLocaleString('en-US', { minimumFractionDigits: 2 });
  clearOutput();
  if (!bitmap) return;

  const maxWidth = Number(width.value);
  const [columns, rows] = isAscii
    ? fitGrid(bitmap.width, bitmap.height, maxWidth, 160, lineHeight / cellWidth)
    : fitGrid(bitmap.width, bitmap.height, Math.min(maxWidth, bitmap.width), Math.min(64, bitmap.height));
  work.width = columns;
  work.height = rows;
  pixels.imageSmoothingQuality = 'high';
  pixels.drawImage(bitmap, 0, 0, columns, rows);
  const rgba = pixels.getImageData(0, 0, columns, rows).data;

  if (isAscii) {
    const text = toAscii(rgba, columns, rows, {
      contrast: Number(contrast.value), invert: $('invert').checked, dither: $('dither').checked,
    });
    ascii.textContent = text;
    ascii.hidden = false;
    result = { width: columns, height: rows, text: text.split('\n').map((line) => line.trimEnd()).join('\n') + '\n' };
  } else {
    try {
      result = toSprite(rgba, columns, rows);
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    sprite.width = result.width;
    sprite.height = result.height;
    const context = sprite.getContext('2d');
    result.sprite.forEach((row, y) => [...row].forEach((key, x) => {
      if (key === '.') return;
      context.fillStyle = result.palette[key];
      context.fillRect(x, y, 1, 1);
    }));
    sprite.hidden = false;
  }

  $('output-size').textContent = `${result.width} × ${result.height}`;
  status.textContent = isAscii ? `${sourceName} · ${result.width} columns, ${result.height} rows`
    : `${sourceName} · ${result.width} × ${result.height} pixels, ${Object.keys(result.palette).length} colors`;
  copy.disabled = !isAscii;
  palette.disabled = isAscii;
  download.disabled = false;
  fitPreview();
}

async function openImage(name, getBlob) {
  const request = ++loading;
  bitmap?.close();
  bitmap = undefined;
  original.hidden = true;
  $('source-size').textContent = '';
  clearOutput();
  status.textContent = 'Loading image …';
  try {
    const blob = await getBlob();
    if (!types.includes(blob.type)) throw new Error('Choose a PNG, JPEG or WebP image.');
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
  } catch (error) {
    if (request !== loading) return;
    status.textContent = error instanceof DOMException ? 'This image could not be opened. Try another file.' : error.message;
  }
}

function loadDemo() {
  image.value = '';
  return openImage('Moon mosaic (NASA)', async () => {
    const response = await fetch('assets/moon.jpg');
    if (!response.ok) throw new Error('The sample image could not be loaded. Open your own image instead.');
    return response.blob();
  });
}

function save(content, filename, type = 'text/plain') {
  const anchor = document.createElement('a');
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

image.addEventListener('change', () => {
  const file = image.files[0];
  if (file) openImage(file.name, () => file);
});
$('demo').addEventListener('click', loadDemo);
mode.addEventListener('change', () => {
  width.max = mode.value === 'sprite' ? 64 : 160;
  width.value = widths[mode.value];
  render();
});
width.addEventListener('input', () => {
  widths[mode.value] = width.value;
  render();
});
contrast.addEventListener('input', render);
$('invert').addEventListener('change', render);
$('dither').addEventListener('change', render);
new ResizeObserver(fitPreview).observe(stage);
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(result.text);
    status.textContent = 'ASCII text copied.';
  } catch {
    status.textContent = 'Copying is not available here. Download the text instead.';
  }
});
download.addEventListener('click', () => {
  if (mode.value === 'ascii') save(result.text, 'ascii.txt');
  else savePng();
});
palette.addEventListener('click', () => save(
  `${JSON.stringify({ width: result.width, height: result.height, palette: result.palette, pixels: result.sprite }, null, 2)}\n`,
  'sprite.json', 'application/json',
));

// Upscale with nearest-neighbour so the pixels stay crisp in the PNG.
function savePng() {
  const scale = Math.max(1, Math.floor(512 / Math.max(result.width, result.height)));
  const canvas = document.createElement('canvas');
  canvas.width = result.width * scale;
  canvas.height = result.height * scale;
  const context = canvas.getContext('2d');
  context.imageSmoothingEnabled = false;
  context.drawImage(sprite, 0, 0, canvas.width, canvas.height);
  canvas.toBlob((blob) => save(blob, 'sprite.png'), 'image/png');
}
loadDemo();
