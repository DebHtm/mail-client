import { DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';
import { UK } from './uk';

const storageKey = 'mail-client.language';

@Injectable({ providedIn: 'root' })
export class Language {
  private readonly document = inject(DOCUMENT);
  private readonly selected = signal<'en' | 'uk'>('en');
  readonly current = this.selected.asReadonly();

  constructor() {
    try {
      if (this.document.defaultView?.localStorage.getItem(storageKey) === 'uk') {
        this.selected.set('uk');
      }
    } catch {
      // The switch still works without browser storage.
    }
    effect(() => (this.document.documentElement.lang = this.current()));
  }

  readonly text = (english: string): string =>
    this.current() === 'uk' && Object.hasOwn(UK, english) ? UK[english] : english;

  select(value: string): void {
    if (value !== 'en' && value !== 'uk') return;
    this.selected.set(value);
    try {
      this.document.defaultView?.localStorage.setItem(storageKey, value);
    } catch {
      // Keep the selection for the current page.
    }
  }
}
