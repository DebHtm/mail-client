import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Mail } from '../models/mail';

@Injectable({
  providedIn: 'root',
})
export class MailApi {
  private readonly apiUrl = 'http://localhost:3000/emails';

  constructor(private http: HttpClient) {}

  fetchMails(): Observable<Mail[]> {
    return this.http.get<Mail[]>(this.apiUrl);
  }

  fetchMail(id: string): Observable<Mail> {
    return this.http.get<Mail>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }
}
