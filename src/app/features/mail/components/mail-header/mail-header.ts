import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-mail-header',
  imports: [],
  templateUrl: './mail-header.html',
  styleUrl: './mail-header.scss',
})
export class MailHeader {
  readonly searchQuery = input('');
  readonly searchChanged = output<string>();
}
