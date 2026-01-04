import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class GrabacionesService {
  private apiUrl = 'http://127.0.0.1:8000/api'; // Tu URL de Laravel [cite: 2025-12-17]

  constructor(private http: HttpClient) { }

  getGrabacionesPorUsuario(): Observable<any> {
    // No necesitas pasar el Token aquí, ¡el Interceptor ya lo hace por ti! [cite: 2025-12-17]
    return this.http.get(`${this.apiUrl}/grabaciones-filtradas`);
  }
}