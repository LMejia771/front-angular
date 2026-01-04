import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { User } from './laravel-api.service';
import { environment } from '../../environments/environment';

interface LoginResponse {
  success: boolean;
  token: string;
  user: User;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private baseUrl = environment.apiUrl;
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  private inactivityTimeout: any;
  // private readonly API_URL = environment.apiUrl;

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    // Tu lógica de carga síncrona original [cite: 2025-11-14]
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (savedToken && savedUser) {
      try {
        this.currentUserSubject.next(JSON.parse(savedUser));
        this.startInactivityTimer();
      } catch (e) {
        console.error('Error al parsear el usuario del localStorage:', e);
        this.cleanSession();
      }
    } else {
      this.cleanSession();
    }
  }

  login(credentials: any): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, credentials).pipe(
      tap(res => {
        // 1. LIMPIEZA TOTAL: Borramos cualquier rastro de sesiones anteriores (Admin o Profesores previos)
        localStorage.clear();
        this.currentUserSubject.next(null);

        // 2. PROCESAMIENTO DE FOTO:
        // Guardamos solo la ruta relativa para que el Dashboard la concatene bien
        if (res?.user?.photo && typeof res.user.photo === 'string') {
          let photoPath = res.user.photo;
          // Si la ruta trae "http", extraemos solo lo que sigue de /storage/
          if (photoPath.includes('/storage/')) {
            photoPath = photoPath.split('/storage/')[1];
          }
          res.user.photo = photoPath;
        }

        // 3. PERSISTENCIA: Guardamos los datos frescos del profesor actual
        localStorage.setItem('token', res.token);
        localStorage.setItem('user', JSON.stringify(res.user));
        this.currentUserSubject.next(res.user);

        this.loginSuccess();
      })
    );
  }

  /**
* CIRUGÍA: Registro de Profesor (Imagen 4) [cite: 2025-12-01]
* Envía: name, email, password, password_confirmation, area, materias[]
*/
  registerProfessor(formData: FormData): Observable<any> {
    // Usamos baseUrl que es la que ya tienes configurada con environment
    return this.http.post(`${this.baseUrl}/professor-register`, formData);
  }


  logout() {
    this.cleanSession();
    this.router.navigate(['/login']);
  }

  // private cleanSession() {
  //   clearTimeout(this.inactivityTimeout);
  //   localStorage.removeItem('token');
  //   localStorage.removeItem('user');
  //   this.currentUserSubject.next(null);
  // }
  private cleanSession() {
    clearTimeout(this.inactivityTimeout);
    // Cambiamos removeItem por clear() para una limpieza total de la memoria del navegador
    localStorage.clear();
    // Notificamos a todos los componentes que ya no hay nadie logueado
    this.currentUserSubject.next(null);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  // Obtiene materias del catálogo filtradas


  // Método corregido usando tu variable baseUrl
  getCatalogoMaterias(area: string, semestre: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/catalogo/materias?area=${area}&semestre=${semestre}`);
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  public checkSessionOnInit(): Promise<void> {
    return new Promise((resolve) => {
      const savedToken = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');

      if (savedToken && savedUser) {
        try {
          this.currentUserSubject.next(JSON.parse(savedUser));
        } catch (e) {
          this.cleanSession();
        }
      } else {
        this.cleanSession();
      }
      resolve();
    });
  }

  // === CIERRE AUTOMÁTICO POR INACTIVIDAD ===
  startInactivityTimer() {
    clearTimeout(this.inactivityTimeout);
    this.inactivityTimeout = setTimeout(() => {
      alert('Sesión cerrada por inactividad');
      this.logout();
    }, 15 * 60 * 1000); // 15 minutos optimizado para TV [cite: 2025-11-14]
  }

  resetInactivityTimer() {
    this.startInactivityTimer();
  }

  loginSuccess() {
    this.startInactivityTimer();
    // Detectar actividad para resetear el timer [cite: 2025-12-01]
    ['click', 'mousemove', 'keypress', 'scroll', 'touchstart'].forEach(event => {
      document.addEventListener(event, () => this.resetInactivityTimer(), true);
    });
  }

  public get currentUserValue(): any {
    return this.currentUserSubject.value;
  }

  updateProfilePhoto(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('photo', file);

    return this.http.post(`${this.baseUrl}/profile/update-photo`, formData).pipe(
      tap((res: any) => {
        const currentUser = this.currentUserSubject.value;
        if (currentUser && res.photo_url) {
          // Actualizamos la propiedad photo conservando el resto del objeto User
          currentUser.photo = res.photo_url;

          // Persistencia idéntica a tu método login()
          localStorage.setItem('user', JSON.stringify(currentUser));
          this.currentUserSubject.next(currentUser);
        }
      })
    );
  }
}

