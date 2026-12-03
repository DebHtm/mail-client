import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MailColor, MailFolder, Space } from '../../models/mail';
import { FolderPlus, FolderSymlink, Inbox, LucideAngularModule } from 'lucide-angular';
import type { LucideIconData } from 'lucide-angular';

@Component({
  selector: 'app-mail-sidebar',
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './mail-sidebar.html',
  styleUrl: './mail-sidebar.scss',
})
export class MailSidebar {
  protected readonly folderPlusIcon = FolderPlus;
  protected readonly mailSendIcon: LucideIconData = [
    ['path', { d: 'M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8' }],
    ['path', { d: 'm22 6-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 6' }],
    ['path', { d: 'M16 19h6m-3-3 3 3-3 3' }],
  ];
  private readonly mailPenIcon: LucideIconData = [
    ['path', { d: 'M12 20H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5' }],
    ['path', { d: 'm2 6 8.97 5.7a1.94 1.94 0 0 0 2.06 0L22 6' }],
    ['path', { d: 'm16 21 5.5-5.5a1.4 1.4 0 0 0-2-2L14 19l-1 3 3-1Z' }],
  ];
  private readonly folderBookmarkIcon: LucideIconData = [
    ['path', { d: 'M20 20H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5l2 2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2Z' }],
    ['path', { d: 'M14 6v9l3-2 3 2V6' }],
  ];
  readonly selectedSpace = input<string | null>(null);
  readonly closed = output<void>();
  spaceId(id: string | number): string {
    return String(id);
  }
  readonly selectedFolder = input.required<MailFolder>();
  readonly folderCounts = input.required<Record<MailFolder, number>>();
  readonly folders: { id: MailFolder; label: string; icon: LucideIconData; size: number }[] = [
    { id: 'inbox', label: 'Входящие', icon: Inbox, size: 20 },
    { id: 'snoozed', label: 'Отложено', icon: FolderSymlink, size: 20 },
    { id: 'sent', label: 'Отправлено', icon: this.mailSendIcon, size: 20 },
    { id: 'drafts', label: 'Черновики', icon: this.mailPenIcon, size: 20 },
    { id: 'archive', label: 'Архив', icon: this.folderBookmarkIcon, size: 20 },
    { id: 'trash', label: 'Корзина', icon: this.folderBookmarkIcon, size: 20 },
  ];
  readonly workSpace = input.required<Space[]>();
  readonly spaceCreated = output<{
    name: string;
    color: MailColor;
  }>();
  readonly spaceFormRequested = output<void>();
}
