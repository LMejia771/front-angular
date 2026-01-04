import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './registro.component.html',
  styleUrls: ['./registro.component.scss']
})
export class RegistroComponent implements OnInit {

  // --- 1. DICCIONARIO DE ORDEN (MOVIDO AL PRINCIPIO PARA EVITAR ERRORES) ---
  private readonly ordenSemestres: { [key: string]: number } = {
    'Primer Semestre': 1,
    'Segundo Semestre': 2,
    'Tercer Semestre': 3,
    'Tercer Semestres': 3, // Parche de seguridad por si escribes con 's'
    'Cuarto Semestre': 4,
    'Quinto Semestre': 5,
    'Sexto Semestre': 6,
    'Séptimo Semestre': 7,
    'Octavo Semestre': 8,
    'Noveno Semestre': 9,
    'Décimo Semestre': 10
  };

  // --- VARIABLES DE NAVEGACIÓN Y PAGINACIÓN ---
  p: number = 1;
  pageSize: number = 15;
  // CIRUGÍA: Cambiamos el orden inicial a Control para que coincida con la primera pestaña
  areaSeleccionada: string = 'Control';
  listaAreas: string[] = ['Control', 'Sistemas', 'Telecomunicaciones'];

  // --- LÓGICA DE FILTRADO (CIRUGÍA PARA NO PERDER DATOS) ---

  // 1. Filtramos por Área (asegurando limpieza de strings)
  get semestresPorArea() {
    if (!this.semestres) return [];

    // 1. Filtramos por área (con limpieza de strings)
    const filtrados = this.semestres.filter(s =>
      s.area?.trim().toLowerCase() === this.areaSeleccionada.toLowerCase()
    );

    // 2. CIRUGÍA DE ORDEN: Aplicamos la lógica del diccionario
    return filtrados.sort((a, b) => {
      const ordenA = this.ordenSemestres[a.name] || 99;
      const ordenB = this.ordenSemestres[b.name] || 99;
      return ordenA - ordenB;
    });
  }

  // 2. Paginación nativa sobre el filtro anterior
  get semestresPaginados() {
    const inicio = (this.p - 1) * this.pageSize;
    const fin = inicio + this.pageSize;
    return this.semestresPorArea.slice(inicio, fin);
  }

  // 3. Cálculo de páginas totales
  get totalPaginas() {
    return Math.ceil(this.semestresPorArea.length / this.pageSize);
  }

  // 4. Contadores para las pestañas (reemplaza al Pipe faltante)
  getTotalPorArea(area: string): number {
    if (!this.semestres) return 0;
    return this.semestres.filter(s =>
      s.area?.trim().toLowerCase() === area.toLowerCase()
    ).length;
  }

  // Mantenemos esta por compatibilidad con tu HTML anterior
  getContador(area: string): number {
    return this.getTotalPorArea(area);
  }

  setTab(area: string): void {
    this.areaSeleccionada = area;
    this.p = 1; // Reset a primera página al cambiar área
  }

  // --- VARIABLES DE DATOS ---
  semestres: any[] = [];
  materiasDelSemestre: any[] = [];
  materiasSeleccionadas: number[] = [];
  userId: number = 1;

  nuevoSemestre = { name: '', area: '' };
  materiasParaCargar: string[] = ['', '', '', '', '', ''];
  editandoId: number | null = null;

  constructor(private apiService: ApiService) { }

  ngOnInit(): void {
    this.cargarTodosLosDatos();
  }

  // --- LÓGICA DE API (CONEXIÓN CON LARAVEL) ---

  cargarTodosLosDatos(area?: string): void {
    this.apiService.getDatosRegistro(area).subscribe({
      next: (res: any) => {
        // CIRUGÍA CRÍTICA: Laravel envía { data: [...] }
        if (res && res.data) {
          this.semestres = res.data;
        } else {
          this.semestres = res;
        }
        console.log(`Datos cargados:`, this.semestres);
      },
      error: (err: any) => console.error('Error al conectar con 192.168.0.104:', err)
    });
  }

  cambiarArea(nombreArea: string): void {
    this.materiasDelSemestre = [];
    this.materiasSeleccionadas = [];
    // Actualizamos el área seleccionada para que la tabla cambie automáticamente
    this.areaSeleccionada = nombreArea;
    this.cargarTodosLosDatos(nombreArea);
  }

  onSemestreChange(event: any): void {
    const semestreId = event.target.value;
    const seleccionado = this.semestres.find(s => s.id == semestreId);
    this.materiasDelSemestre = seleccionado ? seleccionado.subjects : [];
    this.materiasSeleccionadas = [];
  }

  onMateriaToggle(subjectId: number, event: any): void {
    if (event.target.checked) {
      this.materiasSeleccionadas.push(subjectId);
    } else {
      this.materiasSeleccionadas = this.materiasSeleccionadas.filter(id => id !== subjectId);
    }
  }

  // --- ACCIONES DE ADMINISTRACIÓN ---

  ejecutarCargaManual(): void {
    if (!this.nuevoSemestre.name || !this.nuevoSemestre.area || this.materiasParaCargar.some(m => !m || m.trim() === '')) {
      alert("Por favor, completa el nombre del semestre, el área y las 6 materias.");
      return;
    }

    const materiasLimpias = this.materiasParaCargar.map(m => m.trim());
    const payload = {
      semestre_nombre: this.nuevoSemestre.name,
      area: this.nuevoSemestre.area,
      materias: materiasLimpias
    };

    if (this.editandoId) {
      this.apiService.actualizarSemestre(this.editandoId, payload).subscribe({
        next: () => {
          alert(`¡Éxito! Actualizado correctamente.`);
          this.limpiarYRefrescar(payload.area);
        },
        error: () => alert('Error al actualizar')
      });
    } else {
      this.apiService.post('configurar-academia', payload).subscribe({
        next: () => {
          alert(`¡Éxito! Creado correctamente.`);
          this.limpiarYRefrescar(payload.area);
        },
        error: () => alert('Error al crear registro')
      });
    }
  }

  private limpiarYRefrescar(area: string): void {
    this.editandoId = null;
    this.nuevoSemestre = { name: '', area: '' };
    this.materiasParaCargar = ['', '', '', '', '', ''];
    this.areaSeleccionada = area; // Asegura que se mueva a la pestaña del área guardada
    this.cargarTodosLosDatos(area);
  }

  borrarSemestre(id: number, nombre: string): void {
    if (confirm(`¿Deseas eliminar permanentemente el "${nombre}"?`)) {
      const areaActual = this.areaSeleccionada;
      this.apiService.eliminarSemestre(id).subscribe({
        next: () => {
          alert('Eliminado con éxito.');
          this.cargarTodosLosDatos(areaActual);
        },
        error: (err) => alert('No se pudo eliminar el semestre.')
      });
    }
  }

  prepararEdicion(semestre: any): void {
    this.editandoId = semestre.id;
    this.nuevoSemestre.name = semestre.name;
    this.nuevoSemestre.area = semestre.area;

    if (semestre.subjects) {
      this.materiasParaCargar = semestre.subjects.map((s: any) => s.name);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelarEdicion(): void {
    this.editandoId = null;
    this.nuevoSemestre = { name: '', area: '' };
    this.materiasParaCargar = ['', '', '', '', '', ''];
  }

  trackByFn(index: number, item: any): any {
    return index;
  }

}