import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, defer, throwError, type Observable } from 'rxjs';
import { AuthSession } from './auth-session';

@Injectable({ providedIn: 'root' })
export class SessionHttp {
  private readonly http = inject(HttpClient);
  private readonly session = inject(AuthSession);
  private readonly router = inject(Router);

  request<T>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, body?: unknown): Observable<T> {
    return defer(() => {
      const profile = this.session.profile();
      return this.http.request<T>(method, url, { body, withCredentials: true }).pipe(
        catchError((error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 401 && this.session.invalidate(profile)) {
            void this.router.navigate(['/login'], {
              queryParams: { returnUrl: this.router.url },
              replaceUrl: true,
            });
          }
          return throwError(() => error);
        }),
      );
    });
  }
}
