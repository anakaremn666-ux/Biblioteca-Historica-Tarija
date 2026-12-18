
import { Component, ChangeDetectorRef, effect, inject, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonContent,
  IonButton
} from '@ionic/angular';
import { AuthService, PerfilUsuario } from '../services/auth.service';
import {
  BibliotecaService,
  Devolucion,
  Ejemplar,
  Libro,
  Prestamo
} from '../services/biblioteca.service';

@Component({
  selector: 'app-folder',
  templateUrl: './folder.page.html',
  styleUrls: ['./folder.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonButton,
    RouterLink
  ]
})
export class FolderPage {
  readonly folder = input.required<string>();

  private readonly biblioteca = inject(BibliotecaService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly apiUrl = 'http://localhost:8081/api';
  private fotoObjectUrl = '';

  perfil: PerfilUsuario | null = this.auth.obtenerPerfil();

  libros: Libro[] = [];
  librosFiltrados: Libro[] = [];
  ejemplares: Ejemplar[] = [];
  prestamos: Prestamo[] = [];
  devoluciones: Devolucion[] = [];

  ejemplaresSeleccionados: number[] = [];
  seleccionDevolucion: Record<number, number[]> = {};

  busqueda = '';
  libroSeleccionado: number | null = null;
  libroParaPrestamo: number | null = null;

  fechaInicio = this.fechaHoy();
  fechaFin = this.fechaMasDias(7);

  tipoPrestamo = 1;

  cargando = false;
  cargandoEjemplares = false;
  guardando = false;

  error = '';
  mensaje = '';
  mensajePrestamos = '';
  fotoPerfilUrl = '';

  constructor() {
    effect(() => {
      const seccion = this.folder();

      const seccionNormalizada = seccion
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/-/g, ' ')
        .trim()
        .toLowerCase();

      this.error = '';
      this.mensaje = '';

      if (seccionNormalizada === 'consultar libros') {
        void this.cargarCatalogo();
      }

      if (
        seccionNormalizada === 'prestamos' ||
        seccionNormalizada === 'mis prestamos'
      ) {
        void this.cargarPrestamos();
      }

      if (seccionNormalizada === 'devoluciones') {
        void this.cargarPrestamos();
        void this.cargarDevoluciones();
      }

      if (seccionNormalizada === 'mi cuenta') {
        void this.cargarFotoPerfil();
      }
    });
  }

  nombreCompleto(): string {
    if (!this.perfil) return 'Lector';
    return this.biblioteca.nombreCompleto(this.perfil);
  }

  obtenerNombreSeccion(): string {
    return this.folder().replaceAll('-', ' ');
  }

  async cargarFotoPerfil(): Promise<void> {
    this.perfil = this.auth.obtenerPerfil();

    const foto = this.perfil?.foto?.trim();

    this.limpiarFotoAnterior();
    this.fotoPerfilUrl = '';

    if (!foto) {
      this.cdr.detectChanges();
      return;
    }

    if (foto.startsWith('data:image/')) {
      this.fotoPerfilUrl = foto;
      this.cdr.detectChanges();
      return;
    }

    const nombreFoto = foto.split('/').pop();

    if (!nombreFoto) {
      this.cdr.detectChanges();
      return;
    }

    const token = this.auth.obtenerToken();

    if (!token) {
      this.cdr.detectChanges();
      return;
    }

    try {
      const respuesta = await fetch(
        `${this.apiUrl}/personas/foto/${encodeURIComponent(nombreFoto)}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!respuesta.ok) {
        throw new Error('No se pudo cargar la fotografía del usuario.');
      }

      const imagen = await respuesta.blob();

      this.fotoObjectUrl = URL.createObjectURL(imagen);
      this.fotoPerfilUrl = this.fotoObjectUrl;

      this.cdr.detectChanges();
    } catch (error) {
      console.error('ERROR AL CARGAR FOTO DE PERFIL:', error);
      this.fotoPerfilUrl = '';
      this.cdr.detectChanges();
    }
  }

  limpiarFotoAnterior(): void {
    if (this.fotoObjectUrl) {
      URL.revokeObjectURL(this.fotoObjectUrl);
      this.fotoObjectUrl = '';
    }
  }

  errorFotoPerfil(): void {
    this.limpiarFotoAnterior();
    this.fotoPerfilUrl = '';
    this.cdr.detectChanges();
  }

  async cargarCatalogo(): Promise<void> {
    this.cargando = true;
    this.error = '';

    try {
      this.libros = await this.biblioteca.listarCatalogo();
      this.filtrarLibros();
    } catch (error) {
      this.error = this.mensajeError(
        error,
        'No se pudo cargar el catálogo. Verifica que el backend esté iniciado.'
      );
    } finally {
      this.cargando = false;
    }
  }

  filtrarLibros(): void {
    const termino = this.busqueda.trim().toLocaleLowerCase();

    this.librosFiltrados = this.libros.filter(libro =>
      [
        libro.titulo,
        libro.autores,
        libro.isbn ?? '',
        libro.area,
        libro.editorial
      ]
        .join(' ')
        .toLocaleLowerCase()
        .includes(termino)
    );
  }

  async consultarEjemplares(libro: Libro): Promise<void> {
    if (this.libroSeleccionado === libro.codt) {
      this.libroSeleccionado = null;
      this.ejemplares = [];
      return;
    }

    this.libroSeleccionado = libro.codt;
    this.cargandoEjemplares = true;
    this.ejemplares = [];

    try {
      this.ejemplares = await this.biblioteca.listarEjemplares(libro.codt);
    } catch (error) {
      this.error = this.mensajeError(
        error,
        'No se pudieron consultar los ejemplares.'
      );
    } finally {
      this.cargandoEjemplares = false;
    }
  }

  async cargarPrestamos(): Promise<void> {
    this.perfil = this.auth.obtenerPerfil();

    const login = this.perfil?.login;

    if (!login) {
      this.error = 'No se pudo identificar al usuario conectado.';
      this.prestamos = [];
      this.mensajePrestamos = '';
      this.cargando = false;
      this.cdr.detectChanges();
      return;
    }

    this.cargando = true;
    this.error = '';
    this.mensajePrestamos = '';

    try {
      const respuesta = await this.biblioteca.listarPrestamos(login);

      this.prestamos = (respuesta.prestamos ?? []).map(prestamo => ({
        ...prestamo,
        codp: Number(prestamo.codp),
        estado: Number(prestamo.estado),
        ejemplares: (prestamo.ejemplares ?? []).map(ejemplar => ({
          ...ejemplar,
          codinv: Number(ejemplar.codinv),
          codt: Number(ejemplar.codt),
          estado: Number(ejemplar.estado),
          estadoDetalle: Number(ejemplar.estadoDetalle),
          disponible: Number(ejemplar.disponible)
        }))
      }));

      this.mensajePrestamos = respuesta.mensaje ?? '';

      console.log('PRÉSTAMOS NORMALIZADOS:', this.prestamos);
      console.log('CANTIDAD DE PRÉSTAMOS:', this.prestamos.length);

      this.cdr.detectChanges();
    } catch (error) {
      this.prestamos = [];
      this.mensajePrestamos = '';

      this.error = this.mensajeError(
        error,
        'No se pudieron cargar tus préstamos.'
      );

      this.cdr.detectChanges();
    } finally {
      this.cargando = false;
      this.cdr.detectChanges();
    }
  }

  async cargarDevoluciones(): Promise<void> {
    const login = this.perfil?.login;

    if (!login) return;

    try {
      this.devoluciones = await this.biblioteca.listarDevoluciones(login);
    } catch (error) {
      this.error = this.mensajeError(
        error,
        'No se pudo cargar el historial de devoluciones.'
      );
    }
  }

  async seleccionarLibroPrestamo(codt: number): Promise<void> {
    this.libroParaPrestamo = Number(codt);
    this.ejemplaresSeleccionados = [];
    this.libroSeleccionado = Number(codt);
    this.cargandoEjemplares = true;

    try {
      this.ejemplares = await this.biblioteca.listarEjemplares(Number(codt));
    } catch (error) {
      this.error = this.mensajeError(
        error,
        'No se pudieron cargar los ejemplares del libro.'
      );
    } finally {
      this.cargandoEjemplares = false;
    }
  }

  cambiarSeleccionEjemplar(codinv: number, marcado: boolean): void {
    if (marcado && !this.ejemplaresSeleccionados.includes(codinv)) {
      this.ejemplaresSeleccionados = [
        ...this.ejemplaresSeleccionados,
        codinv
      ];
    } else {
      this.ejemplaresSeleccionados =
        this.ejemplaresSeleccionados.filter(
          codigo => codigo !== codinv
        );
    }
  }

  async registrarPrestamo(): Promise<void> {
    const login = this.perfil?.login;

    if (!login) return;

    if (!this.ejemplaresSeleccionados.length) {
      this.error = 'Selecciona al menos un ejemplar disponible.';
      return;
    }

    if (
      !this.fechaInicio ||
      !this.fechaFin ||
      this.fechaFin < this.fechaInicio
    ) {
      this.error = 'Verifica las fechas del préstamo.';
      return;
    }

    this.guardando = true;
    this.error = '';
    this.mensaje = '';

    try {
      await this.biblioteca.registrarPrestamo(login, {
        fini: this.fechaInicio,
        ffin: this.fechaFin,
        tipopres: Number(this.tipoPrestamo),
        codigosInventario: this.ejemplaresSeleccionados
      });

      this.mensaje = 'El préstamo fue registrado correctamente.';
      this.ejemplaresSeleccionados = [];
      this.libroParaPrestamo = null;

      await this.cargarPrestamos();
    } catch (error) {
      this.error = this.mensajeError(
        error,
        'No se pudo registrar el préstamo.'
      );
    } finally {
      this.guardando = false;
    }
  }

  cambiarSeleccionDevolucion(
    codp: number,
    codinv: number,
    marcado: boolean
  ): void {
    const actual = this.seleccionDevolucion[codp] ?? [];

    this.seleccionDevolucion[codp] = marcado
      ? [...actual, codinv]
      : actual.filter(codigo => codigo !== codinv);
  }

  async registrarDevolucion(prestamo: Prestamo): Promise<void> {
    const login = this.perfil?.login;

    if (!login) return;

    const codigos = this.seleccionDevolucion[prestamo.codp] ?? [];

    if (!codigos.length) {
      this.error = 'Selecciona los ejemplares que deseas devolver.';
      return;
    }

    this.guardando = true;
    this.error = '';
    this.mensaje = '';

    try {
      await this.biblioteca.registrarDevolucion(
        login,
        prestamo.codp,
        codigos
      );

      this.mensaje = 'La devolución fue registrada correctamente.';
      this.seleccionDevolucion[prestamo.codp] = [];

      await Promise.all([
        this.cargarPrestamos(),
        this.cargarDevoluciones()
      ]);
    } catch (error) {
      this.error = this.mensajeError(
        error,
        'No se pudo registrar la devolución.'
      );
    } finally {
      this.guardando = false;
    }
  }

  ejemplaresPendientes(prestamo: Prestamo) {
    return (prestamo.ejemplares ?? []).filter(
      ejemplar =>
        Number(ejemplar.estadoDetalle) === 1 &&
        Number(ejemplar.estado) === 1
    );
  }

  hayEjemplaresDisponibles(): boolean {
    return this.ejemplares.some(
      ejemplar =>
        Number(ejemplar.estado) === 1 &&
        Number(ejemplar.disponible) === 1
    );
  }

  hayPrestamosPendientes(): boolean {
    return this.prestamos.some(
      prestamo =>
        Number(prestamo.estado) === 1 &&
        this.ejemplaresPendientes(prestamo).length > 0
    );
  }

  obtenerUrlDocumento(codt: number): string {
    return this.biblioteca.obtenerUrlDocumento(codt);
  }

  abrirDocumento(codt: number): void {
    window.open(
      this.obtenerUrlDocumento(codt),
      '_blank',
      'noopener'
    );
  }

  obtenerTelefonos(): string {
    const telefonos = this.perfil?.telefonos ?? [];

    return telefonos.length
      ? telefonos.map(telefono => telefono.numero).join(', ')
      : 'No registrados';
  }

  cerrarSesion(): void {
    this.limpiarFotoAnterior();
    this.auth.cerrarSesion();
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private fechaHoy(): string {
    return this.formatearFecha(new Date());
  }

  private fechaMasDias(dias: number): string {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + dias);
    return this.formatearFecha(fecha);
  }

  private formatearFecha(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
  }

  private mensajeError(
    error: unknown,
    predeterminado: string
  ): string {
    if (
      typeof error === 'object' &&
      error !== null &&
      'error' in error
    ) {
      const contenido = (
        error as {
          error?: {
            mensaje?: string;
            message?: string;
          };
        }
      ).error;

      if (contenido?.mensaje) return contenido.mensaje;
      if (contenido?.message) return contenido.message;
    }

    if (error instanceof Error) return error.message;

    return predeterminado;
  }
}
