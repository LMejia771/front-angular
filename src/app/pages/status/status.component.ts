import { Component, OnInit } from '@angular/core';
import { ApiService, StatusResponse } from '../../services/api.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card">
      <h2>Estado del Backend</h2>
      <ng-container *ngIf="data; else loading">
        <p><strong>Estado:</strong> {{ data.status }}</p>
        <p><strong>Mensaje:</strong> {{ data.message }}</p>
        <p><strong>Fecha:</strong> {{ data.timestamp | date:'medium' }}</p>
      </ng-container>
      <ng-template #loading>Cargando...</ng-template>
    </div>
  `,
  styles: [`
    .card { padding: 20px; border: 1px solid #ccc; border-radius: 8px; margin: 20px; }
  `]
})
export class StatusComponent implements OnInit {
  data?: StatusResponse;

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.apiService.getStatus().subscribe({
      next: (response) => this.data = response,
      error: (err) => console.error('Error API:', err)
    });
  }
}
