import { InjectionToken } from '@angular/core';

export const SERVER_API_BASE_URL = new InjectionToken<string>('SERVER_API_BASE_URL', {
  providedIn: 'root',
  factory: () => 'http://localhost:3001',
});
