import { BadRequestException } from '@nestjs/common';
import { zipSync } from 'fflate';
import { extname } from 'node:path';

export const MAX_ATTACHMENTS = 10;
export const MAX_ATTACHMENT_SIZE = 10_000_000;
const MAX_TOTAL_SIZE = 25_000_000;

export interface UploadedAttachment {
  originalname: string;
  buffer: Buffer;
}

export function archiveAttachments(
  attachments: readonly { name: string; content: Uint8Array }[],
): Uint8Array {
  const files: Record<string, Uint8Array> = Object.create(null);
  const usedNames = new Set<string>();
  for (const { name, content } of attachments) {
    let filename = name
      .replaceAll(/[<>:"/\\|?*\p{Cc}]/gu, '_')
      .replace(/[. ]+$/u, '');
    if (
      /^(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i.test(filename)
    ) {
      filename = `_${filename}`;
    }
    filename ||= 'attachment';
    const extension = extname(filename);
    const stem = filename.slice(0, filename.length - extension.length);
    let entry = filename;
    for (
      let suffix = 2;
      usedNames.has(entry.normalize('NFC').toLowerCase());
      suffix++
    ) {
      entry = `${stem} (${suffix})${extension}`;
    }
    usedNames.add(entry.normalize('NFC').toLowerCase());
    files[entry] = content;
  }
  return zipSync(files, { level: 0 });
}

export function newAttachments(
  files: readonly UploadedAttachment[],
  retained: readonly { size: number; position: number }[],
) {
  const totalSize =
    files.reduce((total, file) => total + file.buffer.length, 0) +
    retained.reduce((total, file) => total + file.size, 0);
  if (
    files.length + retained.length > MAX_ATTACHMENTS ||
    totalSize > MAX_TOTAL_SIZE ||
    files.some((file) => file.buffer.length > MAX_ATTACHMENT_SIZE)
  ) {
    throw new BadRequestException('Attachment limits exceeded');
  }
  const lastPosition = Math.max(-1, ...retained.map((file) => file.position));
  return files.map((file, index) => {
    // Multipart filenames from browsers are UTF-8, while Busboy decodes headers as Latin-1.
    const bytes = Buffer.from(file.originalname, 'latin1');
    const decoded = bytes.toString('utf8');
    const filename =
      bytes.toString('latin1') === file.originalname &&
      Buffer.from(decoded, 'utf8').equals(bytes)
        ? decoded
        : file.originalname;
    const name = Array.from(filename.replaceAll(/[\p{Cc}\\/]/gu, '').trim())
      .slice(0, 255)
      .join('');
    return {
      name: name || 'attachment',
      size: file.buffer.length,
      position: lastPosition + 1 + index,
      content: new Uint8Array(file.buffer),
    };
  });
}
