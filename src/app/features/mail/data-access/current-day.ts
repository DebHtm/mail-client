import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { localDateKey } from '../domain/mail-selectors';

@Injectable({ providedIn: 'root' })
export class CurrentDay {
  private readonly document = inject(DOCUMENT);
  private readonly dayState = signal(localDateKey(new Date()));
  readonly key = this.dayState.asReadonly();

  constructor() {
    let timeout: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timeout);
      const now = new Date();
      this.dayState.set(localDateKey(now));
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timeout = setTimeout(refresh, midnight.getTime() - now.getTime() + 50);
    };
    this.document.addEventListener('visibilitychange', refresh);
    refresh();
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(timeout);
      this.document.removeEventListener('visibilitychange', refresh);
    });
  }
}
