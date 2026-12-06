import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitGrid, toAscii, toSprite } from './convert.mjs';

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
