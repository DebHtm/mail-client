import { Component, input, output } from '@angular/core';
import { LucideAngularModule, MailSearch, SlidersVertical } from 'lucide-angular';

@Component({
  selector: 'app-mail-header',
  imports: [LucideAngularModule],
  templateUrl: './mail-header.html',
  styleUrl: './mail-header.scss',
})
export class MailHeader {
  protected readonly icons = { search: MailSearch, filters: SlidersVertical };
  readonly searchQuery = input('');
  readonly email = input.required<string>();
  readonly loggingOut = input(false);
  readonly searchChanged = output<string>();
  readonly logoutRequested = output<void>();
}
