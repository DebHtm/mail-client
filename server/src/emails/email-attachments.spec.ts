import { strFromU8, strToU8, unzipSync } from 'fflate';
import { archiveAttachments } from './email-attachments';

describe('archiveAttachments', () => {
  it('preserves file contents and assigns distinct names that stay inside the archive root', () => {
    const archive = archiveAttachments([
      { name: 'Отчёт.pdf', content: strToU8('first') },
      { name: 'отчёт.PDF', content: strToU8('second') },
      { name: '../notes:copy.txt', content: strToU8('third') },
    ]);

    const files = unzipSync(archive);
    expect(Object.keys(files)).toEqual([
      'Отчёт.pdf',
      'отчёт (2).PDF',
      '.._notes_copy.txt',
    ]);
    expect(Object.values(files).map((file) => strFromU8(file))).toEqual([
      'first',
      'second',
      'third',
    ]);
  });
});
