import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map, take } from 'rxjs/operators'; // ← AÑADIDO take

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) { }

  canActivate() {
    return this.authService.currentUser$.pipe(
      take(1), // ← Toma solo el valor actual
      map(user => {
        // if (user?.role === 'admin') {
        //   return true;
        // }

        if (!user) {
          this.router.navigate(['/login']);
          return false;
        }

        if (user.role === 'admin') {
          return true;
        }

        // Si no es admin, redirige a su área
        const area = (user?.area || '').toLowerCase();
        if (area === 'control') {
          this.router.navigate(['/control']);
        } else if (area === 'sistemas') {
          this.router.navigate(['/sistemas']);
        } else if (area === 'telecomunicaciones') {
          this.router.navigate(['/telecomunicaciones']);
        } else {
          // this.router.navigate(['/login']);
          this.router.navigate(['/dashboard-tv']);
        }
        return false;
      })
    );
  }
}
