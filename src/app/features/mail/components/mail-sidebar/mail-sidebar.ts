import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MailColor, MailFolder, Space } from '../../models/mail';

@Component({
  selector: 'app-mail-sidebar',
  imports: [RouterLink],
  templateUrl: './mail-sidebar.html',
  styleUrl: './mail-sidebar.scss',
})
export class MailSidebar {
    readonly selectedSpace = input<string | null>(null);
    readonly closed = output<void>();
    spaceId(id: string | number): string { return String(id); }
    readonly selectedFolder = input.required<MailFolder>();
    readonly folderCounts = input.required<Record<MailFolder, number>>();
    readonly folders: { id: MailFolder; label: string }[] = [
      { id: 'inbox', label: 'Входящие' },
      { id: 'snoozed', label: 'Отложено' },
      { id: 'sent', label: 'Отправлено' },
      { id: 'drafts', label: 'Черновики' },
      { id: 'archive', label: 'Архив' },
    ];
    readonly workSpace = input.required<Space[]>();
    readonly spaceCreated = output<{
      name: string;
      color: MailColor;
    }>();
    readonly spaceFormRequested = output<void>();
}
