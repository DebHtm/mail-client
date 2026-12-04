import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { MailApi } from './mail-api';
import { MAIL_API_BASE_URL } from './mail-api.config';
import { fromMailDto, toMailDto } from './mail-dto';
import { makeMail } from '../testing/mail-fixtures';

describe('MailApi adapter', () => {
  it('normalizes numeric IDs and legacy embedded spaces', () => {
    const dto = {
      ...toMailDto(makeMail()),
      id: 12,
      space: { id: 34, label: 'Работа', color: 'purple' as const },
    };
    expect(fromMailDto(dto)).toEqual({
      ...makeMail(),
      id: '12',
      space: { id: '34', name: 'Работа', color: 'purple' },
    });
    expect(fromMailDto({ ...dto, folder: undefined }).folder).toBe('drafts');
  });

  it('uses the configured base URL, encodes IDs and sends a flat POST body', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MAIL_API_BASE_URL, useValue: '/api' },
      ],
    });
    const api = TestBed.inject(MailApi);
    const http = TestBed.inject(HttpTestingController);
    const created = firstValueFrom(api.createMail(makeMail()));
    const post = http.expectOne('/api/emails');
    expect(post.request.body.recipient).toBe('me@example.com');
    expect(post.request.body.mail).toBeUndefined();
    post.flush(toMailDto(makeMail()));
    await created;
    const deleting = firstValueFrom(api.deleteMail('a/b'));
    const request = http.expectOne('/api/emails/a%2Fb');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    await deleting;
    http.verify();
  });
});
