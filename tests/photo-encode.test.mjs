import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeWithin, scaledSize, listImage } from '../photo-encode.js';

test('scaledSize keeps aspect and never upsizes', () => {
  assert.deepEqual(scaledSize(4000, 3000, 1280), { width: 1280, height: 960 });
  assert.deepEqual(scaledSize(500, 300, 1280), { width: 500, height: 300 });
});

test('encodeWithin prefers WebP and steps quality down until it fits', () => {
  const calls = [];
  const encode = (type, quality) => { calls.push([type, quality]); return `data:${type};base64,` + 'x'.repeat(Math.round(quality * 1000)); };
  const value = encodeWithin(encode, 560);
  assert.ok(value.startsWith('data:image/webp'));
  assert.ok(value.length <= 560);
  assert.ok(calls.every(([type]) => type === 'image/webp'));
});

test('encodeWithin falls back to JPEG when WebP is not supported', () => {
  const encode = (type, quality) => (type === 'image/webp' ? 'data:image/png;base64,AA' : `data:${type};base64,${'x'.repeat(Math.round(quality * 100))}`);
  assert.ok(encodeWithin(encode, 1000).startsWith('data:image/jpeg'));
});

test('encodeWithin throws when nothing fits', () => {
  assert.throws(() => encodeWithin(() => 'data:image/jpeg;base64,' + 'x'.repeat(5000), 100), /image-too-large/);
});

test('listImage uses the preview, or the old single image', () => {
  assert.equal(listImage({ previewDataUrl: 'p', imageDataUrl: 'i' }), 'p');
  assert.equal(listImage({ imageDataUrl: 'i' }), 'i');
  assert.equal(listImage(null), '');
});
