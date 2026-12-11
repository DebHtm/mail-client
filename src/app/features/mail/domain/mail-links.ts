import type { MailLink } from '../models/mail-content';

export function webAddress(value: string): string | null {
  if (!/^https?:\/\/[^\s]+$/i.test(value)) return null;
  try {
    return new URL(value).href;
  } catch {
    return null;
  }
}

export function editLinkRanges(
  links: readonly MailLink[],
  start: number,
  end: number,
  insertedLength: number,
): MailLink[] {
  const delta = insertedLength - (end - start);
  return links.flatMap((link) => {
    if (link.end <= start) return [link];
    if (link.start >= end) return [{ ...link, start: link.start + delta, end: link.end + delta }];
    if (link.start <= start && link.end >= end && link.end + delta > link.start) {
      return [{ ...link, end: link.end + delta }];
    }
    return [];
  });
}

export function linkedParagraphs(
  paragraphs: readonly string[],
  links: readonly MailLink[],
): { text: string; url?: string }[][] {
  let offset = 0;
  return paragraphs.map((paragraph) => {
    const segments: { text: string; url?: string }[] = [];
    let cursor = 0;
    for (const link of links) {
      if (link.end <= offset || link.start >= offset + paragraph.length) continue;
      const start = Math.max(cursor, link.start - offset);
      const end = Math.min(paragraph.length, link.end - offset);
      const url = webAddress(link.url);
      if (end <= start || !url) continue;
      if (start > cursor) segments.push({ text: paragraph.slice(cursor, start) });
      segments.push({ text: paragraph.slice(start, end), url });
      cursor = end;
    }
    if (cursor < paragraph.length) segments.push({ text: paragraph.slice(cursor) });
    offset += paragraph.length + 2;
    return segments;
  });
}
