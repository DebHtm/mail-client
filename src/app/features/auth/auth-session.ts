import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SERVER_API_BASE_URL } from '../../server-api.config';

export interface AuthProfile {
  readonly id: string;
  readonly email: string;
  readonly createdAt: string;
}

export interface Credentials {
  readonly email: string;
  readonly password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthSession {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(SERVER_API_BASE_URL)}/auth`;
  private readonly profileState = signal<AuthProfile | null>(null);
  private readonly restoreState = signal<'initial' | 'loading' | 'ready' | 'error'>('initial');
  private pendingRestore: Promise<AuthProfile | null> | null = null;

  readonly profile = this.profileState.asReadonly();
  readonly restoring = computed(() => this.restoreState() === 'loading');
  readonly restoreFailed = computed(() => this.restoreState() === 'error');

  restore(): Promise<AuthProfile | null> {
    if (this.restoreState() === 'ready' || this.restoreFailed()) {
      return Promise.resolve(this.profile());
    }

    this.pendingRestore ??= this.fetchProfile().finally(() => (this.pendingRestore = null));
    return this.pendingRestore;
  }

  retryRestore(): Promise<AuthProfile | null> {
    if (this.restoreFailed()) this.restoreState.set('initial');
    return this.restore();
  }

  async register(credentials: Credentials): Promise<void> {
    await firstValueFrom(this.http.post<AuthProfile>(`${this.url}/register`, credentials));
  }

  async login(credentials: Credentials): Promise<void> {
    const profile = await firstValueFrom(
      this.http.post<AuthProfile>(`${this.url}/login`, credentials, { withCredentials: true }),
    );
    this.profileState.set(profile);
    this.restoreState.set('ready');
  }

  async logout(): Promise<void> {
    await firstValueFrom(
      this.http.post<void>(`${this.url}/logout`, null, { withCredentials: true }),
    );
    this.profileState.set(null);
    this.restoreState.set('ready');
  }

  invalidate(profile: AuthProfile | null): boolean {
    if (!profile || this.profile() !== profile) return false;
    this.profileState.set(null);
    this.restoreState.set('ready');
    return true;
  }

  private async fetchProfile(): Promise<AuthProfile | null> {
    this.restoreState.set('loading');
    try {
      const profile = await firstValueFrom(
        this.http.get<AuthProfile>(`${this.url}/me`, { withCredentials: true, timeout: 10000 }),
      );
      this.profileState.set(profile);
      this.restoreState.set('ready');
      return profile;
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        this.restoreState.set('ready');
      } else {
        this.restoreState.set('error');
      }
      return null;
    }
  }
}
