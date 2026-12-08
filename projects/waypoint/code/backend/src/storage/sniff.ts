/**
 * What a file really is, decided from its first bytes. The filename and the
 * content type a browser sends are claims made by whoever uploaded it, so they
 * are never trusted: anything that is not recognised here is refused.
 */
export type FileKind = 'pdf' | 'audio';

export interface Sniffed {
  kind: FileKind;
  mime: string;
  ext: string;
}

const ascii = (b: Buffer, start: number, end: number) => b.subarray(start, end).toString('latin1');

export function sniff(head: Buffer): Sniffed | null {
  if (head.length < 4) return null;

  if (ascii(head, 0, 5) === '%PDF-') return { kind: 'pdf', mime: 'application/pdf', ext: 'pdf' };

  if (ascii(head, 0, 3) === 'ID3') return { kind: 'audio', mime: 'audio/mpeg', ext: 'mp3' };
  // MPEG audio frame sync: 11 set bits, then layer bits that are not "reserved".
  if (head[0] === 0xff && (head[1] & 0xe0) === 0xe0 && (head[1] & 0x06) !== 0x00) return { kind: 'audio', mime: 'audio/mpeg', ext: 'mp3' };

  if (head.length >= 12 && ascii(head, 0, 4) === 'RIFF' && ascii(head, 8, 12) === 'WAVE') return { kind: 'audio', mime: 'audio/wav', ext: 'wav' };
  if (ascii(head, 0, 4) === 'OggS') return { kind: 'audio', mime: 'audio/ogg', ext: 'ogg' };
  if (ascii(head, 0, 4) === 'fLaC') return { kind: 'audio', mime: 'audio/flac', ext: 'flac' };
  if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) return { kind: 'audio', mime: 'audio/webm', ext: 'webm' };

  // ISO base media (m4a/mp4): "ftyp" box at offset 4 with an audio-capable brand.
  if (head.length >= 12 && ascii(head, 4, 8) === 'ftyp') {
    const brand = ascii(head, 8, 12);
    if (['M4A ', 'M4B ', 'isom', 'mp42', 'mp41', 'iso2'].includes(brand)) return { kind: 'audio', mime: 'audio/mp4', ext: 'm4a' };
  }
  return null;
}

/** A name that is safe to show and to put in a download header: no path, no control characters, bounded length. */
export function safeDisplayName(name: string | undefined, fallbackExt: string): string {
  const base = (name ?? '').split(/[\\/]/).pop() ?? '';
  // eslint-disable-next-line no-control-regex
  const cleaned = base.replace(/[\u0000-\u001f\u007f"<>|:*?]/g, '').replace(/\s+/g, ' ').trim().replace(/^\.+/, '').slice(0, 120);
  return cleaned || `file.${fallbackExt}`;
}
