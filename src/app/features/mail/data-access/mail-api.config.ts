import { InjectionToken } from '@angular/core';

// Override this provider when switching from JSON Server to a backend.
export const MAIL_API_BASE_URL = new InjectionToken<string>('MAIL_API_BASE_URL', {
  providedIn: 'root',
  factory: () => 'http://localhost:3000',
});
