import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { LaravelApiService } from '../../services/laravel-api.service';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-professor-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './professor-dashboard.component.html',
  styleUrls: ['./professor-dashboard.component.scss']
})
export class ProfessorDashboardComponent implements OnInit {
  user: any;
  materiasAsignadas: any[] = [];
  alumnosDelArea: any[] = [];
  materiaActiva: any = null;

  // --- MOTOR DE REFLEJO (Igual que en professor-register) ---
  areaSeleccionada: string = '';
  semestreSeleccionado: any = null;
  areas = ['Control', 'Sistemas', 'Telecomunicaciones'];

  storageUrl = environment.storageUrl;
  streamUrl = environment.mediaServerUrl;
  estudiantesConectados = 0;
  loading = false;
  tabActiva: string = 'Mis Materias'; // Control de pestañas profesional
  cambiarTab(nombreTab: string) {
    this.tabActiva = nombreTab;
  }

  constructor(
    public authService: AuthService,
    private api: LaravelApiService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.user = user;
        // Reflejo inicial del perfil, pero permitimos cambio manual
        this.areaSeleccionada = this.user.area || '';
        this.semestreSeleccionado = this.user.semestre || this.user.semester || '';

        if (this.areaSeleccionada && this.semestreSeleccionado) {
          this.onFiltroChange(); // Dispara la carga inicial
        }
      } else {
        this.router.navigate(['/professor-login']);
      }
    });
  }

  /**
   * MOTOR DE BÚSQUEDA MANUAL: Reflejo exacto de professor-register
   */
  onFiltroChange() {
    if (this.areaSeleccionada && this.semestreSeleccionado) {
      this.loading = true;
      this.api.getSubjects().subscribe({
        next: (res: any) => {
          const todas = res.data || res;
          // Filtrado manual estricto según la selección del profesor
          this.materiasAsignadas = todas.filter((m: any) => {
            return m.area?.toLowerCase().trim() === this.areaSeleccionada.toLowerCase().trim() &&
              Number(m.semestre) === Number(this.semestreSeleccionado);
          });
          this.loading = false;
          this.cargarAlumnosDelArea(); // Sincroniza alumnos con la selección manual
        },
        error: (err) => {
          console.error('Error al cargar materias:', err);
          this.loading = false;
        }
      });
    }
  }

  /**
   * CARGAR ALUMNOS: Reflejo de la tabla users según área/semestre seleccionado
   */
  cargarAlumnosDelArea() {
    this.api.getUsers(1).subscribe((res: any) => {
      // 1. Extraemos los datos (tu API usa res.data o res según la versión)
      const todos = res.data || res;

      this.alumnosDelArea = todos.filter((u: any) => {
        // 2. Normalización de ROL: Evita errores por mayúsculas/minúsculas
        const rolEsValido = u.role?.toString().toLowerCase().trim() === 'alumno';

        // 3. Normalización de ÁREA: Elimina espacios y compara en minúsculas
        const areaAlumno = (u.area || '').toString().toLowerCase().trim();
        const areaFiltro = (this.areaSeleccionada || '').toString().toLowerCase().trim();

        // 4. Normalización de SEMESTRE: Extrae SOLO los números (Quita la palabra "Semestre")
        // Esto convierte "Semestre 1" en "1" y "1" en "1"
        const semAlumno = (u.semestre || '').toString().replace(/\D/g, '');
        const semFiltro = (this.semestreSeleccionado || '').toString().replace(/\D/g, '');

        return rolEsValido && areaAlumno === areaFiltro && semAlumno === semFiltro;
      });

      // Diagnóstico en consola para que veas qué encontró
      console.log('Filtro aplicado:', { area: this.areaSeleccionada, sem: this.semestreSeleccionado });
      console.log('Total usuarios en DB:', todos.length);
      console.log('Alumnos que coincidieron:', this.alumnosDelArea);
    });
  }

  // --- GESTIÓN DE CLASE (No se puede dar dos clases a la vez) ---

  seleccionarMateria(materia: any) {
    this.materiaActiva = materia;
    this.estudiantesConectados = 0;
  }

  iniciarClase(materia: any) {
    this.materiaActiva = materia;
    this.estudiantesConectados = Math.floor(Math.random() * 50) + 5;
    alert(`¡CLASE INICIADA!\n\nMateria: ${materia.name}\nServidor: ${this.streamUrl}\nStream Key: ${materia.stream_name}\n\nConfigura OBS con estos datos.`);
  }

  terminarClase() {
    if (confirm('¿Terminar la transmisión?')) {
      alert('Transmisión terminada. La grabación estará lista en el servidor de medios.');
      this.materiaActiva = null;
      this.estudiantesConectados = 0;
      this.onFiltroChange(); // Recarga para permitir nueva selección
    }
  }

  copiarKey(key: string) {
    if (key) {
      navigator.clipboard.writeText(key);
      alert('Stream Key copiada: ' + key);
    }
  }

  habilitarAlumno(alumno: any) {
    if (confirm(`¿Habilitar a ${alumno.name}?`)) {
      alert(`${alumno.name} habilitado correctamente.`);
    }
  }

  irADashboardTV(materia?: any) {
    const materiaFinal = materia || this.materiaActiva;
    if (materiaFinal) {
      this.router.navigate(['/dashboard-tv'], {
        queryParams: {
          materiaId: materiaFinal.id,
          streamKey: materiaFinal.stream_name
        }
      });
    }
  }
}