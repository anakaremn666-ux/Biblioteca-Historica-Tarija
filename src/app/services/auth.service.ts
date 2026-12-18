
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../core/api.config';

export interface TelefonoUsuario {
  numero: string;
}

export interface PerfilUsuario {
  codper: number;
  ci: string | null;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string | null;
  estado: number;
  tipoPersonal: string;
  foto: string | null;
  login: string;
  telefonos: TelefonoUsuario[];
}

interface RespuestaLogin {
  success: boolean;
  usuario?: string;
  token?: string;
  mensaje?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly storageKey = 'bibliotecaMovilUsuario';
  private readonly tokenKey = 'bibliotecaMovilToken';

  async iniciarSesion(login: string, passwd: string): Promise<PerfilUsuario> {
    const respuesta = await firstValueFrom(
      this.http.post<RespuestaLogin>(
        `${API_URL}/auth/login`,
        { login, passwd },
        { withCredentials: true }
      )
    );

    if (!respuesta.success || !respuesta.usuario || !respuesta.token) {
      throw new Error(respuesta.mensaje || 'No se pudo iniciar sesión.');
    }

    localStorage.setItem(this.tokenKey, respuesta.token);

    const headers = new HttpHeaders({
      Authorization: `Bearer ${respuesta.token}`
    });

    try {
      const perfil = await firstValueFrom(
        this.http.get<PerfilUsuario>(
          `${API_URL}/movil/perfil/${encodeURIComponent(respuesta.usuario)}`,
          { headers }
        )
      );

      if (perfil.estado !== 1) {
        throw new Error('La cuenta está inactiva.');
      }

      localStorage.setItem(this.storageKey, JSON.stringify(perfil));

      return perfil;
    } catch (error) {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.storageKey);
      throw error;
    }
  }

  obtenerPerfil(): PerfilUsuario | null {
    const valor = localStorage.getItem(this.storageKey);

    if (!valor) {
      return null;
    }

    try {
      return JSON.parse(valor) as PerfilUsuario;
    } catch {
      localStorage.removeItem(this.storageKey);
      return null;
    }
  }

  obtenerToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  estaAutenticado(): boolean {
    return this.obtenerPerfil() !== null &&
      this.obtenerToken() !== null;
  }

  cerrarSesion(): void {
    const token = this.obtenerToken();

    if (token) {
      const headers = new HttpHeaders({
        Authorization: `Bearer ${token}`
      });

      this.http.post(
        `${API_URL}/auth/logout`,
        {},
        { headers, withCredentials: true }
      ).subscribe({
        error: () => undefined
      });
    }

    localStorage.removeItem(this.storageKey);
    localStorage.removeItem(this.tokenKey);
  }
}
