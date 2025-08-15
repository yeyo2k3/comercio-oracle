import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const canActivateAuth: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Si usas signal/computed en AuthService, recuerda llamar auth.isLoggedIn()
  try {
    if (auth.isLoggedIn && typeof auth.isLoggedIn === 'function') {
      if (auth.isLoggedIn()) return true;
    } else if (auth.isLoggedIn !== undefined) {
      // si isLoggedIn es un computed signal: auth.isLoggedIn()
      if ((auth as any).isLoggedIn && (auth as any).isLoggedIn()) return true;
    } else if ((auth as any).accessToken) {
      // fallback simple
      return true;
    }
  } catch {
    // ignore
  }

  router.navigateByUrl('/login');
  return false;
};
