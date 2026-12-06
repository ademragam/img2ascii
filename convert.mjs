const RAMP = ' .,:;irsXA253hMHGS#9B&@';
const SPRITE_KEYS = 'abcdefghijklmnop';
const LINEAR = Array.from({ length: 256 }, (_, value) => {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
});

export function fitGrid(width, height, maxWidth, maxHeight, cellAspect = 1) {
  const ratio = Math.min(maxWidth / width, maxHeight * cellAspect / height);
  return [Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio / cellAspect))];
}

export function toAscii(pixels, width, height, { contrast = 1, invert = false, dither = false } = {}) {
  // The repeating threshold breaks up flat bands without smearing fine details.
  const thresholds = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const output = [];
  for (let y = 0; y < height; y++) {
    let line = '';
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const alpha = pixels[i + 3] / 255;
      const light = 0.2126 * LINEAR[pixels[i]] + 0.7152 * LINEAR[pixels[i + 1]] + 0.0722 * LINEAR[pixels[i + 2]];
      const luma = light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055;
      const adjusted = Math.max(0, Math.min(1, (luma - 0.5) * contrast + 0.5));
      const level = (invert ? 1 - adjusted : adjusted) * alpha * (RAMP.length - 1);
      const grain = dither ? (thresholds[(y % 4) * 4 + x % 4] - 7.5) / 16 * alpha : 0;
      line += RAMP[Math.round(level + grain)];
    }
    output.push(line);
  }
  return output.join('\n');
}

function colorBox(colors) {
  const channel = [0, 1, 2].map((index) => {
    const values = colors.map((color) => color.rgb[index]);
    return { index, span: Math.max(...values) - Math.min(...values) };
  }).sort((a, b) => b.span - a.span)[0];
  const weight = colors.reduce((sum, color) => sum + color.count, 0);
  return { colors, channel: channel.index, weight, priority: weight * channel.span };
}

function reduceColors(colors) {
  const boxes = [colorBox(colors)];
  while (boxes.length < SPRITE_KEYS.length) {
    boxes.sort((a, b) => b.priority - a.priority);
    const box = boxes[0];
    if (!box.priority) break;
    box.colors.sort((a, b) => a.rgb[box.channel] - b.rgb[box.channel]);
    let split = 0;
    let count = 0;
    do {
      count += box.colors[split++].count;
    } while (count < box.weight / 2 && split < box.colors.length - 1);
    boxes.splice(0, 1, colorBox(box.colors.slice(0, split)), colorBox(box.colors.slice(split)));
  }
  return boxes;
}

export function toSprite(pixels, width, height) {
  if (width > 64 || height > 64) throw new RangeError('Sprites can be at most 64 × 64 pixels.');
  const rows = [];
  const colors = new Map();
  let left = width, right = -1, top = height, bottom = -1;
  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (pixels[i + 3] < 128) {
        row.push('.');
        continue;
      }
      const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
      const hex = rgb.map((value) => value.toString(16).padStart(2, '0')).join('');
      if (!colors.has(hex)) colors.set(hex, { hex, rgb, count: 0 });
      colors.get(hex).count++;
      row.push(hex);
      left = Math.min(x, left);
      right = Math.max(x, right);
      top = Math.min(y, top);
      bottom = Math.max(y, bottom);
    }
    rows.push(row);
  }
  if (!colors.size) throw new Error('The sprite has no visible pixels.');

  const palette = {};
  const keys = new Map();
  const boxes = colors.size <= SPRITE_KEYS.length
    ? [...colors.values()].map((color) => ({ colors: [color], weight: color.count }))
    : reduceColors([...colors.values()]);
  boxes.forEach((box, index) => {
    const key = SPRITE_KEYS[index];
    const average = [0, 1, 2].map((channel) => {
      const total = box.colors.reduce((sum, color) => sum + color.rgb[channel] * color.count, 0);
      return Math.round(total / box.weight).toString(16).padStart(2, '0');
    });
    palette[key] = `#${average.join('')}`;
    box.colors.forEach((color) => keys.set(color.hex, key));
  });
  const sprite = rows.slice(top, bottom + 1).map((row) => row.slice(left, right + 1)
    .map((pixel) => keys.get(pixel) ?? '.').join(''));
  return { sprite, palette, width: right - left + 1, height: bottom - top + 1 };
}
