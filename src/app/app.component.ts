
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './shared/header/header.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent { }






// import { Component } from '@angular/core';
// import { RouterOutlet } from '@angular/router';  // ← ASÍ ES EN ANGULAR 19
// import { AuthService } from './services/auth.service';

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [
//     RouterOutlet  // ← IMPORTADO CORRECTAMENTE
//   ],
//   templateUrl: './app.component.html',
//   styleUrls: ['./app.component.scss']
// })
// export class AppComponent {

//   constructor(public authService: AuthService) { }

//   confirmLogout() {
//     if (confirm('¿Estás seguro de que quieres cerrar sesión?')) {
//       this.authService.logout();
//     }
//   }
// }