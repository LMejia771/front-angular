import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-professor-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './professor-login.component.html',
  styleUrls: ['./professor-login.component.scss']
})
export class ProfessorLoginComponent {
  form = { email: '', password: '' };
  error = '';
  loading = false;
  constructor(private authService: AuthService, private router: Router) { }

  login() {

    this.error = '';
    this.loading = true;

    this.authService.login({
      email: this.form.email,
      password: this.form.password
    }).subscribe({
      next: (res) => {
        if (res.user.role === 'admin' || res.user.role === 'professor') {
          console.log('Login exitoso: redirigiendo a panel de profesor');
          this.router.navigate(['/professor-dashboard']);
        } else {
          this.error = 'Solo profesores o admins';
          this.authService.logout();
        }
      },
      error: (err) => {
        this.loading = false;
        // Gracias a la corrección del interceptor, ahora este bloque SÍ recibirá el error 401
        console.error('Error capturado en el componente:', err);

        if (err.status === 401) {
          this.error = 'Correo o contraseña incorrectos. Por favor, verifica tus datos.';
          this.form.password = '';
        } else {
          this.error = err.error?.message || 'Error de conexión con el servidor';
        }
      }
    });
  }
}