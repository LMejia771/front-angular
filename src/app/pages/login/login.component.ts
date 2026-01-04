
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LaravelApiService } from '../../services/laravel-api.service';
import { AuthService } from '../../services/auth.service';

interface LoginResponse {
  success: boolean;
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    area?: string;
  };
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  credentials = { email: '', password: '' };
  error = '';
  loading = false;

  // === RECUPERACIÓN DE CONTRASEÑA ===
  showReset = false;
  resetEmail = '';
  resetLoading = false;
  resetError = '';

  // === REGISTRO ===
  showRegister = false;
  registerLoading = false;
  registerData = {
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    area: ''
  };

  // === FOTO DE PERFIL (AÑADIDO) ===
  photoPreview: string | null = null;
  selectedFile: File | null = null;

  constructor(
    private api: LaravelApiService,
    private authService: AuthService,
    private router: Router
  ) { }

  // === SUBIR FOTO (AÑADIDO) ===
  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => this.photoPreview = e.target.result;
      reader.readAsDataURL(file);
    }
  }

  // === ENVÍO DE ENLACE DE RECUPERACIÓN ===
  sendResetLink() {
    if (!this.resetEmail || !this.resetEmail.includes('@')) {
      this.resetError = 'Ingresa un email válido';
      return;
    }

    this.resetLoading = true;
    this.resetError = '';

    this.api.forgotPassword(this.resetEmail).subscribe({
      next: () => {
        alert('¡Enlace enviado a ' + this.resetEmail + '!');
        this.showReset = false;
        this.resetLoading = false;
        this.resetEmail = '';
      },
      error: (err) => {
        this.resetError = err.error?.message || 'Email no encontrado';
        this.resetLoading = false;
      }
    });
  }

  // === REGISTRO CON FOTO (CORREGIDO) ===
  register() {
    this.registerLoading = true;

    const formData = new FormData();
    formData.append('name', this.registerData.name);
    formData.append('email', this.registerData.email);
    formData.append('password', this.registerData.password);
    formData.append('password_confirmation', this.registerData.password_confirmation);
    formData.append('area', this.registerData.area);

    if (this.selectedFile) {
      formData.append('photo', this.selectedFile);
    }

    this.api.createUser(formData).subscribe({
      next: () => {
        alert('¡Registro exitoso! Ya puedes iniciar sesión');
        this.showRegister = false;
        this.registerLoading = false;
        this.registerData = { name: '', email: '', password: '', password_confirmation: '', area: '' };
        this.selectedFile = null;
        this.photoPreview = null;
      },
      error: (err) => {
        alert(err.error?.message || 'Error al registrarse');
        this.registerLoading = false;
      }
    });
  }

  // === LOGIN CON REDIRECCIÓN POR ÁREA ===
  login() {
    if (!this.credentials.email || !this.credentials.password) {
      this.error = 'Completa todos los campos';
      return;
    }

    this.loading = true;
    this.error = '';

    this.authService.login(this.credentials).subscribe({
      next: (res: LoginResponse) => {
        // localStorage.setItem('token', res.token);
        // localStorage.setItem('user', JSON.stringify(res.user));

        const role = res.user.role;
        const area = (res.user.area || '').toLowerCase().trim();

        if (role === 'admin') {
          this.router.navigate(['/users']);
        } else if (area === 'control') {
          this.router.navigate(['/control']);
        } else if (area === 'sistemas') {
          this.router.navigate(['/sistemas']);
        } else if (area === 'telecomunicaciones') {
          this.router.navigate(['/telecomunicaciones']);
        } else {
          this.router.navigate(['/users']);
        }

        this.loading = false;  //añadido para quitar el loading si todo fue OK
      },
      error: (err) => {
        this.loading = false;

        //Manejo de errores: Esto es lo que faltaba para corregir el error"Uncaught (in promise) Object"
        this.error = err.error?.message || 'Error de conexión';
      }
    });
  }
}