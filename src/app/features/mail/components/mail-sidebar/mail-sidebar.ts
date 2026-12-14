import { Language } from '../../../../shared/i18n/language';
import { inject, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FolderPlus, LucideAngularModule } from 'lucide-angular';
import { MAIL_FOLDERS, type FolderCounts, type MailFolder } from '../../models/mail-folder';
import type { Space } from '../../models/space';
import { FOLDER_ICONS, MAIL_SEND_ICON } from '../../ui/mail-icons';

@Component({
  selector: 'app-mail-sidebar',
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './mail-sidebar.html',
  styleUrl: './mail-sidebar.scss',
})
export class MailSidebar {
  protected readonly t = inject(Language).text;
  protected readonly folderPlusIcon = FolderPlus;
  protected readonly mailSendIcon = MAIL_SEND_ICON;
  protected readonly folderIcons = FOLDER_ICONS;
  readonly folders = MAIL_FOLDERS;
  readonly selectedSpace = input<string | null>(null);
  readonly selectedFolder = input.required<MailFolder>();
  readonly folderCounts = input.required<FolderCounts>();
  readonly spaces = input.required<readonly Space[]>();
  readonly composeRequested = output<void>();
  readonly spaceCreateRequested = output<void>();
}
