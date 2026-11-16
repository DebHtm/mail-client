import { Component } from '@angular/core';
import { MailHeader } from '../../components/mail-header/mail-header';
import { MailSidebar } from '../../components/mail-sidebar/mail-sidebar';
import { MailList } from '../../components/mail-list/mail-list';
import { MailInfo } from '../../components/mail-info/mail-info';

@Component({
  selector: 'app-mail-layout',
  imports: [MailHeader, MailSidebar, MailList, MailInfo],
  templateUrl: './mail-layout.html',
  styleUrl: './mail-layout.scss',
})
export class MailLayout {}
