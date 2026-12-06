import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RAMPS, fitGrid, toAscii, toBraille, toSprite } from './convert.mjs';

const transparent = [255, 255, 255, 0];
const red = [255, 0, 0, 255];
const blue = [0, 0, 255, 255];

test('fits wide, square and tall sources within the requested grid', () => {
  assert.deepEqual(fitGrid(400, 200, 80, 160, 2), [80, 20]);
  assert.deepEqual(fitGrid(640, 640, 88, 160, 2), [88, 44]);
  assert.deepEqual(fitGrid(1, 200, 64, 64), [1, 64]);
});

test('preserves transparent space and maps light and dark to printable ASCII', () => {
  const pixels = Uint8ClampedArray.from([0, 0, 0, 255, 255, 255, 255, 255, ...transparent]);
  assert.equal(toAscii(pixels, 3, 1, { dither: true }), ' @ ');
  assert.equal(toAscii(pixels, 3, 1, { invert: true }), '@  ');
});

test('crops outer transparency without losing holes or exact source colors', () => {
  const pixels = Uint8ClampedArray.from([
    ...transparent, ...transparent, ...transparent, ...transparent,
    ...transparent, ...red, ...transparent, ...blue,
  ]);
  assert.deepEqual(toSprite(pixels, 4, 2), {
    sprite: ['a.b'], palette: { a: '#ff0000', b: '#0000ff' }, width: 3, height: 1,
  });
  assert.throws(() => toSprite(transparent, 1, 1), /no visible pixels/);
});

test('quantizes a many-color source to at most 16 used palette entries', () => {
  const pixels = Uint8ClampedArray.from(Array.from({ length: 64 }, (_, i) => [i * 4, i * 2, i, 255]).flat());
  const { sprite, palette } = toSprite(pixels, 8, 8);
  assert.equal(Object.keys(palette).length, 16);
  assert.deepEqual([...new Set(sprite.join(''))].sort(), Object.keys(palette).sort());
  assert.ok(Object.values(palette).every((color) => /^#[0-9a-f]{6}$/.test(color)));
});

test('uses the chosen character ramp and brightness', () => {
  const gray = Uint8ClampedArray.from([128, 128, 128, 255]);
  assert.equal(toAscii(gray, 1, 1, { ramp: RAMPS.binary }), '0');
  assert.equal(toAscii(gray, 1, 1, { ramp: RAMPS.binary, brightness: 1 }), '1');
  assert.equal(toAscii(gray, 1, 1, { ramp: RAMPS.binary, brightness: -1 }), ' ');
  assert.equal(toAscii(gray, 1, 1, { ramp: 'x' }), toAscii(gray, 1, 1));
});

test('packs 2 x 4 pixels into one braille character', () => {
  const white = [255, 255, 255, 255];
  const black = [0, 0, 0, 255];
  const full = Uint8ClampedArray.from(Array.from({ length: 8 }, () => white).flat());
  const empty = Uint8ClampedArray.from(Array.from({ length: 8 }, () => black).flat());
  assert.equal(toBraille(full, 2, 4, { dither: false }), '\u28ff');
  assert.equal(toBraille(empty, 2, 4, { dither: false }), '\u2800');
  const leftColumn = Uint8ClampedArray.from(Array.from({ length: 8 }, (_, i) => (i % 2 ? black : white)).flat());
  assert.equal(toBraille(leftColumn, 2, 4, { dither: false }), String.fromCharCode(0x2800 | 0x01 | 0x02 | 0x04 | 0x40));
  assert.equal(toBraille(full, 3, 5, { dither: false }).split('\n').length, 2);
});
