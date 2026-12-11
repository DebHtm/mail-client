import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { SERVER_API_BASE_URL } from '../../../server-api.config';
import { SessionHttp } from '../../auth/session-http';
import type { Mail } from '../models/mail';
import type { ComposeMailRequest, ReplyRequest } from '../models/mail-commands';
import type { MovableFolder } from '../models/mail-folder';

@Injectable({ providedIn: 'root' })
export class MailApi {
  private readonly http = inject(SessionHttp);
  private readonly url = `${inject(SERVER_API_BASE_URL)}/emails`;

  fetchMails(): Observable<readonly Mail[]> {
    return this.http.request<Mail[]>('GET', this.url);
  }

  fetchMail(id: string): Observable<Mail> {
    return this.http.request<Mail>('GET', this.mailUrl(id));
  }

  createMail(values: ComposeMailRequest): Observable<Mail> {
    return this.http.request<Mail>('POST', this.url, this.composeBody(values));
  }

  updateDraft(id: string, values: ComposeMailRequest): Observable<Mail> {
    return this.patch(id, 'draft', this.composeBody(values));
  }

  reschedule(id: string, scheduledAt: string): Observable<Mail> {
    return this.patch(id, 'schedule', { scheduledAt });
  }

  cancelSchedule(id: string): Observable<Mail> {
    return this.http.request<Mail>('DELETE', `${this.mailUrl(id)}/schedule`);
  }

  reply({ mailId, body }: ReplyRequest): Observable<Mail> {
    return this.http.request<Mail>('POST', `${this.mailUrl(mailId)}/replies`, { body });
  }

  assignSpace(id: string, spaceId: string | null): Observable<Mail> {
    return this.patch(id, 'space', { spaceId });
  }

  move(id: string, folder: MovableFolder): Observable<Mail> {
    return this.patch(id, 'folder', { folder });
  }

  markRead(id: string): Observable<Mail> {
    return this.patch(id, 'read');
  }

  trash(id: string): Observable<Mail> {
    return this.patch(id, 'trash');
  }

  restore(id: string): Observable<Mail> {
    return this.patch(id, 'restore');
  }

  deleteMail(id: string): Observable<void> {
    return this.http.request<void>('DELETE', this.mailUrl(id));
  }

  private patch(id: string, action: string, body?: unknown): Observable<Mail> {
    return this.http.request<Mail>('PATCH', `${this.mailUrl(id)}/${action}`, body);
  }

  private composeBody({ files, ...values }: ComposeMailRequest) {
    const message = { ...values, spaceId: values.spaceId || null };
    if (!files?.length) return message;
    const body = new FormData();
    body.append('message', JSON.stringify(message));
    for (const file of files) body.append('files', file);
    return body;
  }

  private mailUrl(id: string): string {
    return `${this.url}/${encodeURIComponent(id)}`;
  }
}
