import { Language } from '../../shared/i18n/language';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Eye, EyeOff, LockKeyhole, LucideAngularModule, Mail } from 'lucide-angular';
import { AuthLayout } from './auth-layout';
import { mailDestination } from './auth-navigation';
import { AuthSession } from './auth-session';

@Component({
  selector: 'app-auth-page',
  imports: [AuthLayout, LucideAngularModule, ReactiveFormsModule, RouterLink],
  templateUrl: './auth-page.html',
  styleUrl: './auth-page.scss',
})
export class AuthPage {
  protected readonly t = inject(Language).text;
  protected readonly session = inject(AuthSession);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly registering = signal(false);
  protected readonly passwordVisible = signal(false);
  protected readonly icons = { email: Mail, lock: LockKeyhole, show: Eye, hide: EyeOff };
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly registered = signal(false);
  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(254)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(15), Validators.maxLength(128)],
    }),
  });

  protected switchMode(): void {
    this.registering.update((value) => !value);
    this.registered.set(false);
    this.error.set(null);
    this.resetPassword();
  }

  protected async retrySession(): Promise<void> {
    if (await this.session.retryRestore()) await this.openMail();
  }

  protected async submit(): Promise<void> {
    if (this.submitting() || this.session.restoring()) return;
    const email = this.form.controls.email;
    email.setValue(email.value.trim());
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    this.registered.set(false);
    const credentials = this.form.getRawValue();
    try {
      if (this.registering()) {
        await this.session.register(credentials);
        this.registering.set(false);
        this.resetPassword();
        this.registered.set(true);
      } else {
        await this.session.login(credentials);
        await this.openMail();
      }
    } catch (error) {
      this.error.set(this.errorMessage(error));
    } finally {
      this.submitting.set(false);
    }
  }

  private resetPassword(): void {
    this.passwordVisible.set(false);
    this.form.controls.password.reset();
  }

  private openMail(): Promise<boolean> {
    return this.router.navigateByUrl(
      mailDestination(this.route.snapshot.queryParamMap.get('returnUrl')),
      {
        replaceUrl: true,
      },
    );
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) return 'Incorrect email address or password.';
      if (error.status === 409) return 'An account with this email address already exists.';
      if (error.status === 400) return 'Check your email address and password.';
    }
    return 'Could not reach the server. Try again.';
  }
}
