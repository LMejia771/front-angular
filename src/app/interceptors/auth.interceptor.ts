import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  // Se usa la clave 'token' tal como la definiste [cite: 2025-12-17]
  const token = localStorage.getItem('token');

  console.log('Interceptor: Revisando acceso para', req.url);

  let authReq = req;

  if (token) {
    // Clonamos la petición para añadir el Bearer Token que probamos en Postman [cite: 2025-12-17]
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
        'Accept': 'application/json' // Crucial para recibir errores de Laravel en JSON [cite: 2025-12-17]
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // MODIFICACIÓN: Si el error es 401, solo redirigimos si NO estamos intentando loguearnos.
      // Esto evita el bucle de redirección en professor-login.
      if (error.status === 401) {
        const isLoginRequest = req.url.includes('/api/login');

        if (!isLoginRequest) {
          console.warn('Sesión expirada o token inválido. Redirigiendo...');
          localStorage.removeItem('token');
          localStorage.removeItem('user_role'); // Limpieza extra de seguridad
          router.navigate(['/login']);
        } else {
          console.error('Credenciales incorrectas en el login.');
        }
      }
      return throwError(() => error);
    })
  );
};