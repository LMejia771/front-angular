import { Component, OnInit, OnDestroy, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { LaravelApiService, User, ApiResponse } from '../../services/laravel-api.service';
import { AuthService } from '../../services/auth.service';
// import { HeaderComponent } from '../../layout/header/header.component';
// import { Injectable } from '@angular/core';
// import { HttpClient } from '@angular/common/http';
// import { MateriaService } from '../../services/materia.service';
import { Subscription } from 'rxjs';

interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
}

// @Injectable({
//   providedIn: 'root' // <-- Esta línea es vital
// })

export interface UsuarioLocal {
  id?: number;
  name: string;
  email: string;
  role: string;
  area: string;
  password?: string;
  password_confirmation?: string;
  photo?: string | null;
  semestre_id?: number | string; // Campo para jalar el semestre
  subjects?: any[];              // Campo para jalar las materias (con "j" de tu Postman)
}

@Component({
  selector: 'app-users',
  standalone: true,
  // imports: [CommonModule, FormsModule, HeaderComponent],
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class UsersComponent implements OnInit, OnDestroy {
  // 1. AQUÍ DEBES PONER EL CÓDIGO (Debajo de la declaración de la clase)

  // === LISTAS POR ÁREA ===
  // usersControl: User[] = [];
  // usersSistemas: User[] = [];
  // usersTelecom: User[] = [];

  usersControl: any[] | any = [];
  usersSistemas: any[] | any = [];
  usersTelecom: any[] | any = [];

  // === ESTADO ===
  isCreating = false;
  isEditing = false;
  loading = false;
  loadingUsers = false;
  error = '';

  subjectsControl: any[] | any = [];
  subjectsSistemas: any[] | any = [];
  subjectsTelecom: any[] | any = [];
  //semestres: any[] = [];
  public semestres: any[] | any = [];

  materiasSemestre: any[] = []; // Variable para guardar las materias del semestre seleccionado
  materiasSeleccionadas: number[] = [];

  // === FORMULARIOS POR ÁREA ===
  formControlData = { name: '', email: '', password: '', password_confirmation: '', semestre: '' };
  formSistemasData = { name: '', email: '', password: '', password_confirmation: '', semestre: '' };
  formTelecomData = { name: '', email: '', password: '', password_confirmation: '', semestre: '' };

  // === FOTO POR ÁREA ===
  photoPreviews: any = { control: null, sistemas: null, telecomunicaciones: null };
  selectedFiles: any = { control: null, sistemas: null, telecomunicaciones: null };

  // === PESTAÑA ACTUAL ===
  selectedTab: string = 'control';
  public baseBackendUrl: string = 'http://192.168.0.104:8000';

  // // 💡 AÑADIR AQUÍ: DEFINICIÓN DE LA URL BASE DE LARAVEL
  // // ¡IMPORTANTE! Asegúrate de que esta URL coincida con la dirección donde corre tu API (ej. php artisan serve)
  // public baseBackendUrl: string = 'http://127.0.0.1:8000';
  // // ======================================================


  // === USUARIO ACTUAL ===
  currentUser: User | null = null;
  private userSub!: Subscription;

  // === PAGINACIÓN ===
  pagination: Pagination = {
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
    from: 0,
    to: 0
  };

  // === EDITAR USUARIO ===
  editUser: any = {
    id: 0,
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    role: 'user',
    area: '',
    photo: null,
    semestre_id: '',
    subjects: [] as number[]
  };

  // === MODAL CAMBIAR CONTRASEÑA ===
  showPasswordModal = false;
  passwordUserId = 0;
  passwordForm = { password: '', password_confirmation: '' };

  // === MATERIAS ===
  showSubjectForm = false;
  newSubject = { name: '', description: '' };

  showSemestreForm = false;
  newSemestre = { name: '', area: '', subjects: [] as number[] };

  // === EDITAR MATERIA ===
  showEditSubjectForm = false;
  editSubjectData: any = { id: 0, name: '', description: '' };

  // === FOTO AL EDITAR USUARIO (AÑADE ESTO) ===
  editPhotoPreview: string | null = null;
  selectedEditFile: File | null = null;

  constructor(
    private api: LaravelApiService,
    // public materiaService: MateriaService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.userSub = this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
    });

    // CARGA SECUENCIAL: Primero materias, luego semestres
    this.loadingUsers = true;
    this.api.getSubjects().subscribe({
      next: (res) => {
        const all = res.data || [];
        // Clasificamos las materias globalmente
        this.subjectsControl = all.filter((s: any) => s.area === 'Control');
        this.subjectsSistemas = all.filter((s: any) => s.area === 'Sistemas');
        this.subjectsTelecom = all.filter((s: any) => s.area === 'Telecomunicaciones');

        console.log('1. Materias cargadas y clasificadas');

        // Una vez que tenemos las materias, cargamos lo demás
        this.loadSemestres();
        this.loadUsers();
      },
      error: (err) => {
        console.error('Error al cargar materias iniciales:', err);
        this.loadingUsers = false;
      }
    });
  }
  private loadSemestres() {
    this.api.getSemestres().subscribe({
      next: (response: any) => {
        const listaSemestres = response.data ? response.data : response;

        this.semestres = listaSemestres.map((s: any) => {
          // FILTRADO POR ÁREA: Solo buscamos materias que pertenezcan al área del semestre
          let materiasDelArea: any[] = [];
          if (s.area === 'Control') materiasDelArea = this.subjectsControl;
          else if (s.area === 'Sistemas') materiasDelArea = this.subjectsSistemas;
          else if (s.area === 'Telecomunicaciones') materiasDelArea = this.subjectsTelecom;

          let rawSubjects = s.subjects || s.materias || s.j || [];
          let idsMaterias: number[] = [];

          if (typeof rawSubjects === 'string') {
            try { idsMaterias = JSON.parse(rawSubjects); } catch { idsMaterias = []; }
          } else if (Array.isArray(rawSubjects)) {
            idsMaterias = rawSubjects.map((m: any) => (m && typeof m === 'object') ? m.id : m);
          }

          // TRADUCCIÓN SEGURA: Buscamos el ID solo dentro de las materias de SU área
          // TRADUCCIÓN SEGURA Y GLOBAL:
          const materiasCompletas = idsMaterias.map(id => {
            // Primero intentamos buscar en el área específica (como ya lo tenías) [cite: 2025-12-26]
            let encontrada = materiasDelArea.find(m => String(m.id) === String(id));

            // SI NO LA ENCUENTRA AHÍ (Evita el error de "Materia 95"): Buscamos en todas las demás áreas
            if (!encontrada) {
              const todasLasMaterias = [
                ...this.subjectsControl,
                ...this.subjectsSistemas,
                ...this.subjectsTelecom
              ];
              encontrada = todasLasMaterias.find(m => String(m.id) === String(id));
            }

            // Devolvemos la materia encontrada con su nombre real o el texto de auxilio [cite: 2025-12-26]
            return encontrada ? encontrada : { id: id, name: 'Materia ' + id };
          });

          return {
            ...s,
            nombre: s.name || s.nombre,
            subjects: materiasCompletas
          };
        });
      },
      error: (err) => console.error('Error en carga:', err)
    });
  }

  getSemestresByArea(area: string): any[] {
    if (!this.semestres) return [];

    // Filtramos los semestres que coincidan con el área (Control, Sistemas o Telecomunicaciones)
    return this.semestres.filter((s: any) => {
      // Comprobamos s.area o s.nombre si el área viene incluida en el nombre
      // return s.area === area || (s.nombre && s.nombre.includes(area));
      const areaSemestre = s?.area || '';
      const nombreSemestre = s?.nombre || s?.name || ''; // Por si acaso la DB usa 'name' o 'nombre'
      return areaSemestre === area || nombreSemestre.includes(area);
    });
  }

  loadMateriasPorSemestre(area: string) {

    // === 1. PARCHE PARA PROFESOR (Añadido) ===
    // Si estamos en modo edición y es un profesor, cargamos por ÁREA, no por semestre
    if (area.toLowerCase() === 'edit' && this.editUser.role === 'professor') {
      if (this.editUser.area) {
        this.materiasSemestre = this.semestres
          .filter((s: any) => s.area === this.editUser.area)
          .reduce((acc: any[], s: any) => acc.concat(s.subjects || []), []);
        console.log(`Profesor: Materias cargadas por área: ${this.editUser.area}`);
      }
      return; // Salimos para no ejecutar la lógica de semestre de abajo
    }

    let semestreId: any = "";

    // === AÑADIDO: Soporte para modo edición ===
    if (area.toLowerCase() === 'edit') {
      semestreId = this.editUser.semestre_id;
    } else if (area.toLowerCase() === 'control') {
      semestreId = this.formControlData.semestre;
    } else if (area.toLowerCase() === 'sistemas') {
      semestreId = this.formSistemasData.semestre;
    } else if (area.toLowerCase() === 'telecomunicaciones') {
      semestreId = this.formTelecomData.semestre;
    }

    // Si no hay semestre seleccionado, limpiamos todo
    if (!semestreId) {
      this.materiasSemestre = [];
      this.materiasSeleccionadas = [];
      return;
    }

    // 2. Buscamos el objeto semestre dentro de la lista cargada
    const semestre = this.semestres.find((s: any) => String(s.id) === String(semestreId));

    if (semestre && semestre.subjects) {
      // Cargamos las materias que vienen de la relación de Filament/Laravel
      this.materiasSemestre = semestre.subjects;

      // REGLA: Forzamos que el usuario elija manualmente [cite: 2025-12-19]
      this.materiasSeleccionadas = [];

      console.log(`Éxito: Se encontraron ${this.materiasSemestre.length} materias para este semestre.`);
    } else {
      console.warn('Este semestre no tiene materias vinculadas en la base de datos.');
      this.materiasSemestre = [];
      this.materiasSeleccionadas = [];
    }
  }

  toggleMateriaUser(materiaId: number) {
    const id = Number(materiaId);
    const index = this.materiasSeleccionadas.indexOf(id);
    if (index > -1) {
      this.materiasSeleccionadas.splice(index, 1); // Quitar si ya estaba
    } else {
      this.materiasSeleccionadas.push(id); // Agregar si se marcó
    }

    console.log('Materias seleccionadas actualmente:', this.materiasSeleccionadas);
  }

  toggleSubjectInSemestre(subjectId: number, event: any) {
    const checked = event.target.checked;
    const id = Number(subjectId);
    if (checked) {
      if (!this.newSemestre.subjects.includes(id)) {
        this.newSemestre.subjects.push(id);
      }
    } else {
      this.newSemestre.subjects = this.newSemestre.subjects.filter(mId => Number(mId) !== id);
    }


    console.log('Materias para el nuevo semestre:', this.newSemestre.subjects);
  }
  createSemestre() {
    // 1. Validación estricta: No permitimos registros incompletos
    if (!this.newSemestre.name || !this.newSemestre.area || !this.newSemestre.subjects || this.newSemestre.subjects.length === 0) {
      alert('Error: Debes asignar al menos una materia para que el semestre no quede vacío.');
      return;
    }

    this.loading = true;

    // 2. Mapeo de datos: Aseguramos que los IDs sean números y no strings
    // Cambiamos 'subjects' por 'materias' si es que así lo espera tu controlador de Laravel
    const payload = {
      name: this.newSemestre.name,
      // role: this.editUser.role,
      area: this.newSemestre.area,
      materias: this.newSemestre.subjects.map(id => Number(id))
    };

    this.loading = true;

    this.api.createSemestre(payload).subscribe({
      next: () => {
        alert('Semestre registrado con éxito en la base de datos');
        this.showSemestreForm = false;

        // 3. Limpieza total para evitar datos residuales
        this.newSemestre = { name: '', area: '', subjects: [] };

        // 4. Recarga crucial: Traemos los datos frescos que acabamos de guardar
        this.loadSemestres();
        this.loading = false;
      },
      error: (err) => {
        console.error('Error de persistencia:', err);
        alert('El servidor no pudo guardar la relación de materias.');
        this.loading = false;
      }
    });
  }


  ngOnDestroy(): void {
    this.userSub?.unsubscribe();
  }

  isAdmin(): boolean {
    return this.currentUser?.role === 'admin';
  }

  // === CARGAR USUARIOS POR ÁREA CON PAGINACIÓN ===
  loadUsers(page: number = 1) {
    this.loadingUsers = true;
    this.error = '';

    this.api.getUsers(page).subscribe({
      next: (res: ApiResponse<User[]>) => {
        // Convertimos el array a 'any' para que TypeScript no se queje de las propiedades
        const allUsers: any[] = res.data || [];
        console.log('Todos los usuarios recibidos:', allUsers);

        // FILTRO PARA CONTROL
        this.usersControl = allUsers.filter(u =>
          u.area === 'Control' ||
          (u.subjects && u.subjects.some((s: any) => s.area === 'Control'))
        );

        // FILTRO PARA SISTEMAS
        this.usersSistemas = allUsers.filter(u =>
          u.area === 'Sistemas' ||
          (u.subjects && u.subjects.some((s: any) => s.area === 'Sistemas'))
        );

        // FILTRO PARA TELECOMUNICACIONES
        this.usersTelecom = allUsers.filter(u =>
          u.area === 'Telecomunicaciones' ||
          (u.subjects && u.subjects.some((s: any) => s.area === 'Telecomunicaciones'))
        );

        if (res.pagination) {
          this.pagination = res.pagination;
        }

        this.loadingUsers = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Error al cargar usuarios';
        this.loadingUsers = false;
      }
    });
  }
  // === CARGAR MATERIAS ===
  loadSubjects() {
    this.api.getSubjects().subscribe({
      next: (res) => {
        const all = res.data || [];
        this.subjectsControl = all.filter((s: any) => s.area === 'Control');
        this.subjectsSistemas = all.filter((s: any) => s.area === 'Sistemas');
        this.subjectsTelecom = all.filter((s: any) => s.area === 'Telecomunicaciones');
      },
      error: () => console.error('Error al cargar materias')
    });
  }

  // === OBTENER MATERIAS DE LA PESTAÑA ACTUAL ===
  getCurrentSubjects(): any[] {
    if (this.selectedTab === 'control') return this.subjectsControl;
    if (this.selectedTab === 'sistemas') return this.subjectsSistemas;
    return this.subjectsTelecom;
  }

  // === PAGINACIÓN ===
  goToPage(page: number): void {
    if (page < 1 || page > this.pagination.last_page || page === this.pagination.current_page) return;
    this.loadUsers(page);
  }

  getPageNumbers(): (number | string)[] {
    const { current_page, last_page } = this.pagination;
    const maxVisible = 5;
    const pages: (number | string)[] = [];

    if (last_page <= maxVisible + 2) {
      for (let i = 1; i <= last_page; i++) pages.push(i);
      return pages;
    }

    pages.push(1);
    if (current_page > maxVisible - 1) pages.push('...');

    const start = Math.max(2, current_page - 2);
    const end = Math.min(last_page - 1, current_page + 2);

    for (let i = start; i <= end; i++) pages.push(i);

    if (current_page < last_page - 2) pages.push('...');
    if (last_page > 1) pages.push(last_page);

    return pages;
  }

  // === SUBIR FOTO POR ÁREA ===


  // 1. Esta función activa el selector de archivos oculto
  triggerFileInput() {
    const fileInput = document.getElementById('editFileInput');
    if (fileInput) {
      fileInput.click();
    }
  }



  onFileSelected(event: any, area: string) {
    const file = event.target.files[0];
    if (file) {
      // CASO PARA LA EDICIÓN
      if (area === 'edit') {
        this.selectedEditFile = file; // Asegúrate de tener esta variable declarada arriba
        const reader = new FileReader();
        reader.onload = (e: any) => {
          this.editPhotoPreview = e.target.result; // Esta es la que usa el HTML que te pasé
        };
        reader.readAsDataURL(file);
      }
      // CASO PARA CREACIÓN (Lo que ya tenías)
      else {
        this.selectedFiles[area] = file;
        const reader = new FileReader();
        reader.onload = (e: any) => this.photoPreviews[area] = e.target.result;
        reader.readAsDataURL(file);
      }
    }
  }
  // === SUBIR FOTO AL EDITAR USUARIO (AÑADE ESTO) ===
  onEditFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.selectedEditFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => this.editPhotoPreview = e.target.result;
      reader.readAsDataURL(file);
    }
  }

  // === ELIMINAR FOTO EN EDITAR USUARIO ===
  removePhoto() {
    if (confirm('¿Eliminar la foto de perfil?')) {
      this.editUser.photo = null;
    }
  }

  // === CREAR USUARIO POR ÁREA ===
  createUser(area: string) {
    let data: any;
    let semestreId: string = '';
    //Logica condicional por área
    if (area === 'Control') {
      data = this.formControlData;
      semestreId = this.formControlData.semestre;
    } else if (area === 'Sistemas') {
      data = this.formSistemasData;
      semestreId = this.formSistemasData.semestre;
    } else if (area === 'Telecomunicaciones') {
      data = this.formTelecomData;
      semestreId = this.formTelecomData.semestre;
    } else return;

    if (!data.name || !data.email || !data.password || !data.password_confirmation) {
      this.error = 'Completa todos los campos, incluyendo el semestre';
      this.loading = false;
      return;
    }
    if (data.password !== data.password_confirmation) {
      this.error = 'Las contraseñas no coinciden. Por Favor, intenta de nuevo.';
      this.loading = false;
      return;
    }

    const emailPattern = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,4}$/;
    if (!emailPattern.test(data.email)) {
      this.error = 'El formato del correo electrónico no es válido.';
      this.loading = false;
      return;
    }

    this.loading = true;

    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('email', data.email);
    formData.append('password', data.password);
    formData.append('password_confirmation', data.password_confirmation);
    formData.append('role', 'user');
    formData.append('area', area);
    if (semestreId && semestreId !== '') {
      formData.append('semestre_id', semestreId.toString());
    }

    // const materiasParaEnviar = this.materiasSeleccionadas && this.materiasSeleccionadas.length > 0
    //   ? this.materiasSeleccionadas
    //   : [];

    // formData.append('subjects', JSON.stringify(materiasParaEnviar));

    // Forzamos el nombre 'materias[]' para que Laravel lo reconozca
    if (this.materiasSeleccionadas && this.materiasSeleccionadas.length > 0) {
      this.materiasSeleccionadas.forEach(id => {
        formData.append('materias[]', id.toString());
      });
    }

    const fileKey = area.toLowerCase() === 'telecomunicaciones' ? 'telecomunicaciones' : area.toLowerCase();
    if (this.selectedFiles[fileKey]) {
      formData.append('photo', this.selectedFiles[fileKey]);
    }

    this.api.createUser(formData).subscribe({
      next: (res) => {
        alert('Usuario creado en ' + area);
        this.loading = false;
        this.loadUsers();
        this.resetForm(area.toLowerCase());

        if (area === 'Control') this.formControlData = { name: '', email: '', password: '', password_confirmation: '', semestre: '' };
        if (area === 'Sistemas') this.formSistemasData = { name: '', email: '', password: '', password_confirmation: '', semestre: '' };
        if (area === 'Telecomunicaciones') this.formTelecomData = { name: '', email: '', password: '', password_confirmation: '', semestre: '' };

        this.selectedFiles[area.toLowerCase()] = null;
        this.photoPreviews[area.toLowerCase()] = null;
        this.materiasSeleccionadas = [];
      },
      error: (err) => {
        this.error = err.error?.message || 'Error al crear usuario';
        this.loading = false;
      }
    });
  }

  // === EDITAR USUARIO ===
  startEdit(user: any) {
    this.isEditing = true;
    this.editUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      password: '',
      password_confirmation: '',
      role: user.role,
      area: user.area || '',
      photo: user.photo || null,
      semestre_id: user.semestre_id || '',
      subjects: user.subjects || []
    };

    // 1. Cargamos los IDs de las materias que el usuario YA tiene asignadas
    this.materiasSeleccionadas = [];
    if (user.subjects && Array.isArray(user.subjects)) {
      this.materiasSeleccionadas = user.subjects.map((s: any) => s.id);
    }

    // 2. Cargamos la lista de materias disponibles (Lógica Híbrida)
    if (this.editUser.role === 'professor' && this.editUser.area) {
      // === NUEVO: Lógica para Profesor (Carga por Área) ===
      // Buscamos todos los semestres que coinciden con el área del profesor
      const materiasPorArea = this.semestres
        .filter((s: any) => s.area === this.editUser.area)
        .reduce((acc: any[], s: any) => acc.concat(s.subjects || []), []);

      this.materiasSemestre = materiasPorArea;
      console.log(`Modo Edición: Materias del área ${this.editUser.area} cargadas para profesor.`);

    } else if (this.editUser.semestre_id) {
      // === TU LÓGICA ORIGINAL: Para Alumnos (Carga por Semestre)
      const semestreEncontrado = this.semestres.find((s: any) => String(s.id) === String(this.editUser.semestre_id));

      if (semestreEncontrado && semestreEncontrado.subjects) {
        this.materiasSemestre = semestreEncontrado.subjects;
        console.log('Modo Edición: Materias del semestre recuperadas con éxito');
      } else {
        console.warn('Atención: El semestre del usuario no tiene materias registradas.');
        this.materiasSemestre = [];
      }
    } else {
      // Si el usuario no tiene semestre (ej. es un Admin o Profesor nuevo), limpiamos la lista
      this.materiasSemestre = [];
    }

    // Sincronizamos la previsualización de la foto
    this.editPhotoPreview = user.photo ? `${this.baseBackendUrl}/storage/${user.photo}` : null;
    this.selectedEditFile = null;
  }
  updateUser() {

    this.loading = true;
    this.error = '';
    if (this.editUser.password && this.editUser.password !== this.editUser.password_confirmation) {
      this.error = 'Las contraseñas no coinciden';
      this.loading = false;
      return;
    }

    // SI HAY FOTO NUEVA → usamos FormData
    if (this.selectedEditFile) {
      const formData = new FormData();
      formData.append('name', this.editUser.name);
      formData.append('email', this.editUser.email);
      formData.append('role', this.editUser.role);
      formData.append('area', this.editUser.area);


      // Solo enviamos semestre si es Alumno
      if (this.editUser.semestre_id) {
        formData.append('semestre_id', this.editUser.semestre_id.toString());
      }


      // UNIFICACIÓN PARA EVITAR SOLAPAMIENTO:
      // Enviamos solo como materias[] (Laravel lo prefiere así para relaciones Many-to-Many)
      if (this.materiasSeleccionadas && this.materiasSeleccionadas.length > 0) {
        this.materiasSeleccionadas.forEach(id => {
          formData.append('materias[]', id.toString());
        });
      }

      if (this.editUser.password) {
        formData.append('password', this.editUser.password);
        formData.append('password_confirmation', this.editUser.password_confirmation);
      }
      formData.append('photo', this.selectedEditFile);

      this.api.updateUser(this.editUser.id, formData).subscribe({
        next: () => {
          alert('Usuario actualizado con nueva foto');
          this.finalizeUpdate(); // <--- Limpieza centralizada
        },
        error: (err) => this.handleError(err)
      });

    } else {
      // SI NO HAY FOTO NUEVA → usamos el objeto JSON (payload)
      const payload: any = {
        name: this.editUser.name,
        email: this.editUser.email,
        role: this.editUser.role,
        area: this.editUser.area,
        // semestre_id: this.editUser.semestre_id || null,
        // materias: this.editUser.role === 'user' ? this.materiasSeleccionadas : []

        semestre_id: this.editUser.semestre_id || null, // Si tiene semestre lo manda, si no, manda null.
        materias: this.materiasSeleccionadas // Manda SIEMPRE lo que el usuario (sea quien sea) marcó en los checkboxes        
      };

      if (this.editUser.password) {
        payload.password = this.editUser.password;
        payload.password_confirmation = this.editUser.password_confirmation;
      }

      console.log('Enviando Payload:', payload);

      this.api.updateUser(this.editUser.id, payload).subscribe({
        next: () => {
          alert('Usuario actualizado');
          this.finalizeUpdate(); // <--- Limpieza centralizada
        },
        error: (err) => this.handleError(err)
      });
    }
  }

  // === FUNCIONES AUXILIARES PARA EDICIÓN (Pégalo aquí) ===
  private finalizeUpdate() {
    this.isEditing = false;
    this.loading = false;
    this.materiasSeleccionadas = []; // Importante para la elección manual
    this.materiasSemestre = [];
    this.loadUsers();
  }

  private handleError(err: any) {
    this.error = err.error?.message || 'Error al actualizar';
    this.loading = false;
  }

  // === ELIMINAR USUARIO ===
  deleteUser(id: number) {
    if (window.confirm('¿Eliminar este usuario?')) {
      this.api.deleteUser(id).subscribe({
        next: () => {
          this.loadUsers();
        },
        error: () => this.error = 'Error al eliminar'
      });
    }
  }

  // === CAMBIAR CONTRASEÑA ===
  openPasswordModal(user: User) {
    this.passwordUserId = user.id;
    this.passwordForm = { password: '', password_confirmation: '' };
    this.showPasswordModal = true;
  }

  changePassword() {
    if (this.passwordForm.password !== this.passwordForm.password_confirmation) {
      this.error = 'Las contraseñas no coinciden';
      return;
    }

    this.loading = true;
    this.api.updatePassword(this.passwordUserId, this.passwordForm).subscribe({
      next: () => {
        alert('Contraseña cambiada');
        this.showPasswordModal = false;
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Error al cambiar contraseña';
        this.loading = false;
      }
    });
  }

  // === CREAR MATERIA ===
  createSubject() {
    if (!this.newSubject.name) {
      alert('El nombre de la materia es obligatorio');
      return;
    }

    this.loading = true;

    const payload = {
      name: this.newSubject.name,
      description: this.newSubject.description || '',
      area: this.selectedTab.charAt(0).toUpperCase() + this.selectedTab.slice(1)
    };

    this.api.createSubject(payload).subscribe({
      next: () => {
        alert('Materia creada correctamente');
        this.showSubjectForm = false;
        this.newSubject = { name: '', description: '' };
        this.loading = false;
        this.loadSubjects();
      },
      error: () => {
        alert('Error al crear la materia');
        this.loading = false;
      }

    });
  }

  // === EDITAR MATERIA ===
  editSubject(subject: any) {
    this.editSubjectData = { ...subject };
    this.showEditSubjectForm = true;
  }


  // === GUARDAR CAMBIOS MATERIA ===
  updateSubject() {
    if (!this.editSubjectData.name) {
      alert('El nombre es obligatorio');
      return;
    }

    alert('Materia actualizada (próximamente)');
    this.showEditSubjectForm = false;
    this.loadSubjects();
  }

  // === ELIMINAR MATERIA ===
  deleteSubject(id: number) {
    if (confirm('¿Eliminar esta materia? Esta acción no se puede deshacer.')) {
      this.loading = true;
      this.api.deleteSubject(id).subscribe({
        next: () => {
          alert('Materia eliminada correctamente');
          this.loading = false;
          this.loadSubjects(); // ← RECARGA Y DESAPARECE
        },
        error: () => {
          alert('Error al eliminar la materia');
          this.loading = false;
        }
      });
    }
  }

  // === VER STREAM EN VIVO ===
  goToStream(streamName: string) {
    if (!streamName) {
      alert('No hay stream para esta materia');
      return;
    }
    window.open(`http://192.168.0.111:5080/LiveApp/play.html?name=${streamName}`, '_blank');
  }

  // === REPRODUCIR LA ÚLTIMA GRABACIÓN DE LA MATERIA (FUNCIONA 100%) ===
  playRecording(vodName: string) {
    if (!vodName) {
      alert('No hay grabación disponible');
      return;
    }
    // Usa la URL que TÚ MISMO PROBASTE que funciona
    window.open(`http://192.168.0.111:5080/LiveApp/streams/${vodName}`, '_blank');
  }

  // === BOTÓN "GRABACIONES" – AHORA USA EL MÉTODO CORRECTO ===
  goToRecordings(streamName: string) {
    // Simplemente llama al mismo método
    this.playRecording(streamName + '-2025-12-09_02-37-21.679.mp4');
  }

  // === CANCELAR FORMULARIO DE CREAR USUARIO ===
  resetForm(area: string) {
    if (area === 'control') {
      this.formControlData = { name: '', email: '', password: '', password_confirmation: '', semestre: '' };
      this.selectedFiles.control = null;
      this.photoPreviews.control = null;
    }
    if (area === 'sistemas') {
      this.formSistemasData = { name: '', email: '', password: '', password_confirmation: '', semestre: '' };
      this.selectedFiles.sistemas = null;
      this.photoPreviews.sistemas = null;
    }
    if (area === 'telecomunicaciones') {
      this.formTelecomData = { name: '', email: '', password: '', password_confirmation: '', semestre: '' };
      this.selectedFiles.telecomunicaciones = null;
      this.photoPreviews.telecomunicaciones = null;
    }
  }

  logout() {
    if (confirm('¿Cerrar sesión?')) {
      this.authService.logout();
    }
  }
  // Esta función verifica si un semestre tiene materias de un área específica
  hasMateriasInArea(subjects: any[], area: string): boolean {
    if (!subjects || subjects.length === 0) return false;

    // Buscamos si alguna materia coincide con el área
    // Nota: revisamos tanto materia.area como semestre.area por si acaso
    return subjects.some(m =>
      m.area === area ||
      (m.semestre && m.semestre.area === area)
    );
  }


}