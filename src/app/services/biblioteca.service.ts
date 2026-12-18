
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../core/api.config';
import { PerfilUsuario } from './auth.service';

export interface Ejemplar {
  codinv: number;
  estado: number;
  disponible: number;
}

export interface Libro {
  codt: number;
  titulo: string;
  resumen: string | null;
  isbn: string | null;
  edicion: number | null;
  fechapub: string | null;
  area: string;
  editorial: string;
  autores: string;
  tipos: string;
  documento: string | null;
  documentoDisponible: boolean;
  cantidadEjemplares: number;
  cantidadDisponibles: number;
  cantidadPrestados: number;
  cantidadBaja: number;
}

export interface EjemplarPrestamo extends Ejemplar {
  titulo: string;
  codt: number;
  estadoDetalle: number;
}

export interface Prestamo {
  codp: number;
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: number;
  estado: number;
  ejemplares: EjemplarPrestamo[];
}

export interface RespuestaPrestamos {
  mensaje: string;
  prestamos: Prestamo[];
}

export interface Devolucion {
  codd: number;
  fecha: string;
  codp: number;
  codinv: number;
  titulo: string;
}

@Injectable({ providedIn: 'root' })
export class BibliotecaService {
  private readonly http = inject(HttpClient);

  private headers(): HttpHeaders {
    const token = localStorage.getItem('bibliotecaMovilToken');
    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }

  async listarCatalogo(buscar = ''): Promise<Libro[]> {
    let params = new HttpParams();

    if (buscar.trim()) {
      params = params.set('buscar', buscar.trim());
    }

    return firstValueFrom(
      this.http.get<Libro[]>(
        `${API_URL}/movil/catalogo`,
        { params, headers: this.headers() }
      )
    );
  }

  async listarEjemplares(codt: number): Promise<Ejemplar[]> {
    return firstValueFrom(
      this.http.get<Ejemplar[]>(
        `${API_URL}/movil/catalogo/${codt}/ejemplares`,
        { headers: this.headers() }
      )
    );
  }

  async listarPrestamos(login: string): Promise<RespuestaPrestamos> {
    return firstValueFrom(
      this.http.get<RespuestaPrestamos>(
        `${API_URL}/movil/prestamos/${encodeURIComponent(login)}`,
        { headers: this.headers() }
      )
    );
  }

  async registrarPrestamo(
    login: string,
    datos: {
      fini: string;
      ffin: string;
      tipopres: number;
      codigosInventario: number[];
    }
  ): Promise<void> {
    await firstValueFrom(
      this.http.post(
        `${API_URL}/movil/prestamos/${encodeURIComponent(login)}`,
        datos,
        { headers: this.headers() }
      )
    );
  }

  async listarDevoluciones(login: string): Promise<Devolucion[]> {
    return firstValueFrom(
      this.http.get<Devolucion[]>(
        `${API_URL}/movil/devoluciones/${encodeURIComponent(login)}`,
        { headers: this.headers() }
      )
    );
  }

  async registrarDevolucion(
    login: string,
    codp: number,
    codigosInventario: number[]
  ): Promise<void> {
    await firstValueFrom(
      this.http.post(
        `${API_URL}/movil/devoluciones/${encodeURIComponent(login)}`,
        {
          codp,
          codigosInventario
        },
        { headers: this.headers() }
      )
    );
  }

  obtenerUrlDocumento(codt: number): string {
    return `${API_URL}/busquedas-digitales/${codt}/documento`;
  }

  nombreCompleto(perfil: PerfilUsuario): string {
    return [perfil.nombre, perfil.ap, perfil.am]
      .filter(Boolean)
      .join(' ');
  }
}
