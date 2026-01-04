import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-sistemas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sistemas.component.html',
  styleUrls: ['./sistemas.component.scss']
})
export class SistemasComponent implements OnInit {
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
          if (this.datosUsuario.photo && !this.datosUsuario.photo.startsWith('http')) {
            this.datosUsuario.photo = `${this.STORAGE_URL}${this.datosUsuario.photo}`;
          }
          if (this.datosUsuario.subjects && this.datosUsuario.subjects.length > 0) {
            this.materiasHabilitadas = this.datosUsuario.subjects;
            this.cargando = false;
          } else {
            this.obtenerMateriasDelArea();
          }
        }
      },
      error: () => this.cargando = false
    });
  }

  goToTvDashboard(): void {
    this.router.navigate(['/dashboard-tv']);
  }

  obtenerMateriasDelArea(): void {
    this.apiService.getDatosRegistro('Sistemas').subscribe({
      next: (res: any) => {
        const todos = res.data || res;
        const match = todos.find((s: any) => s.name.trim().toLowerCase() === this.datosUsuario.semestre?.trim().toLowerCase());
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
    this.router.navigate(['/dashboard-tv'], { queryParams: { materiaId: materia.id, materiaNombre: materia.name, modo: 'live', area: 'Sistemas' } });
  }

  verGrabaciones(materia: any): void {
    this.router.navigate(['/dashboard-tv'], { queryParams: { materiaId: materia.id, materiaNombre: materia.name, modo: 'recordings', area: 'Sistemas' } });
  }

  logout(): void {
    if (confirm('¿Deseas cerrar tu sesión de Sistemas?')) this.authService.logout();
  }
}