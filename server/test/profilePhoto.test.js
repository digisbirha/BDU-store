import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidProfilePhoto } from '../src/utils/profilePhoto.js';

const onePixelPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l3sAAAAASUVORK5CYII=';

test('accepts supported image data when content matches the declared type', () => {
  assert.equal(isValidProfilePhoto(onePixelPng), true);
  assert.equal(isValidProfilePhoto('data:image/jpeg;base64,/9j/2Q=='), true);
  assert.equal(isValidProfilePhoto('data:image/webp;base64,UklGRgAAAABXRUJQ'), true);
});

test('rejects spoofed, malformed, unsupported, or oversized profile images', () => {
  assert.equal(isValidProfilePhoto('data:image/png;base64,c2FtcGxl'), false);
  assert.equal(isValidProfilePhoto(onePixelPng.replace('image/png', 'image/jpeg')), false);
  assert.equal(isValidProfilePhoto('data:image/gif;base64,R0lGODlh'), false);
  assert.equal(isValidProfilePhoto(`data:image/png;base64,${Buffer.alloc(2 * 1024 * 1024 + 1).toString('base64')}`), false);
});
