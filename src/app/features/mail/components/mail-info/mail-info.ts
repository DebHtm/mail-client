import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Mail, MailFolder, Space } from '../../models/mail';

@Component({
  selector: 'app-mail-info',
  imports: [DatePipe],
  templateUrl: './mail-info.html',
  styleUrl: './mail-info.scss',
})
export class MailInfo {
  readonly mail = input.required<Mail>();
  readonly spaces = input<Space[]>([]);
  readonly savingSpace = input(false);
  readonly spaceError = input<string | null>(null);
  readonly spaceChanged = output<string | null>();
  readonly folderChanged = output<MailFolder>();
  spaceId(id: string | number): string { return String(id); }
}
