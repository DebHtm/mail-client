import { Component, inject } from '@angular/core';
import { Language } from './language';

@Component({
  selector: 'app-language-switch',
  template: `
    <select
      #picker
      [value]="language.current()"
      [attr.aria-label]="language.text('Language')"
      (change)="language.select(picker.value)"
    >
      <option value="en" lang="en">English</option>
      <option value="uk" lang="uk">Українська</option>
    </select>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
    select {
      padding: 0.4rem 0.55rem;
      border: 1px solid #ded7ec;
      border-radius: 0.5rem;
      background: #fff;
      color: #24213b;
      font: inherit;
      font-size: 0.875rem;
      cursor: pointer;
    }
  `,
})
export class LanguageSwitch {
  protected readonly language = inject(Language);
}
