
import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonInput,
  IonButton,
  IonSpinner
} from '@ionic/angular';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Default,
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonInput,
    IonButton,
    IonSpinner
  ]
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  login = '';
  passwd = '';
  error = '';
  cargando = false;

  async ingresar(): Promise<void> {
    this.error = '';

    if (!this.login.trim() || !this.passwd) {
      this.error = 'Ingresa tu usuario y contraseña.';
      return;
    }

    this.cargando = true;

    try {
      await this.auth.iniciarSesion(
        this.login.trim(),
        this.passwd
      );

      await this.router.navigateByUrl('/folder/Prestamos', {
        replaceUrl: true
      });
    } catch (error) {
      this.error = error instanceof Error
        ? error.message
        : 'No se pudo conectar con el servidor.';
    } finally {
      this.cargando = false;
    }
  }
}
