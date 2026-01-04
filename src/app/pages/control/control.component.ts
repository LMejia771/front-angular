import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-control',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './control.component.html',
  styleUrls: ['./control.component.scss']
})
export class ControlComponent implements OnInit {

  datosUsuario: any = null;
  materiasHabilitadas: any[] = [];
  cargando: boolean = true;
  private readonly STORAGE_URL = 'http://192.168.0.104:8000/storage/';

  constructor(
    public authService: AuthService,
    private apiService: ApiService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.cargarPerfilYConfiguracion();
  }

  cargarPerfilYConfiguracion(): void {
    this.cargando = true;
    this.authService.currentUser$.subscribe({
      next: (user: any) => {
        if (user) {
          this.datosUsuario = user;
          console.log('DATOS RECIBIDOS EN ÁREA CONTROL:', this.datosUsuario);

          // Ajuste de URL de foto para Veimar
          if (this.datosUsuario.photo && !this.datosUsuario.photo.startsWith('http')) {
            this.datosUsuario.photo = `${this.STORAGE_URL}${this.datosUsuario.photo}`;
          }

          // PRIORIDAD: Materias directas (Como se ve en tu captura de gestión de usuarios)
          if (this.datosUsuario.subjects && this.datosUsuario.subjects.length > 0) {
            this.materiasHabilitadas = this.datosUsuario.subjects;
            this.cargando = false;
          }
          // FALLBACK: Si no tiene materias directas, buscamos por semestre en el área
          else if (this.datosUsuario.semestre) {
            this.obtenerMateriasDelArea();
          }
          else {
            this.materiasHabilitadas = [];
            this.cargando = false;
          }
        }
      },
      error: (err) => {
        console.error('Error al recuperar usuario:', err);
        this.cargando = false;
      }
    });
  }

  obtenerMateriasDelArea(): void {
    // Filtramos por el área 'Control'
    this.apiService.getDatosRegistro('Control').subscribe({
      next: (res: any) => {
        const todosLosSemestres = res.data || res;
        const semestreMatch = todosLosSemestres.find((s: any) =>
          s.name.trim().toLowerCase() === this.datosUsuario.semestre?.trim().toLowerCase()
        );
        this.materiasHabilitadas = semestreMatch ? semestreMatch.subjects : [];
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar configuración del área:', err);
        this.cargando = false;
      }
    });
  }
  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      this.authService.updateProfilePhoto(file).subscribe({
        next: (res) => alert('¡Foto de perfil actualizada en Control!'),
        error: (err) => console.error('Error al subir foto', err)
      });
    }
  }
  unirseALaClase(materia: any): void {
    this.router.navigate(['/dashboard-tv'], {
      queryParams: {
        materiaId: materia.id,
        materiaNombre: materia.name,
        modo: 'live',
        area: 'Control'
      }
    });
  }

  verGrabaciones(materia: any): void {
    this.router.navigate(['/dashboard-tv'], {
      queryParams: {
        materiaId: materia.id,
        materiaNombre: materia.name,
        modo: 'recordings',
        area: 'Control'
      }
    });
  }

  goToTvDashboard(): void {
    this.router.navigate(['/dashboard-tv']);
  }

  logout(): void {
    if (confirm('¿Deseas cerrar tu sesión académica?')) {
      this.authService.logout();
    }
  }
}