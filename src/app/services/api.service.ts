import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface StatusResponse {
  status: string;
  message: string;
  timestamp: string;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private apiUrl = 'http://192.168.0.104:8000/api';

  // private apiUrl = `${environment.apiUrl}/status`;
  private baseUrl: string = environment.apiUrl;
  private statusUrl: string = `${environment.apiUrl}/status`;

  constructor(private http: HttpClient) { }

  // 1. Obtener semestres y sus materias
  getDatosRegistro(area?: string) {
    let url = 'http://192.168.0.104:8000/api/semestres';

    // Si viene el área, la añadimos a la URL como ?area=Sistemas
    if (area) {
      url += `?area=${area}`;
    }

    return this.http.get(url);
  }

  // 2. Guardar la selección manual del usuario
  guardarRegistro(data: { user_id: number, subject_ids: number[] }): Observable<any> {
    return this.http.post(`${this.baseUrl}/guardar-registro`, data);
  }


  getSemestres(): Observable<any> {
    return this.http.get(`${this.baseUrl}/semestres-public`);
  }

  // 3. Jalar todas las materias (Opcional, si lo necesitas aparte)
  getSubjects(): Observable<any> {
    return this.http.get(`${this.baseUrl}/subjects-public`);
  }

  getStatus(): Observable<StatusResponse> {
    return this.http.get<StatusResponse>(this.statusUrl);
  }

  post(endpoint: string, data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/${endpoint}`, data);
  }

  eliminarSemestre(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/semestres/${id}`);
  }

  // 2. Para editar un semestre (corregir nombre o área)
  actualizarSemestre(id: number, payload: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/semestres/${id}`, payload);
  }


}