import { AsyncPipe, DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  Observable,
  Subject,
  combineLatest,
  defer,
  forkJoin,
  interval,
  of,
} from 'rxjs';
import {
  catchError,
  concatMap,
  debounceTime,
  distinctUntilChanged,
  map,
  mergeMap,
  retry,
  scan,
  startWith,
  switchMap,
  take,
  takeUntil,
  tap,
} from 'rxjs/operators';
import { UserInterface } from '../../../interfaces/user';
import { LoggerService } from '../../../services/logger.service';
import { ObservablesService } from '../../../services/observables.service';
import { User } from '../../../services/user';

interface EjemploLog {
  tipo: string;
  mensaje: string;
  timestamp: Date;
}

interface Estadisticas {
  totalUsuarios: number;
  estadoServidor: string;
  ultimaActualizacion: Date;
  usuariosActivos: number;
}

@Component({
  selector: 'app-componente-reactivo',
  imports: [FormsModule, AsyncPipe, DatePipe],
  templateUrl: './componente-reactivo.html',
  styleUrl: './componente-reactivo.scss',
})
export class ComponenteReactivo implements OnInit, OnDestroy {
  private readonly userService = inject(User);
  private readonly observablesService = inject(ObservablesService);
  private readonly logger = inject(LoggerService);

  // Subject para gestionar la destrucción del componente
  private readonly destroy$ = new Subject<void>();

  // === EJEMPLO 1: Búsqueda con debounceTime y distinctUntilChanged ===
  busquedaUsuario = '';
  private readonly busquedaSubject = new Subject<string>();
  resultadosBusqueda$: Observable<UserInterface[]> = new Observable();

  // === EJEMPLO 2: Validación de email en tiempo real ===
  email = '';
  private readonly emailSubject = new Subject<string>();
  emailValido$: Observable<boolean> = new Observable();

  // === EJEMPLO 3: Contador con scan ===
  contadorClicks = 0;
  private readonly clickSubject = new Subject<void>();

  // === EJEMPLO 4: Combinación de múltiples observables ===
  estadisticas$: Observable<Estadisticas> = new Observable();
  /** Los usuarios del servicio (un signal) como observable: emite cada vez que cambia la lista. */
  private readonly usuarios$ = toObservable(this.userService.users);

  // === EJEMPLO 5: Operadores de transformación (switchMap, mergeMap, concatMap) ===
  operadorActual = 'switchMap';
  resultadosOperador: string[] = [];

  // === EJEMPLO 6: Manejo de errores ===
  intentosReintentos = 0;
  errorManejado = '';

  // Logs para visualización
  logs: EjemploLog[] = [];

  ngOnInit(): void {
    this.inicializarBusqueda();
    this.inicializarValidacionEmail();
    this.inicializarContador();
    this.inicializarEstadisticas();

    // El servicio carga la lista la primera vez; las estadísticas se actualizan solas al llegar.
    this.userService
      .getUsers()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        error: () => this.agregarLog('Sistema', 'No se pudieron cargar los usuarios'),
      });

    this.logger.info('RegistroUsuarios - Componente inicializado con ejemplos de Observables');
  }

  ngOnDestroy(): void {
    // Completar el subject cancela todas las suscripciones que usan takeUntil
    this.destroy$.next();
    this.destroy$.complete();
    this.logger.info('RegistroUsuarios - Componente destruido - Observables cancelados');
  }

  // ============================================================
  // EJEMPLO 1: Búsqueda con debounceTime y distinctUntilChanged
  // ============================================================
  private inicializarBusqueda(): void {
    this.resultadosBusqueda$ = this.busquedaSubject.pipe(
      tap((termino) => this.agregarLog('Búsqueda', `Término ingresado: "${termino}"`)),
      // Esperar 500 ms después de que el usuario deje de escribir
      debounceTime(500),
      // Solo emitir si el valor cambió
      distinctUntilChanged(),
      tap((termino) =>
        this.agregarLog('Búsqueda', `Buscando después de debounce: "${termino}"`),
      ),
      // Cambiar a una nueva búsqueda, cancelando la anterior
      switchMap((termino) => {
        if (!termino.trim()) {
          return of<UserInterface[]>([]);
        }
        return this.observablesService
          .buscarUsuarios(termino)
          .pipe(
            tap((resultados) =>
              this.agregarLog('Búsqueda', `Encontrados ${resultados.length} resultados`),
            ),
          );
      }),
      // Cancelar suscripción al destruir el componente
      takeUntil(this.destroy$),
    );
  }

  onBusquedaChange(termino: string): void {
    this.busquedaSubject.next(termino);
  }

  // ============================================================
  // EJEMPLO 2: Validación de email con operadores
  // ============================================================
  private inicializarValidacionEmail(): void {
    this.emailValido$ = this.emailSubject.pipe(
      tap((email) => this.agregarLog('Email', `Validando: ${email}`)),
      debounceTime(300),
      map((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)),
      distinctUntilChanged(),
      tap((valido) =>
        this.agregarLog('Email', `Resultado: ${valido ? '✓ Válido' : '✗ Inválido'}`),
      ),
      startWith(false),
      takeUntil(this.destroy$),
    );
  }

  onEmailChange(email: string): void {
    this.emailSubject.next(email);
  }

  // ============================================================
  // EJEMPLO 3: Contador con scan (similar a reduce)
  // ============================================================
  private inicializarContador(): void {
    this.clickSubject
      .pipe(
        tap(() => this.agregarLog('Contador', 'Click detectado')),
        // scan acumula valores como reduce, pero emite en cada paso
        scan((acumulador) => acumulador + 1, 0),
        tap((total) => this.agregarLog('Contador', `Total de clicks: ${total}`)),
        takeUntil(this.destroy$),
      )
      .subscribe((total) => {
        this.contadorClicks = total;
      });
  }

  incrementarContador(): void {
    this.clickSubject.next();
  }

  // ============================================================
  // EJEMPLO 4: Combinación de observables con combineLatest
  // ============================================================
  private inicializarEstadisticas(): void {
    this.estadisticas$ = combineLatest([
      this.usuarios$,
      this.observablesService.obtenerEstadoServidor(),
      interval(5000).pipe(startWith(0)), // Actualiza cada 5 segundos
    ]).pipe(
      map(([usuarios, estado, tick]): Estadisticas => {
        this.agregarLog('Estadísticas', `Actualización #${tick + 1}`);
        return {
          totalUsuarios: usuarios.length,
          estadoServidor: estado,
          ultimaActualizacion: new Date(),
          // Definición de "activo" solo para la demostración: id par
          usuariosActivos: usuarios.filter((u) => u.id % 2 === 0).length,
        };
      }),
      takeUntil(this.destroy$),
    );
  }

  // ============================================================
  // EJEMPLO 5: Diferencias entre switchMap, mergeMap y concatMap
  // ============================================================
  demostrarOperadorTransformacion(): void {
    this.resultadosOperador = [];
    this.agregarLog('Operadores', `Demostrando ${this.operadorActual}`);

    // Simular 3 clicks rápidos (se emiten de golpe)
    const clicks$ = of(1, 2, 3);
    const peticion = (num: number, tipo: string): Observable<string> =>
      this.observablesService
        .peticionSimulada(num)
        .pipe(tap((resultado) => this.agregarLog(tipo, resultado)));

    let operador$: Observable<string>;

    switch (this.operadorActual) {
      case 'switchMap':
        // switchMap: cancela la petición anterior (solo llega la última)
        operador$ = clicks$.pipe(
          tap((num) => this.agregarLog('switchMap', `Click ${num}`)),
          switchMap((num) => peticion(num, 'switchMap')),
        );
        break;

      case 'mergeMap':
        // mergeMap: ejecuta todas en paralelo (terminan por orden de duración)
        operador$ = clicks$.pipe(
          tap((num) => this.agregarLog('mergeMap', `Click ${num}`)),
          mergeMap((num) => peticion(num, 'mergeMap')),
        );
        break;

      case 'concatMap':
        // concatMap: espera a que termine una antes de empezar la siguiente
        operador$ = clicks$.pipe(
          tap((num) => this.agregarLog('concatMap', `Click ${num}`)),
          concatMap((num) => peticion(num, 'concatMap')),
        );
        break;

      default:
        operador$ = of('Error: operador no reconocido');
    }

    operador$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (resultado) => {
        this.resultadosOperador.push(resultado);
      },
      complete: () => {
        this.agregarLog('Operadores', 'Demostración completada');
      },
    });
  }

  // ============================================================
  // EJEMPLO 6: Manejo de errores con retry y catchError
  // ============================================================
  probarManejoErrores(): void {
    this.intentosReintentos = 0;
    this.errorManejado = '';
    this.agregarLog('Errores', 'Iniciando petición con posible error');

    // `defer` ejecuta su función en cada (re)suscripción: así se cuenta cada intento,
    // también los que fallan (un `tap` colocado antes de `retry` solo vería los éxitos).
    defer(() => {
      this.intentosReintentos++;
      this.agregarLog('Errores', `Intento #${this.intentosReintentos}`);
      return this.observablesService.peticionConError();
    })
      .pipe(
        // Reintentar 2 veces antes de fallar (3 intentos en total)
        retry(2),
        // Capturar y manejar el error
        catchError((error: Error) => {
          this.agregarLog('Errores', `Error capturado: ${error.message}`);
          this.errorManejado = error.message;
          // Devolver un observable de respaldo
          return of({ data: 'Datos de respaldo', error: true });
        }),
        takeUntil(this.destroy$),
      )
      .subscribe({
        next: (resultado) => {
          this.agregarLog('Errores', `Resultado final: ${JSON.stringify(resultado)}`);
        },
      });
  }

  // ============================================================
  // EJEMPLO 7: forkJoin - esperar a varios observables
  // ============================================================
  cargarDatosParalelos(): void {
    this.agregarLog('ForkJoin', 'Iniciando carga paralela de datos');

    forkJoin({
      usuarios: this.userService.getUsers().pipe(take(1)),
      estado: this.observablesService.obtenerEstadoServidor().pipe(take(1)),
      config: this.observablesService.obtenerConfiguracion().pipe(take(1)),
    })
      .pipe(
        tap(() => this.agregarLog('ForkJoin', 'Todas las peticiones completadas')),
        takeUntil(this.destroy$),
      )
      .subscribe({
        next: (resultado) => {
          this.agregarLog(
            'ForkJoin',
            `Datos cargados: ${resultado.usuarios.length} usuarios, ` +
              `Estado: ${resultado.estado}, ` +
              `Config: ${JSON.stringify(resultado.config)}`,
          );
        },
        error: (error: Error) => {
          this.agregarLog('ForkJoin', `Error: ${error.message}`);
        },
      });
  }

  // ============================================================
  // Utilidades
  // ============================================================
  private agregarLog(tipo: string, mensaje: string): void {
    this.logs.unshift({ tipo, mensaje, timestamp: new Date() });

    // Mantener solo los últimos 50 logs
    if (this.logs.length > 50) {
      this.logs = this.logs.slice(0, 50);
    }
  }

  limpiarLogs(): void {
    this.logs = [];
    this.agregarLog('Sistema', 'Logs limpiados');
  }
}
