import { FolderSymlink, Inbox } from 'lucide-angular';
import type { LucideIconData } from 'lucide-angular';
import type { MailFolder } from '../models/mail-folder';

// Local icon data for names missing from the installed Lucide package.
export const MAIL_SEND_ICON: LucideIconData = [
  ['path', { d: 'M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8' }],
  ['path', { d: 'm22 6-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 6' }],
  ['path', { d: 'M16 19h6m-3-3 3 3-3 3' }],
];
const MAIL_PEN_ICON: LucideIconData = [
  ['path', { d: 'M12 20H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5' }],
  ['path', { d: 'm2 6 8.97 5.7a1.94 1.94 0 0 0 2.06 0L22 6' }],
  ['path', { d: 'm16 21 5.5-5.5a1.4 1.4 0 0 0-2-2L14 19l-1 3 3-1Z' }],
];
const FOLDER_BOOKMARK_ICON: LucideIconData = [
  ['path', { d: 'M20 20H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5l2 2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2Z' }],
  ['path', { d: 'M14 6v9l3-2 3 2V6' }],
];
export const FOLDER_ICONS: Readonly<Record<MailFolder, LucideIconData>> = {
  inbox: Inbox,
  snoozed: FolderSymlink,
  sent: MAIL_SEND_ICON,
  drafts: MAIL_PEN_ICON,
  archive: FOLDER_BOOKMARK_ICON,
  trash: FOLDER_BOOKMARK_ICON,
};
