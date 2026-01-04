import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LaravelApiService } from '../../services/laravel-api.service';

@Component({
  selector: 'app-upload-document',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './upload-document.component.html',
  styleUrls: ['./upload-document.component.scss']
})
export class UploadDocumentComponent {
  file: File | null = null;
  materiaId = ''; // ID de la materia
  error = '';

  constructor(private api: LaravelApiService) { }

  onFileSelected(event: any) {
    this.file = event.target.files[0];
  }

  upload() {
    if (!this.file || !this.materiaId) {
      this.error = 'Selecciona archivo y materia';
      return;
    }

    const formData = new FormData();
    formData.append('file', this.file);
    formData.append('materia_id', this.materiaId);

    this.api.uploadDocument(formData).subscribe({
      next: () => alert('Documento subido'),
      error: (err) => this.error = err.error.message
    });
  }
}