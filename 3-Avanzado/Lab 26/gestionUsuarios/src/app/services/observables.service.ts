import { Injectable, inject } from '@angular/core';
import { Observable, of, throwError, timer } from 'rxjs';
import { delay, map, switchMap } from 'rxjs/operators';
import { UserInterface } from '../interfaces/user';
import { FilterUsersPipe } from '../pipes/filter-users-pipe';
import { User } from './user';

/**
 * Servicio dedicado a proporcionar ejemplos de Observables
 * para fines educativos y demostración de operadores RxJS.
 */
@Injectable({
  providedIn: 'root',
})
export class ObservablesService {
  private readonly userService = inject(User);
  private readonly filterUsers = new FilterUsersPipe();

  /**
   * EJEMPLO: búsqueda de usuarios con delay simulado.
   * Demuestra operaciones asíncronas y transformación de datos; los usuarios salen del servicio
   * principal (backend local o JSONPlaceholder, según lo que detecte la aplicación al arrancar).
   */
  buscarUsuarios(termino: string): Observable<UserInterface[]> {
    return this.userService.getUsers().pipe(
      delay(300), // Simula latencia de red adicional
      map((usuarios) => this.filterUsers.transform(usuarios, termino)),
    );
  }

  /** EJEMPLO: observable que emite un valor simple. */
  obtenerEstadoServidor(): Observable<string> {
    return of('Online').pipe(delay(100));
  }

  /** EJEMPLO: observable que emite un objeto. */
  obtenerConfiguracion(): Observable<{ idioma: string; tema: string }> {
    return of({ idioma: 'es', tema: 'claro' }).pipe(delay(150));
  }

  /**
   * EJEMPLO: petición simulada con delay variable, para demostrar las diferencias entre
   * switchMap, mergeMap y concatMap.
   */
  peticionSimulada(numero: number): Observable<string> {
    // Cada petición tarda un tiempo distinto para que se vea la diferencia
    const delays = [800, 400, 600];
    const delayTime = delays[numero - 1] || 500;

    return of(`Petición ${numero} completada`).pipe(delay(delayTime));
  }

  /**
   * EJEMPLO: petición que puede fallar (70 % de probabilidad de error), para demostrar
   * `retry` y `catchError`.
   */
  peticionConError(): Observable<{ data: string }> {
    return timer(500).pipe(
      switchMap(() => {
        if (Math.random() < 0.7) {
          return throwError(() => new Error('Error simulado en la petición'));
        }
        return of({ data: 'Petición exitosa' });
      }),
    );
  }

  /** EJEMPLO: stream que emite valores múltiples (1, 2, 3…) cada `intervalo` ms. */
  streamDatos(intervalo = 1000): Observable<number> {
    return timer(0, intervalo).pipe(map((tick) => tick + 1));
  }

  /** EJEMPLO: validación asíncrona (simula una consulta al servidor), útil para formularios. */
  validarEmailDisponible(email: string): Observable<boolean> {
    const emailsOcupados = ['test@example.com', 'admin@example.com'];

    return of(!emailsOcupados.includes(email.toLowerCase())).pipe(delay(500));
  }

  /** EJEMPLO: lectura de un usuario por id con delay. */
  obtenerUsuarioPorId(id: number): Observable<UserInterface | undefined> {
    return this.userService.getUser(id).pipe(delay(300));
  }

  /** EJEMPLO: crear un observable desde cero (con limpieza al cancelar la suscripción). */
  crearObservablePersonalizado(): Observable<string> {
    return new Observable((subscriber) => {
      let contador = 0;

      const intervalo = setInterval(() => {
        contador++;
        subscriber.next(`Mensaje ${contador}`);

        // Completar después de 5 mensajes
        if (contador >= 5) {
          subscriber.complete();
        }
      }, 1000);

      // Cleanup cuando se cancela la suscripción o el observable completa
      return () => clearInterval(intervalo);
    });
  }

  /** EJEMPLO: observable que emite valores múltiples con delays, para comparar operadores. */
  emitirValoresMultiples(): Observable<number> {
    return new Observable((subscriber) => {
      const valores = [1, 2, 3, 4, 5];
      let index = 0;

      const intervalo = setInterval(() => {
        if (index < valores.length) {
          subscriber.next(valores[index]);
          index++;
        } else {
          subscriber.complete();
        }
      }, 500);

      return () => clearInterval(intervalo);
    });
  }

  /** EJEMPLO: simulación de carga de datos con progreso (observable que emite estados). */
  cargarDatosConProgreso(): Observable<{ progreso: number; mensaje: string }> {
    return new Observable((subscriber) => {
      let progreso = 0;

      const intervalo = setInterval(() => {
        progreso += 20;

        subscriber.next({ progreso, mensaje: `Cargando... ${progreso}%` });

        if (progreso >= 100) {
          subscriber.next({ progreso: 100, mensaje: 'Carga completada' });
          subscriber.complete();
        }
      }, 500);

      return () => clearInterval(intervalo);
    });
  }
}
