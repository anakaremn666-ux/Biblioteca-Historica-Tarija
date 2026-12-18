
import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import {
  IonApp,
  IonMenu,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  IonRouterOutlet,
  IonMenuButton
} from '@ionic/angular';
import { AuthService, PerfilUsuario } from './services/auth.service';
import { BibliotecaService } from './services/biblioteca.service';
import { API_URL } from './core/api.config';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    IonApp,
    IonMenu,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonRouterOutlet,
    IonMenuButton
  ]
})
export class AppComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly biblioteca = inject(BibliotecaService);

  readonly imagenUsuarioPredeterminada = 'assets/icon/usuario.png';

  perfil: PerfilUsuario | null = this.auth.obtenerPerfil();
  mostrarPerfil = false;
  fotoError = false;

  tieneSesion(): boolean {
    this.perfil = this.auth.obtenerPerfil();
    return this.auth.estaAutenticado();
  }

  nombreCompleto(): string {
    if (!this.perfil) {
      return 'Usuario';
    }

    return this.biblioteca.nombreCompleto(this.perfil);
  }

  obtenerFoto(): string {
    const foto = this.perfil?.foto?.trim();

    if (!foto || this.fotoError) {
      return this.imagenUsuarioPredeterminada;
    }

    if (
      foto.startsWith('http://') ||
      foto.startsWith('https://') ||
      foto.startsWith('data:image/')
    ) {
      return foto;
    }

    if (foto.startsWith('/api/')) {
      return `${API_URL.replace(/\/api$/, '')}${foto}`;
    }

    if (foto.startsWith('/personas/')) {
      return `${API_URL}${foto}`;
    }

    if (foto.startsWith('/')) {
      return `${API_URL}${foto}`;
    }

    return `${API_URL}/personas/foto/${encodeURIComponent(foto)}`;
  }

  usarFotoPredeterminada(): void {
    this.fotoError = true;
  }

  obtenerTelefono(): string {
    const telefonos = this.perfil?.telefonos;

    if (!telefonos || telefonos.length === 0) {
      return 'No registrado';
    }

    return telefonos[0].numero || 'No registrado';
  }

  alternarPerfil(): void {
    this.perfil = this.auth.obtenerPerfil();
    this.fotoError = false;
    this.mostrarPerfil = !this.mostrarPerfil;
  }

  cerrarPerfil(): void {
    this.mostrarPerfil = false;
  }

  irAMiCuenta(): void {
    this.mostrarPerfil = false;
    this.router.navigateByUrl('/folder/Mi-cuenta');
  }

  cerrarSesion(): void {
    this.mostrarPerfil = false;
    this.auth.cerrarSesion();
    this.perfil = null;
    this.fotoError = false;
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
