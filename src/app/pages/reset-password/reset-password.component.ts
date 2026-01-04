import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LaravelApiService } from '../../services/laravel-api.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss']
})
export class ResetPasswordComponent implements OnInit {
  form = {
    token: '',
    email: '',
    password: '',
    password_confirmation: ''
  };

  loading = false;
  error = '';
  success = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: LaravelApiService
  ) {}

  ngOnInit() {
    this.form.token = this.route.snapshot.queryParamMap.get('token') || '';
    this.form.email = this.route.snapshot.queryParamMap.get('email') || '';
  }

  reset() {
    if (!this.form.token || !this.form.email) {
      this.error = 'Enlace inválido';
      return;
    }

    if (this.form.password !== this.form.password_confirmation) {
      this.error = 'Las contraseñas no coinciden';
      return;
    }

    if (this.form.password.length < 8) {
      this.error = 'Mínimo 8 caracteres';
      return;
    }

    this.loading = true;
    this.error = '';

    this.api.resetPassword(this.form).subscribe({
      next: () => {
        this.success = true;
        this.loading = false;
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 3000);
      },
      error: (err) => {
        this.error = err.error?.message || 'Token inválido o expirado';
        this.loading = false;
      }
    });
  }
}