import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AppError, EstadoTarea, NuevaTarea, Tarea } from '../models/tarea.model';
import { aAppError } from './app-error';
import { LoggerService } from './logger.service';
import { ApiTodo, tareaDesdeApi, tareaHaciaApi } from './tarea.mapper';
import { TareaUtilitiesService, inicioDelDia } from './tarea-utilities.service';

const tareasUrl = (): string => `${environment.apiUrl}/todos`;

const noEncontrada = (id: number): AppError => ({ status: 404, message: `Tarea ${id} no encontrada` });

/**
 * Estado y acceso a datos de las tareas.
 *
 * Igual que el servicio de usuarios, funciona con dos tipos de API (`environment.persistentApi`):
 *
 * - **Backend propio (`/todos`):** guarda los cambios. Cada operación llega al servidor y el signal `tareas` se
 *   actualiza con lo que éste responde. Las lecturas siempre piden los datos al servidor (así se ven las tareas
 *   que desaparecen al borrar un usuario, por el borrado en cascada).
 * - **JSONPlaceholder:** no guarda nada, así que se carga una vez y las escrituras se hacen solo en memoria.
 *
 * El estado vive en el signal `tareas`; `tareasProcesadas` es su versión ordenada. Los métodos devuelven
 * `Observable`, y los errores llegan como {@link AppError}.
 */
@Injectable({ providedIn: 'root' })
export class TareaService {
  private readonly http = inject(HttpClient);
  private readonly utilidades = inject(TareaUtilitiesService);
  private readonly logger = inject(LoggerService);

  private readonly _tareas = signal<Tarea[]>([]);
  /** Tareas en memoria, de solo lectura. */
  readonly tareas = this._tareas.asReadonly();
  /** Las mismas tareas ordenadas (vencimiento, prioridad, creación; sin fecha al final). */
  readonly tareasProcesadas = computed(() => this.utilidades.ordenarTareas(this._tareas()));

  private cargadas = false;

  private get persistente(): boolean {
    return environment.persistentApi;
  }

  /**
   * Obtiene todas las tareas. Con el backend propio siempre las pide al servidor; con JSONPlaceholder solo la
   * primera vez (después sirve la memoria, que contiene los cambios locales).
   * @returns Observable con la lista completa; falla con un `AppError`.
   */
  obtenerTareas(): Observable<Tarea[]> {
    if (!this.persistente && this.cargadas) {
      return of(this._tareas());
    }
    return this.http.get<ApiTodo[]>(tareasUrl()).pipe(
      map((lista) => lista.map(tareaDesdeApi)),
      tap((lista) => {
        this._tareas.set(lista);
        this.cargadas = true;
        this.logger.info(`[Tareas] ${lista.length} tareas cargadas`);
      }),
      catchError((error) => this.fallo('cargar las tareas', error)),
    );
  }

  /**
   * Obtiene una tarea por su ID.
   * @param id - Identificador único de la tarea.
   * @returns Observable con la tarea encontrada, o `undefined` si no existe.
   */
  obtenerTarea(id: number): Observable<Tarea | undefined> {
    if (!this.persistente) {
      return this.obtenerTareas().pipe(map((lista) => lista.find((t) => t.id === id)));
    }
    return this.http.get<ApiTodo>(`${tareasUrl()}/${id}`).pipe(
      map(tareaDesdeApi),
      catchError((error) => {
        const appError = aAppError(error);
        return appError.status === 404 ? of(undefined) : this.fallo(`cargar la tarea ${id}`, error);
      }),
    );
  }

  /**
   * Obtiene las tareas asignadas a un usuario y las deja actualizadas en el signal `tareas` (así las vistas
   * que lo leen, como la lista del detalle de usuario, reaccionan solas a los cambios).
   * @param usuarioId - Identificador del usuario.
   * @returns Observable con las tareas de ese usuario.
   */
  obtenerTareasPorUsuario(usuarioId: number): Observable<Tarea[]> {
    if (!this.persistente) {
      return this.obtenerTareas().pipe(map((lista) => lista.filter((t) => t.usuarioAsignadoId === usuarioId)));
    }
    return this.http.get<ApiTodo[]>(tareasUrl(), { params: { userId: usuarioId } }).pipe(
      map((lista) => lista.map(tareaDesdeApi)),
      tap((suyas) =>
        this._tareas.update((lista) => [...lista.filter((t) => t.usuarioAsignadoId !== usuarioId), ...suyas]),
      ),
      catchError((error) => this.fallo(`cargar las tareas del usuario ${usuarioId}`, error)),
    );
  }

  /**
   * Crea una tarea.
   * @param nuevaTarea - Datos de la tarea (el servidor asigna `id` y `fechaCreacion`).
   * @returns Observable con la tarea creada.
   */
  agregarTarea(nuevaTarea: NuevaTarea): Observable<Tarea> {
    if (!this.persistente) {
      return this.obtenerTareas().pipe(
        map((lista) => {
          const tarea: Tarea = {
            ...nuevaTarea,
            id: Math.max(0, ...lista.map((t) => t.id)) + 1,
            fechaCreacion: new Date(),
            fechaCompletada:
              nuevaTarea.estado === EstadoTarea.COMPLETADA ? (nuevaTarea.fechaCompletada ?? inicioDelDia()) : undefined,
          };
          this._tareas.update((l) => [...l, tarea]);
          return tarea;
        }),
      );
    }
    return this.http.post<ApiTodo>(tareasUrl(), tareaHaciaApi(nuevaTarea)).pipe(
      map(tareaDesdeApi),
      tap((tarea) => {
        this._tareas.update((lista) => [...lista, tarea]);
        this.logger.info(`[Tareas] Tarea ${tarea.id} creada`);
      }),
      catchError((error) => this.fallo('crear la tarea', error)),
    );
  }

  /**
   * Cambia solo los campos indicados de una tarea.
   * @param id - Identificador de la tarea.
   * @param cambios - Campos a modificar. Una `fechaVencimiento` o `descripcion` vacías la borran.
   * @returns Observable con la tarea actualizada; falla con `AppError` 404 si no existe.
   */
  actualizarTarea(id: number, cambios: Partial<NuevaTarea>): Observable<Tarea> {
    const reemplazar = (tarea: Tarea) => this._tareas.update((l) => l.map((t) => (t.id === id ? tarea : t)));
    if (!this.persistente) {
      return this.obtenerTareas().pipe(
        map((lista) => {
          const actual = lista.find((t) => t.id === id);
          if (!actual) {
            throw noEncontrada(id);
          }
          const estado = cambios.estado ?? actual.estado;
          const tarea: Tarea = {
            ...actual,
            ...cambios,
            fechaCompletada:
              estado === EstadoTarea.COMPLETADA
                ? (cambios.fechaCompletada ?? actual.fechaCompletada ?? inicioDelDia())
                : undefined,
          };
          reemplazar(tarea);
          return tarea;
        }),
      );
    }
    return this.http.patch<ApiTodo>(`${tareasUrl()}/${id}`, tareaHaciaApi(cambios)).pipe(
      map(tareaDesdeApi),
      tap((tarea) => {
        reemplazar(tarea);
        this.logger.info(`[Tareas] Tarea ${id} actualizada`);
      }),
      catchError((error) => this.fallo(`actualizar la tarea ${id}`, error)),
    );
  }

  /**
   * Elimina una tarea.
   * @param id - Identificador de la tarea.
   * @returns Observable que completa al borrarla; falla con `AppError` 404 si no existe.
   */
  eliminarTarea(id: number): Observable<void> {
    const quitar = () => this._tareas.update((l) => l.filter((t) => t.id !== id));
    if (!this.persistente) {
      return this.obtenerTareas().pipe(
        map((lista) => {
          if (!lista.some((t) => t.id === id)) {
            throw noEncontrada(id);
          }
          quitar();
        }),
      );
    }
    return this.http.delete<void>(`${tareasUrl()}/${id}`).pipe(
      tap(() => {
        quitar();
        this.logger.info(`[Tareas] Tarea ${id} eliminada`);
      }),
      map(() => undefined),
      catchError((error) => this.fallo(`eliminar la tarea ${id}`, error)),
    );
  }

  /** Registra el fallo y lo convierte en `AppError`. */
  private fallo(accion: string, error: unknown): Observable<never> {
    const appError = aAppError(error);
    this.logger.info(`[Tareas] No se pudo ${accion}: ${appError.status} ${appError.message}`);
    return throwError(() => appError);
  }
}
