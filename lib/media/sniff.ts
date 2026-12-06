import type { MediaKind } from '@/lib/media/types';

/**
 * Detects a file's real type from its leading bytes ("magic numbers").
 * The browser-supplied MIME type and file extension are attacker-controlled,
 * so they are never trusted: only formats recognised here can be uploaded.
 * SVG / HTML / scripts are deliberately unsupported (stored-XSS vectors when
 * served from the site's own origin).
 */
export interface Sniffed {
  mime: string;
  ext: string;
  type: MediaKind;
}

const ascii = (b: Uint8Array, start: number, len: number) => String.fromCharCode(...b.subarray(start, start + len));
const starts = (b: Uint8Array, sig: number[], offset = 0) => sig.every((v, i) => b[offset + i] === v);

export function sniff(head: Uint8Array): Sniffed | null {
  if (head.length < 12) return null;

  // ── images ──
  if (starts(head, [0xff, 0xd8, 0xff])) return { mime: 'image/jpeg', ext: 'jpg', type: 'image' };
  if (starts(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: 'image/png', ext: 'png', type: 'image' };
  if (ascii(head, 0, 6) === 'GIF87a' || ascii(head, 0, 6) === 'GIF89a') return { mime: 'image/gif', ext: 'gif', type: 'image' };
  if (ascii(head, 0, 4) === 'RIFF' && ascii(head, 8, 4) === 'WEBP') return { mime: 'image/webp', ext: 'webp', type: 'image' };

  // ── ISO-BMFF family (avif / mp4 / mov) ──
  if (ascii(head, 4, 4) === 'ftyp') {
    const brand = ascii(head, 8, 4);
    if (brand === 'avif' || brand === 'avis') return { mime: 'image/avif', ext: 'avif', type: 'image' };
    if (brand === 'qt  ') return { mime: 'video/quicktime', ext: 'mov', type: 'video' };
    if (/^(isom|iso[2-9]|mp4[12]|avc1|dash|M4V |mmp4|MSNV|NDAS|f4v )$/.test(brand)) return { mime: 'video/mp4', ext: 'mp4', type: 'video' };
    if (brand === 'M4A ') return { mime: 'audio/mp4', ext: 'm4a', type: 'audio' };
    return null;
  }

  // ── webm (EBML header with "webm" doc type) ──
  if (starts(head, [0x1a, 0x45, 0xdf, 0xa3])) {
    const text = ascii(head, 0, Math.min(head.length, 64));
    return text.includes('webm') ? { mime: 'video/webm', ext: 'webm', type: 'video' } : null;
  }

  // ── audio ──
  if (ascii(head, 0, 3) === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0 && (head[1] & 0x06) !== 0)) return { mime: 'audio/mpeg', ext: 'mp3', type: 'audio' };
  if (ascii(head, 0, 4) === 'RIFF' && ascii(head, 8, 4) === 'WAVE') return { mime: 'audio/wav', ext: 'wav', type: 'audio' };
  if (ascii(head, 0, 4) === 'OggS') return { mime: 'audio/ogg', ext: 'ogg', type: 'audio' };

  // ── documents ──
  if (ascii(head, 0, 5) === '%PDF-') return { mime: 'application/pdf', ext: 'pdf', type: 'document' };

  return null;
}

/** content type to serve for a stored extension (never derived from user input) */
export const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  pdf: 'application/pdf',
};

export const SERVABLE_EXT = Object.keys(MIME_BY_EXT);
