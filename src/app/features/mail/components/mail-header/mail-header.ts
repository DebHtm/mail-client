import { Component, input, output } from '@angular/core';
import { LucideAngularModule, Mail, Search, SlidersHorizontal } from 'lucide-angular';

@Component({
  selector: 'app-mail-header',
  imports: [LucideAngularModule],
  templateUrl: './mail-header.html',
  styleUrl: './mail-header.scss',
})
export class MailHeader {
  protected readonly icons = { mail: Mail, search: Search, filters: SlidersHorizontal };
  readonly searchQuery = input('');
  readonly email = input.required<string>();
  readonly loggingOut = input(false);
  readonly searchChanged = output<string>();
  readonly logoutRequested = output<void>();
}
