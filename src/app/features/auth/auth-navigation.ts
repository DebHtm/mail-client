import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthSession } from './auth-session';

export function mailDestination(returnUrl: string | null): string {
  return returnUrl && /^\/mail(?:[/?#]|$)/.test(returnUrl) ? returnUrl : '/mail';
}

export const requireSession: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  const profile = await inject(AuthSession).restore();
  return profile
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export const requireGuest: CanActivateFn = async (route) => {
  const router = inject(Router);
  const profile = await inject(AuthSession).restore();
  return profile ? router.parseUrl(mailDestination(route.queryParamMap.get('returnUrl'))) : true;
};
