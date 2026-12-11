import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { MailApi } from './mail-api';
import { provideRouter } from '@angular/router';
import { SERVER_API_BASE_URL } from '../../../server-api.config';
import { makeMail } from '../testing/mail-fixtures';

describe('MailApi', () => {
  it('shares the NestJS base URL and sends only the editor fields and session cookie', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: SERVER_API_BASE_URL, useValue: '/api' },
      ],
    });
    const api = TestBed.inject(MailApi);
    const http = TestBed.inject(HttpTestingController);
    const requestBody = { recipient: 'me@example.com', subject: '', body: '', spaceId: '', folder: 'drafts' } as const;
    const created = firstValueFrom(api.createMail(requestBody));
    const post = http.expectOne('/api/emails');
    expect(post.request.body).toEqual({ ...requestBody, spaceId: null });
    expect(post.request.withCredentials).toBe(true);
    post.flush(makeMail());
    await created;
    const deleting = firstValueFrom(api.deleteMail('a/b'));
    const request = http.expectOne('/api/emails/a%2Fb');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    await deleting;
    http.verify();
  });
});
