import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-professor-register',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './professor-register.component.html',
  styleUrls: ['./professor-register.component.scss']
})
export class ProfessorRegisterComponent {
  // Modelo centralizado: Incluimos semestre para el filtro
  selectedFile: File | null = null;
  form = {
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    area: '',
    semestre: '',
    photo: null as any
  };


  // --- VARIABLES DEL CATÁLOGO (IP 192.168.0.104) ---
  materiasDisponibles: any[] = []; // Materias que vienen de la DB
  materiasSeleccionadas: number[] = []; // IDs de las materias elegidas
  areas = ['Control', 'Sistemas', 'Telecomunicaciones'];

  error = '';
  success = '';
  loading = false;
  photoPreview: string | null = null;

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  /**
   * MOTOR DE BÚSQUEDA: Se activa cuando cambia el Área o el Semestre
   */
  onFiltroChange() {
    // 1. Vaciamos las materias visibles para que no se mezclen con el semestre anterior
    this.materiasDisponibles = [];
    this.error = '';

    if (this.form.area && this.form.semestre) {
      this.loading = true;

      // Es vital que form.semestre envíe el ID correcto (1, 2, 3...) 
      // que coincida con lo que registramos en la DB.
      this.authService.getCatalogoMaterias(this.form.area, this.form.semestre)
        .subscribe({
          next: (res) => {
            this.materiasDisponibles = res;
            this.loading = false;

            // Si no hay nada, el arreglo queda vacío y la pantalla limpia
            if (res.length === 0) {
              console.warn('No hay materias para esta combinación en la DB');
            }
          },
          error: (err) => {
            this.loading = false;
            this.error = 'Error al cargar materias.';
          }
        });
    }
  }

  /**
   * GESTIÓN DE SELECCIÓN: Guarda o quita el ID de la materia
   */
  toggleMateria(id: number) {
    const index = this.materiasSeleccionadas.indexOf(id);
    if (index > -1) {
      this.materiasSeleccionadas.splice(index, 1);
    } else {
      this.materiasSeleccionadas.push(id);
    }
  }

  // --- FUNCIÓN AÑADIDA PARA QUITAR LOS ERRORES DEL HTML ---
  estaSeleccionada(id: number): boolean {
    return this.materiasSeleccionadas.includes(id);
  }


  /**
   * REGISTRO FINAL: Envía IDs a Laravel
   * 
   */
  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      this.form.photo = file; // Mantenemos esto para el envío al servidor

      // 2. Lógica para mostrar la imagen en pantalla
      const reader = new FileReader();
      reader.onload = () => {
        this.photoPreview = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  register() {
    this.error = '';
    this.success = '';

    // if (!this.form.area || !this.form.semestre) {
    //   this.error = 'Selecciona Área y Semestre primero';
    //   return;
    // }

    if (this.materiasSeleccionadas.length === 0) {
      this.error = 'Debes seleccionar al menos una materia del catálogo';
      return;
    }

    this.loading = true;

    // Preparamos el paquete de datos para el UserController
    // 3. TRANSFORMACIÓN A FORMDATA (Indispensable para fotos)
    const formData = new FormData();
    formData.append('name', this.form.name);
    formData.append('email', this.form.email);
    formData.append('password', this.form.password);
    formData.append('password_confirmation', this.form.password_confirmation);
    formData.append('area', this.form.area);
    formData.append('role', 'professor'); // Forzamos el rol

    // Materias (Array para Laravel)
    this.materiasSeleccionadas.forEach(id => {
      // formData.append('subjects[]', id.toString());
      formData.append('materias[]', id.toString());
    });

    // Fotografía
    if (this.selectedFile) {
      formData.append('photo', this.selectedFile);
    }

    this.authService.registerProfessor(formData).subscribe({
      next: (res) => {
        this.success = '¡Registro exitoso!';
        this.loading = false;
        // setTimeout(() => this.router.navigate(['/login']), 2000);
        alert('¡El profesor ha sido creado correctamente!');

        // Redirigimos a la lista de usuarios para ver el resultado
        this.router.navigate(['/users']);
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.message || 'Error en el servidor';
        console.error('Detalles del error:', err.error);
      }
    });
  }
  cancelarRegistro() {
    if (confirm('¿Estás seguro de que deseas cancelar el registro? Se perderán los datos ingresados.')) {
      this.router.navigate(['/login']);
    }
  }


}