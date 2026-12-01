import { describe, expect, it, vi } from 'vitest';
import { Utf8Codec } from './utf8';

describe('Utf8Codec', () => {
  it.each([
    '',
    'hello',
    'héllo',
    'Привет',
    '你好',
    '日本語',
    '🌍',
    '𐐷',
    '𐐷 surrogates 🌍',
    '\ud800',
    '\udc00',
    '\ud800x',
    '\ud800\ud800\udc00',
  ])('should match TextEncoder byte length for %j', (value) => {
    const expected = new TextEncoder().encode(value).length;

    const length = Utf8Codec.byteLength(value);

    expect(length).toBe(expected);
  });

  it.each([
    { name: 'empty string', value: '', expected: 0 },
    { name: 'ASCII', value: 'hello', expected: 5 },
    { name: 'multibyte characters', value: 'héllo', expected: 6 },
    { name: 'surrogate pair', value: '𐐷', expected: 4 },
  ])('should calculate the byte length of $name', ({ value, expected }) => {
    const input = value;

    const length = Utf8Codec.byteLength(input);

    expect(length).toBe(expected);
  });

  it('should match TextDecoder for every single byte', () => {
    const decoder = new TextDecoder('utf-8');

    for (let byte = 0; byte < 256; byte++) {
      const input = Uint8Array.of(byte);

      expect(Utf8Codec.decode(input)).toBe(decoder.decode(input));
    }
  });

  it.each([
    { name: 'empty', hex: '' },
    { name: 'short ASCII', hex: '68 65 6c 6c 6f' },
    { name: '8-byte ASCII', hex: '41 42 43 44 45 46 47 48' },
    { name: '9-byte ASCII', hex: '41 42 43 44 45 46 47 48 49' },
    { name: 'NUL and DEL', hex: '00 41 7f' },
    { name: 'short multibyte', hex: '68 c3 a9' },
    { name: 'BOM', hex: 'ef bb bf 41' },
    { name: 'astral', hex: 'f0 9f 8c 8d' },
    { name: 'lone continuation', hex: '41 80 42' },
    { name: 'overlong NUL', hex: 'c0 80' },
    { name: 'encoded surrogate', hex: 'ed a0 80' },
    { name: 'truncated sequence', hex: '41 42 e2 82' },
    { name: 'above U+10FFFF', hex: 'f4 90 80 80' },
    { name: 'ASCII then malformed past 8 bytes', hex: '41 42 43 44 45 46 47 48 ff' },
  ])('should decode $name like TextDecoder', ({ hex }) => {
    const input = Uint8Array.from(hex.split(' ').filter(Boolean), (value) => Number.parseInt(value, 16));

    const value = Utf8Codec.decode(input);

    expect(value).toBe(new TextDecoder('utf-8').decode(input));
  });

  it('should decode a subarray view without reading outside it', () => {
    const buffer = Uint8Array.from([0xff, 0x61, 0x62, 0x63, 0xff]);

    const value = Utf8Codec.decode(buffer.subarray(1, 4));

    expect(value).toBe('abc');
  });

  it('should decode short ASCII without calling TextDecoder', () => {
    const decode = vi.spyOn(TextDecoder.prototype, 'decode');

    try {
      expect(Utf8Codec.decode(Uint8Array.from([0x61, 0x62]))).toBe('ab');
      expect(decode).not.toHaveBeenCalled();
      expect(Utf8Codec.decode(Uint8Array.from([0x68, 0xc3, 0xa9]))).toBe('hé');
      expect(decode).toHaveBeenCalledTimes(1);
    } finally {
      decode.mockRestore();
    }
  });
});
