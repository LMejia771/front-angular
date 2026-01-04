import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-telecomunicaciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './telecomunicaciones.component.html',
  styleUrls: ['./telecomunicaciones.component.scss']
})
export class TelecomunicacionesComponent implements OnInit {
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

          // Tratamiento de la foto
          if (this.datosUsuario.photo && !this.datosUsuario.photo.startsWith('http')) {
            this.datosUsuario.photo = `${this.STORAGE_URL}${this.datosUsuario.photo}`;
          }

          // Carga de materias (Prioridad: relación directa cargada en AuthController)
          if (this.datosUsuario.subjects && this.datosUsuario.subjects.length > 0) {
            this.materiasHabilitadas = this.datosUsuario.subjects;
            this.cargando = false;
          } else {
            this.obtenerMateriasPorArea();
          }
        }
      },
      error: () => this.cargando = false
    });
  }

  obtenerMateriasPorArea(): void {
    this.apiService.getDatosRegistro('Telecomunicaciones').subscribe({
      next: (res: any) => {
        const data = res.data || res;
        const match = data.find((s: any) => s.name.trim().toLowerCase() === this.datosUsuario.semestre?.trim().toLowerCase());
        this.materiasHabilitadas = match ? match.subjects : [];
        this.cargando = false;
      },
      error: () => this.cargando = false
    });
  }

  onFileSelected(event: any): void {
    // 1. Capturamos el archivo desde el evento del input
    const file: File = event.target.files[0];

    if (file) {
      // 2. Llamamos al método que añadimos a tu AuthService original
      this.authService.updateProfilePhoto(file).subscribe({
        next: (res) => {
          // Al tener éxito, el BehaviorSubject del AuthService actualizará 
          // automáticamente 'datosUsuario' en este componente.
          alert('¡Foto de perfil actualizada correctamente!');
        },
        error: (err) => {
          console.error('Error al subir la foto:', err);
          alert('No se pudo actualizar la foto. Intenta de nuevo.');
        }
      });
    }
  }
  unirseALaClase(materia: any): void {
    this.router.navigate(['/dashboard-tv'], { queryParams: { materiaId: materia.id, modo: 'live', area: 'Telecomunicaciones' } });
  }

  verGrabaciones(materia: any): void {
    this.router.navigate(['/dashboard-tv'], { queryParams: { materiaId: materia.id, modo: 'recordings', area: 'Telecomunicaciones' } });
  }

  // ESTA ES LA FUNCIÓN QUE CORRIGE EL ERROR Property 'goToTvDashboard'
  goToTvDashboard(): void {
    this.router.navigate(['/dashboard-tv']);
  }

  logout(): void {
    if (confirm('¿Cerrar sesión de Telecomunicaciones?')) this.authService.logout();
  }
}