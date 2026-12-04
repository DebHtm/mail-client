import type { Mail, NewMail } from '../models/mail';
import { isMailFolder, type MailFolder } from '../models/mail-folder';
import type { MailChanges } from '../models/mail-commands';
import { fromSpaceDto, toSpaceDto, type SpaceDto } from './space-dto';

// JSON Server still stores embedded spaces with "label" and may return numeric IDs.
// Keep that wire format here, not in components or domain models.

export interface MailDto extends Omit<Mail, 'id' | 'folder' | 'space'> {
  id: string | number;
  folder?: MailFolder;
  space: SpaceDto | null;
}

export function fromMailDto(dto: MailDto): Mail {
  return {
    ...dto,
    id: String(dto.id),
    // Old test records created before folder selection was connected have no folder.
    // Keep them accessible as drafts, without changing the source JSON.
    folder: isMailFolder(dto.folder) ? dto.folder : 'drafts',
    space: dto.space ? fromSpaceDto(dto.space) : null,
    previousFolder: dto.previousFolder ?? null,
    inReplyToId: dto.inReplyToId == null ? null : String(dto.inReplyToId),
  };
}

export function toMailDto(mail: NewMail) {
  return { ...mail, space: toSpaceDto(mail.space) };
}

export function toMailChangesDto(changes: MailChanges) {
  return 'space' in changes ? { ...changes, space: toSpaceDto(changes.space ?? null) } : changes;
}
