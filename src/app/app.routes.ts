import { Routes } from '@angular/router';
import { DashboardTvComponent } from './pages/dashboard-tv/dashboard-tv.component';
import { LoginComponent } from './pages/login/login.component';
import { UsersComponent } from './pages/users/users.component';
import { AuthGuard } from './guards/auth.guard';
import { ControlComponent } from './pages/control/control.component';
import { SistemasComponent } from './pages/sistemas/sistemas.component';
import { TelecomunicacionesComponent } from './pages/telecomunicaciones/telecomunicaciones.component';
import { ProfessorLoginComponent } from './pages/professor-login/professor-login.component';
import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from './services/auth.service';
import { RegistroComponent } from './components/registro/registro.component';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) { }

  canActivate(): boolean {

    const user = this.authService.getCurrentUser();
    if (user && user.role === 'admin') {
      return true;
    } else {
      this.router.navigate(['/login']);
      return false;
    }
  }
}

export const routes: Routes = [
  // RUTA POR DEFECTO
  // { path: '', redirectTo: 'login', pathMatch: 'full' },

  // 1. Declaramos la puerta de entrada (Pública)
  //{ path: 'register', component: RegisterComponent },

  // 2. Tu RUTA POR DEFECTO original (Intenta ir al dashboard)
  { path: '', redirectTo: 'dashboard-tv', pathMatch: 'full' },

  // { path: '', redirectTo: 'dashboard-tv', pathMatch: 'full' },

  // RUTAS PÚBLICAS
  { path: 'registro', component: RegistroComponent },
  { path: 'login', component: LoginComponent },
  { path: 'professor-login', component: ProfessorLoginComponent },
  { path: 'professor-register', loadComponent: () => import('./pages/professor-register/professor-register.component').then(m => m.ProfessorRegisterComponent) },

  // RUTAS PROTEGIDAS
  // { path: 'dashboard-tv', component: DashboardTvComponent, canActivate: [AuthGuard] },
  { path: 'dashboard-tv', component: DashboardTvComponent, canActivate: [AuthGuard] },
  { path: 'professor-dashboard', loadComponent: () => import('./pages/professor-dashboard/professor-dashboard.component').then(m => m.ProfessorDashboardComponent), canActivate: [AuthGuard] },

  { path: 'upload-document', loadComponent: () => import('./pages/upload-document/upload-document.component').then(m => m.UploadDocumentComponent), canActivate: [AuthGuard] },

  // RUTA ADMIN (protegida)
  { path: 'users', component: UsersComponent, canActivate: [AdminGuard] },

  // RUTAS POR ÁREA
  { path: 'control', loadComponent: () => import('./pages/control/control.component').then(m => m.ControlComponent), canActivate: [AuthGuard] },
  { path: 'sistemas', loadComponent: () => import('./pages/sistemas/sistemas.component').then(m => m.SistemasComponent), canActivate: [AuthGuard] },
  { path: 'telecomunicaciones', loadComponent: () => import('./pages/telecomunicaciones/telecomunicaciones.component').then(m => m.TelecomunicacionesComponent), canActivate: [AuthGuard] },

  // {

  //   path: 'materias',
  //   canActivate: [AdminGuard],
  //   loadComponent: () => import('./pages/materias/materias.component').then(m => m.MateriasComponent)

  // },

  // CUALQUIER OTRA RUTA
  { path: '**', redirectTo: 'login' },
];