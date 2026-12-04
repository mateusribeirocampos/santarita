/**
 * Identifica o tipo real da imagem pelos primeiros bytes do arquivo.
 * O mimetype e o nome enviados pelo cliente não são confiáveis.
 */
export function detectImageExtension(buffer: Buffer): '.jpg' | '.png' | '.gif' | '.webp' | null {
  const startsWith = (bytes: number[], offset = 0): boolean =>
    buffer.length >= offset + bytes.length && bytes.every((byte, i) => buffer[offset + i] === byte);
  const ascii = (text: string): number[] => [...Buffer.from(text, 'ascii')];

  if (startsWith([0xff, 0xd8, 0xff])) return '.jpg';
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return '.png';
  if (startsWith(ascii('GIF87a')) || startsWith(ascii('GIF89a'))) return '.gif';
  if (startsWith(ascii('RIFF')) && startsWith(ascii('WEBP'), 8)) return '.webp';
  return null;
}
