import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LaravelApiService } from '../../services/laravel-api.service';
import { AuthService } from '../../services/auth.service';
import { GrabacionesService } from '../../services/grabaciones.service'; // Ajusta la ruta

@Component({
  selector: 'app-dashboard-tv',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard-tv.component.html',
  styleUrls: ['./dashboard-tv.component.scss']
})
export class DashboardTvComponent implements OnInit {
  // --- Estado de Materias ---
  materias: any[] = []; // Materias cargadas desde Laravel
  userArea: string = ''; // Área del usuario actual
  currentUser: any = null; // Información del usuario (Inicialización Corregida)
  loading: boolean = false;

  // --- Estado de Navegación (10-Foot UI) ---
  selectedMateriaIndex = 0;

  constructor(private api: LaravelApiService, public authService: AuthService, private grabacionesService: GrabacionesService) { }

  ngOnInit(): void {

    // 1. Inicialización de Usuario y Área
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user; // <-- Asignar el usuario
      if (user?.area) {
        this.userArea = user.area;
      }
    });

    // 2. Carga inicial de datos
    this.cargarDatos();

    // 3. Refrescar cada 30 minutos
    setInterval(() => this.cargarDatos(), 1800000);
  }
  // === SOLUCIÓN AL ERROR TS2339: DEFINICIÓN DE LA FUNCIÓN ===
  cargarDatos(): void {
    this.loading = true;
    // Usamos el servicio que conecta con nuestro nuevo controlador de Laravel [cite: 2025-12-17]
    this.grabacionesService.getGrabacionesPorUsuario().subscribe({
      next: (res) => {
        this.materias = res.data || [];
        this.loading = false;
        console.log('Materias actualizadas desde el servidor:', this.materias);
      },
      error: (err) => {
        this.loading = false;
        console.error('Error al sincronizar con Laravel:', err);
        // Si falla el nuevo servicio, intentamos el respaldo antiguo [cite: 2025-11-14]
        this.loadMaterias();
      }
    });
  }


  // Devuelve las materias filtradas por el área del usuario
  getMateriasDelUsuario(): any[] {
    if (!this.userArea || this.materias.length === 0) return [];

    const areaUsuario = this.userArea.trim().toLowerCase();
    const filteredMaterias = this.materias.filter(materia => {
      if (!materia.area) return false;
      return materia.area.trim().toLowerCase() === areaUsuario;
    });

    // Asegura que el índice de selección no exceda el límite
    if (this.selectedMateriaIndex >= filteredMaterias.length) {
      this.selectedMateriaIndex = Math.max(0, filteredMaterias.length - 1);
    }
    return filteredMaterias;
  }

  loadMaterias() {
    this.api.getSubjects().subscribe(res => {
      this.materias = res.data || [];
    });
  }

  // NAVEGACIÓN CON FLECHAS (10-Foot UI)
  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    const materias = this.getMateriasDelUsuario();
    const count = materias.length;

    if (count === 0) return;

    switch (event.key) {
      case 'ArrowLeft':
        this.selectedMateriaIndex = (this.selectedMateriaIndex - 1 + count) % count;
        event.preventDefault();
        break;
      case 'ArrowRight':
        this.selectedMateriaIndex = (this.selectedMateriaIndex + 1) % count;
        event.preventDefault();
        break;
      case 'Enter':
        // Abre el stream de la materia seleccionada por teclado
        const materia = materias[this.selectedMateriaIndex];
        if (materia?.stream_name) {
          this.goToStream(materia.stream_name);
          event.preventDefault();
        }
        break;
    }
  }

  goToStream(streamName: string) {
    window.open(`http://192.168.0.111:5080/LiveApp/play.html?name=${streamName}`, '_blank');
  }

  // === FUNCIÓN AÑADIDA: Reproducir Grabación (CORRECCIÓN ERROR 3) ===
  playRecording(vodName: string) {
    if (!vodName) {
      alert('No hay grabación disponible');
      return;
    }
    // Abre el video directamente desde AMS con el nombre de archivo REAL.
    window.open(`http://192.168.0.111:5080/LiveApp/streams/${vodName}`, '_blank');
  }


  // === FUNCIÓN DEL BOTÓN "GRABACIONES" – VERSIÓN FINAL Y VARIABLE ===
  goToRecordings(subject: any) {
    // 1. Obtenemos el Stream ID (ej: electronica_53)
    const streamName = subject.stream_name;

    if (!streamName) {
      alert('Error: Stream ID de materia no definido. No se puede buscar grabación.');
      return;
    }

    // 2. Llamamos al backend (Laravel) para que nos diga el nombre del archivo REAL más reciente.
    this.api.getLatestRecordingUrl(streamName).subscribe({
      next: (res) => {
        if (res && res.url) {
          // El backend devuelve el nombre completo del archivo (ej: electronica_53-2025-12-11_14-25-00.mp4)
          // 3. Reproducimos el nombre REAL devuelto por la API.
          this.playRecording(res.url);
        } else {
          // Laravel devolvió null (No hay grabaciones recientes para ese stream ID)
          alert('No se encontró una grabación reciente para esta materia.');
        }
      },
      error: (err) => {
        console.error('Error al buscar grabación al backend:', err);
        alert('Error  de búsqueda de grabaciones.');
      }
    });
  }

  getAreaBackground(area: string): string {
    const images: { [key: string]: string } = {
      'Control': 'url(assets/images/control-bg.jpg)',
      'Sistemas': 'url(assets/images/sistemas-bg.jpg)',
      'Telecomunicaciones': 'url(assets/images/telecomp-bg.jpg)'
    };
    return images[area] || 'url(assets/images/default-bg.jpg)';
  }

  scrollToSubjects() {
    const element = document.getElementById('subjects-section');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  logout() {
    if (confirm('¿Cerrar sesión?')) {
      this.authService.logout();
    }
  }
}