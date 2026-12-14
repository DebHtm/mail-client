import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';
import { makeMail } from './features/mail/testing/mail-fixtures';

describe('App routing', () => {
  const authUrl = 'http://localhost:3001/auth';
  const profile = { id: 'user-1', email: 'alex@example.com', createdAt: '2026-12-09T10:00:00Z' };

  async function setup() {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    return {
      fixture,
      root: fixture.nativeElement as HTMLElement,
      router: TestBed.inject(Router),
      http: TestBed.inject(HttpTestingController),
    };
  }

  function submitCredentials(root: HTMLElement, email: string, password: string): void {
    for (const [id, value] of [
      ['auth-email', email],
      ['auth-password', password],
    ]) {
      const input = root.querySelector<HTMLInputElement>(`#${id}`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    root
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  it('switches the sign-in screen to Ukrainian and saves the language', async () => {
    const { fixture, root, router, http } = await setup();
    const navigation = router.navigateByUrl('/login');
    const session = await vi.waitFor(() => http.expectOne(`${authUrl}/me`));
    session.flush(null, { status: 401, statusText: 'Unauthorized' });
    await navigation;
    fixture.detectChanges();

    const document = TestBed.inject(DOCUMENT);
    const picker = root.querySelector<HTMLSelectElement>('app-language-switch select')!;
    expect(picker.value).toBe('en');
    try {
      picker.value = 'uk';
      picker.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      expect(root.querySelector('#auth-title')?.textContent).toBe('Увійти до пошти');
      expect(document.documentElement.lang).toBe('uk');
      expect(document.defaultView?.localStorage.getItem('mail-client.language')).toBe('uk');
    } finally {
      picker.value = 'en';
      picker.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      document.defaultView?.localStorage.removeItem('mail-client.language');
    }
    http.verify();
  });

  it('restores the session before opening a direct mail URL', async () => {
    const { fixture, root, router, http } = await setup();
    const navigation = router.navigateByUrl('/mail?folder=trash');
    const session = await vi.waitFor(() => http.expectOne(`${authUrl}/me`));
    expect(session.request.withCredentials).toBe(true);
    http.expectNone('http://localhost:3001/emails');
    session.flush(profile);
    await navigation;
    fixture.detectChanges();
    http.expectOne('http://localhost:3001/emails').flush([]);
    http.expectOne('http://localhost:3001/spaces').flush([]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.querySelector('app-mail-layout app-mail-header')).not.toBeNull();
    expect(root.querySelector('.mail-header__email')?.textContent).toBe(profile.email);
    expect(root.querySelector('.sidebar__link--active')?.textContent).toContain('Trash');
    http.verify();
  });

  it('registers, returns to the requested mail URL after login, and leaves mail on logout', async () => {
    const { fixture, root, router, http } = await setup();
    const returnUrl = '/mail/mail-1?folder=trash';
    const navigation = router.navigateByUrl(returnUrl);
    const restore = await vi.waitFor(() => http.expectOne(`${authUrl}/me`));
    restore.flush(null, { status: 401, statusText: 'Unauthorized' });
    await navigation;
    fixture.detectChanges();

    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe(returnUrl);
    expect(root.querySelector('app-mail-layout')).toBeNull();
    http.expectNone('http://localhost:3001/emails');

    root.querySelector<HTMLAnchorElement>('.auth-form__link--recovery')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe(returnUrl);
    expect(root.querySelector('#auth-title')?.textContent).toBe('Sign-in help');

    root.querySelector<HTMLAnchorElement>('.auth-help__back')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.querySelector('#auth-title')?.textContent).toBe('Sign in to Mail');

    const passwordInput = root.querySelector<HTMLInputElement>('#auth-password')!;
    root.querySelector<HTMLButtonElement>('.auth-form__visibility')!.click();
    fixture.detectChanges();
    expect(passwordInput.type).toBe('text');

    root.querySelector<HTMLButtonElement>('.auth-form__footer button')!.click();
    fixture.detectChanges();
    expect(passwordInput.type).toBe('password');

    const password = 'a valid test passphrase';
    submitCredentials(root, profile.email, password);
    const registration = http.expectOne({ method: 'POST', url: `${authUrl}/register` });
    expect(registration.request.body).toEqual({ email: profile.email, password });
    registration.flush(profile, { status: 201, statusText: 'Created' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.querySelector('p[role="status"]')?.textContent).toContain('Account created');
    expect(root.querySelector<HTMLInputElement>('#auth-password')?.value).toBe('');

    submitCredentials(root, profile.email, password);
    const login = http.expectOne({ method: 'POST', url: `${authUrl}/login` });
    expect(login.request.withCredentials).toBe(true);
    login.flush(profile);
    const emails = await vi.waitFor(() => {
      fixture.detectChanges();
      return http.expectOne('http://localhost:3001/emails');
    });
    emails.flush([]);
    http.expectOne('http://localhost:3001/spaces').flush([]);
    await fixture.whenStable();
    expect(router.url).toBe(returnUrl);
    expect(root.querySelector('.mail-header__email')?.textContent).toBe(profile.email);

    root.querySelector<HTMLButtonElement>('.mail-header__logout')!.click();
    const logout = http.expectOne({ method: 'POST', url: `${authUrl}/logout` });
    expect(logout.request.withCredentials).toBe(true);
    logout.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(router.url).toBe('/login');
    expect(root.querySelector('app-mail-layout')).toBeNull();
    expect(root.querySelector('#auth-title')?.textContent).toBe('Sign in to Mail');
    http.verify();
  });

  it('updates the visible inbox and stops refreshing after logout', async () => {
    const { fixture, root, router, http } = await setup();
    const document = TestBed.inject(DOCUMENT);
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    try {
      const emails = 'http://localhost:3001/emails';
      const navigation = router.navigateByUrl('/mail');
      const session = await vi.waitFor(() => http.expectOne(`${authUrl}/me`));
      session.flush(profile);
      await navigation;
      fixture.detectChanges();
      http.expectOne(emails).flush([]);
      http.expectOne('http://localhost:3001/spaces').flush([]);
      await fixture.whenStable();

      visibility.mockReturnValue('hidden');
      await vi.advanceTimersByTimeAsync(15_000);
      http.expectNone(emails);

      visibility.mockReturnValue('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      const incoming = makeMail({ id: 'incoming', subject: 'New incoming mail', isRead: false });
      http.expectOne(emails).flush([incoming]);
      await fixture.whenStable();
      fixture.detectChanges();
      expect(root.querySelector('.mail-card__subject')?.textContent).toBe(incoming.subject);

      await vi.advanceTimersByTimeAsync(15_000);
      const refresh = http.expectOne(emails);
      await vi.advanceTimersByTimeAsync(15_000);
      http.expectNone(emails);
      refresh.flush(null, { status: 503, statusText: 'Service Unavailable' });
      await fixture.whenStable();
      fixture.detectChanges();
      expect(root.querySelector('.mail-card__subject')?.textContent).toBe(incoming.subject);

      await vi.advanceTimersByTimeAsync(15_000);
      const pendingRefresh = http.expectOne(emails);
      root.querySelector<HTMLButtonElement>('.mail-header__logout')!.click();
      http.expectOne(`${authUrl}/logout`).flush(null, { status: 204, statusText: 'No Content' });
      await fixture.whenStable();
      expect(router.url).toBe('/login');
      expect(pendingRefresh.cancelled).toBe(true);
      await vi.advanceTimersByTimeAsync(15_000);
      document.dispatchEvent(new Event('visibilitychange'));
      http.expectNone(emails);
      http.verify();
    } finally {
      visibility.mockRestore();
      vi.useRealTimers();
    }
  });

  it('allows retrying a failed session check without opening mail', async () => {
    const { fixture, root, router, http } = await setup();
    const navigation = router.navigateByUrl('/mail');
    const restore = await vi.waitFor(() => http.expectOne(`${authUrl}/me`));
    restore.flush(null, { status: 503, statusText: 'Service Unavailable' });
    await navigation;
    fixture.detectChanges();

    expect(root.querySelector('app-mail-layout')).toBeNull();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Could not check');
    root.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    http.expectOne(`${authUrl}/me`).flush(null, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.querySelector('[role="alert"]')).toBeNull();
    expect(root.querySelector('#auth-title')?.textContent).toBe('Sign in to Mail');
    http.verify();
  });

  it('clears the catalog on session expiry and loads a fresh one after login', async () => {
    const { fixture, root, router, http } = await setup();
    const navigation = router.navigateByUrl('/mail');
    const restore = await vi.waitFor(() => http.expectOne(`${authUrl}/me`));
    restore.flush(profile);
    await navigation;
    fixture.detectChanges();
    http.expectOne('http://localhost:3001/emails').flush([]);
    const spaces = 'http://localhost:3001/spaces';
    http.expectOne(spaces).flush([{ id: 'private-a', name: 'Private A', color: 'teal' }]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.textContent).toContain('Private A');

    root.querySelector<HTMLButtonElement>('.sidebar__section button')!.click();
    fixture.detectChanges();
    const name = root.querySelector<HTMLInputElement>('#space-name')!;
    name.value = 'New space';
    name.dispatchEvent(new Event('input'));
    name.closest('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    http.expectOne({ method: 'POST', url: spaces }).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/mail');
    expect(root.querySelector('app-mail-layout')).toBeNull();

    const nextProfile = { ...profile, id: 'user-2', email: 'next@example.com' };
    submitCredentials(root, nextProfile.email, 'a valid test passphrase');
    http.expectOne(`${authUrl}/login`).flush(nextProfile);
    const nextCatalog = await vi.waitFor(() => {
      fixture.detectChanges();
      return http.expectOne(spaces);
    });
    nextCatalog.flush([]);
    http.expectOne('http://localhost:3001/emails').flush([]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.querySelector('.mail-header__email')?.textContent).toBe(nextProfile.email);
    expect(root.textContent).not.toContain('Private A');
    http.verify();
  });
});
