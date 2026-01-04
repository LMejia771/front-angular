import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="header-logout" *ngIf="authService.currentUser$ | async as user">
      <button (click)="logout()" class="btn-logout">
        Cerrar Sesión ({{ user.name }})
      </button>
    </div>
  `,
  styles: [`
    .header-logout {
      position: fixed;
      top: 20px;
      right: 30px;
      z-index: 9999;
    }
    .btn-logout {
      background: linear-gradient(135deg, #e74c3c, #c0392b);
      color: white;
      border: none;
      padding: 14px 28px;
      border-radius: 50px;
      font-weight: 700;
      font-size: 1rem;
      cursor: pointer;
      box-shadow: 0 8px 25px rgba(231, 76, 60, 0.5);
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .btn-logout:hover {
      background: linear-gradient(135deg, #c0392b, #a93226);
      transform: translateY(-4px);
      box-shadow: 0 15px 35px rgba(231, 76, 60, 0.7);
    }
  `]
})
export class HeaderComponent {
  constructor(public authService: AuthService) { }

  logout() {
    if (confirm('¿Cerrar sesión?')) {
      this.authService.logout();
    }
  }
}