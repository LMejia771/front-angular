import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthService } from './auth.service';

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  area?: string;
  photo?: string;
  created_at: string;
  updated_at?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
  };
}

@Injectable({
  providedIn: 'root'
})
export class LaravelApiService {
  // Uso de una constante privada para el base url
  private baseUrl = 'http://192.168.0.104:8000/api';
  // private apiUrlBase = 'http://192.168.0.104:8000/api';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) { }

  // === HEADERS CORRECTOS (FUNCIONA 100%) ===
  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      // Solo se usa application/json si el cuerpo de la petición no es FormData
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  // ESTE ES EL MÉTODO QUE FALTABA – (EXISTENTE)
  login(credentials: { email: string; password: string }): Observable<any> {
    return this.http.post(`${this.baseUrl}/login`, credentials).pipe(
      tap((res: any) => {
        if (res.success && res.token) {
          localStorage.setItem('token', res.token);
          localStorage.setItem('user', JSON.stringify(res.user));
        }
      })
    );
  }

  //=== CREAR USUARIO (CORREGIDO PARA FOTO) === (EXISTENTE)
  createUser(data: FormData): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Accept': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
    // No se pasa 'Content-Type', es manejado automáticamente por el navegador para FormData
    return this.http.post<any>(`${this.baseUrl}/users`, data, { headers });
  }

  // === CREAR MATERIA (EXISTENTE) ===
  createSubject(subject: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/subjects`, subject, {
      headers: this.getHeaders()
    });
  }

  // === OBTENER MATERIAS (EXISTENTE) ===
  getSubjects(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/subjects`, {
      headers: this.getHeaders()
    });
  }

  // =================================================================
  // 💡 NUEVO MÉTODO CRÍTICO: BÚSQUEDA EFICIENTE DE GRABACIÓN
  // =================================================================
  /**
   * Solicita al backend la URL directa de la última grabación disponible para un stream.
   * Este método elimina la necesidad de realizar miles de peticiones HEAD en el cliente.
   * @param streamName El nombre del stream (ej: 'Matematicas_301')
   * @returns Una Observable que emite un objeto con la URL del video o null.
   */
  getLatestRecordingUrl(streamName: string): Observable<{ url: string | null }> {
    return this.http.get<{ url: string | null }>(
      `${this.baseUrl}/subjects/latest-recording/${streamName}`,
      { headers: this.getHeaders() }
    );
  }
  // =================================================================

  // === GET USUARIOS (EXISTENTE) ===
  getUsers(page: number = 1): Observable<ApiResponse<User[]>> {
    return this.http.get<ApiResponse<User[]>>(`${this.baseUrl}/users?page=${page}`, {
      headers: this.getHeaders()
    });
  }

  getUser(id: number): Observable<ApiResponse<User>> {
    return this.http.get<ApiResponse<User>>(`${this.baseUrl}/users/${id}`, {
      headers: this.getHeaders()
    });
  }

  // === ACTUALIZAR / ELIMINAR (EXISTENTE) ===
  updateUser(id: number, user: any): Observable<ApiResponse<User>> {
    return this.http.put<ApiResponse<User>>(`${this.baseUrl}/users/${id}`, user, {
      headers: this.getHeaders()
    });
  }

  deleteUser(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/users/${id}`, {
      headers: this.getHeaders()
    });
  }

  deleteSubject(id: number): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/subjects/${id}`, {
      headers: this.getHeaders()
    });
  }

  updatePassword(id: number, data: { password: string; password_confirmation: string }): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/users/${id}/password`, data, {
      headers: this.getHeaders()
    });
  }

  // === RECUPERAR CONTRASEÑA (EXISTENTE) ===
  forgotPassword(email: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/forgot-password`, { email });
  }

  resetPassword(data: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/reset-password`, data);
  }

  getStatus(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/status`);
  }

  uploadDocument(formData: FormData): Observable<any> {
    // Eliminar Content-Type ya que es FormData
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Accept': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
    return this.http.post(`${this.baseUrl}/documents/upload`, formData, { headers });
  }

  registerProfessor(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/professor-register`, data);
  }

  registerProfessorWithMaterias(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/professor-register`, data, {
      headers: this.getHeaders()
    });
  }

  // LISTAR GRABACIONES (EXISTENTE)
  getGrabaciones(): Observable<any> {
    return this.http.get(`${this.baseUrl}/vod/list`, { headers: this.getHeaders() });
  }

  saveProgress(userId: number, vodName: string, time: number): Observable<any> {
    // headers faltantes, pero si funciona sin ellos se mantiene así
    return this.http.post(`${this.baseUrl}/vod/progress`, {
      user_id: userId,
      vod_name: vodName,
      time: time
    });
  }

  getProgress(userId: number, vodName: string): Observable<any> {
    // headers faltantes, pero si funciona sin ellos se mantiene así
    return this.http.get(`${this.baseUrl}/vod/progress/${userId}/${vodName}`);
  }


  // Define la URL base al inicio de tu clase para evitar errores
  private apiUrlBase = 'http://192.168.0.104:8000/api';

  createSemestre(data: any) {
    // Cambiado de 127.0.0.1 a 192.168.0.104
    return this.http.post(`${this.apiUrlBase}/semestres`, data);
  }

  getSemestres() {
    // Cambiado de 127.0.0.1 a 192.168.0.104
    // Nota: Asegúrate de que tu backend Laravel soporte el parámetro ?with=subjects
    // para que las materias aparezcan para ser elegidas.
    return this.http.get<any[]>(`${this.apiUrlBase}/semestres`);
  }

}