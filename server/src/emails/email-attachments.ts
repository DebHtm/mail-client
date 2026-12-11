import { BadRequestException } from '@nestjs/common';

export const MAX_ATTACHMENTS = 10;
export const MAX_ATTACHMENT_SIZE = 10_000_000;
const MAX_TOTAL_SIZE = 25_000_000;

export interface UploadedAttachment {
  originalname: string;
  buffer: Buffer;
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
