import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { LaravelApiService } from '../../services/laravel-api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-vod-player',
  standalone: true,                    // ← Correcto
  imports: [CommonModule],
  templateUrl: './vod-player.component.html',
  styleUrls: ['./vod-player.component.scss']
})
export class VodPlayerComponent implements OnInit {
  vodUrl = '';
  materiaName = '';
  currentTime = 0;
  duration = 0;
  userId = 0;

  constructor(
    private route: ActivatedRoute,
    private api: LaravelApiService,
    public auth: AuthService
  ) { }

  ngOnInit(): void {
    const vodName = this.route.snapshot.paramMap.get('vodName');
    const materia = this.route.snapshot.queryParamMap.get('materia') || 'Grabación';

    this.materiaName = materia;

    if (!vodName) {
      console.error('No se recibió el nombre del video');
      return;
    }


    // URL directa al archivo MP4 (funciona 100% en tu AMS)
    this.vodUrl = `http://192.168.0.111:5080/LiveApp/streams/${vodName}.mp4`;

    const user = this.auth.getCurrentUser();
    if (user) {
      this.userId = user.id;

      // CARGAR PROGRESO GUARDADO
      this.api.getProgress(this.userId, vodName).subscribe({
        next: (res) => {
          if (res.time && res.time > 0) {
            const video = document.getElementById('vodVideo') as HTMLVideoElement;
            if (video) {
              video.currentTime = res.time;
            }
          }
        },
        error: (err) => console.error('Error cargando progreso', err)
      });
    }

    // GUARDAR PROGRESO CADA 10 SEGUNDOS
    setInterval(() => {
      const video = document.getElementById('vodVideo') as HTMLVideoElement;
      if (video && this.userId && vodName) {
        this.api.saveProgress(this.userId, vodName, video.currentTime).subscribe({
          error: (err) => console.error('Error guardando progreso', err)
        });
      }
    }, 10000);
  }
  // Avance y retroceso

  skip(seconds: number) {
    const video = document.getElementById('vodVideo') as HTMLVideoElement;
    if (video) video.currentTime += seconds;
  }

  // Pantalla completa
  toggleFullscreen() {
    const video = document.getElementById('vodVideo') as HTMLVideoElement;
    if (video?.requestFullscreen) {
      video.requestFullscreen();

    }
  }

  // Actualizar tiempo actual
  onTimeUpdate(event: Event) {
    const video = event.target as HTMLVideoElement;
    this.currentTime = video.currentTime;
  }

  onLoadedMetadata(event: Event) {
    const video = event.target as HTMLVideoElement;
    this.duration = video.duration;
  }

  // Formatear tiempo bonito (MM:SS)
  formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
}