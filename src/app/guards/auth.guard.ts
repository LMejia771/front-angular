
import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const AuthGuard: CanActivateFn = () => {
  // Inyectamos las dependencias. Esto reemplaza el constructor y el @Injectable.
  const authService = inject(AuthService);
  const router = inject(Router);

  // Lógica de chequeo: la misma que tenías antes.
  if (authService.isLoggedIn()) {
    return true;
  }

  // Redirección
  router.navigate(['/login']);
  return false;
};