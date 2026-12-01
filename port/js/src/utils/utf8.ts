const SHORT_ASCII_MAX_BYTES = 8;

export class Utf8Codec {
  private static encoder = new TextEncoder();

  private static decoder = new TextDecoder('utf-8');

  static byteLength(str: string): number {
    let len = 0;
    for (let ci = 0; ci < str.length; ci++) {
      const c = str.charCodeAt(ci);
      if (c < 0x80) {
        len += 1;
      } else if (c < 0x800) {
        len += 2;
      } else if (c >= 0xd800 && c <= 0xdbff && str.charCodeAt(ci + 1) >= 0xdc00 && str.charCodeAt(ci + 1) <= 0xdfff) {
        len += 4;
        ci++;
      } else {
        len += 3;
      }
    }
    return len;
  }

  static encodeInto(str: string, dst: Uint8Array): number {
    const { read, written } = Utf8Codec.encoder.encodeInto(str, dst);
    if (read !== str.length) {
      throw new RangeError('Buffer is too small to encode the string');
    }
    return written;
  }

  static decode(bytes: Uint8Array): string {
    if (bytes.length > SHORT_ASCII_MAX_BYTES) {
      return Utf8Codec.decoder.decode(bytes);
    }
    // For short strings the TextDecoder call costs more than the conversion.
    // ASCII bytes decode to the same characters; anything else goes to TextDecoder.
    let str = '';
    for (let i = 0; i < bytes.length; i++) {
      const byte = bytes[i];
      if (byte > 0x7f) {
        return Utf8Codec.decoder.decode(bytes);
      }
      str += String.fromCharCode(byte);
    }
    return str;
  }
}
