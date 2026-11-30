import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import {
  ComponentFixture,
  TestBed,
  discardPeriodicTasks,
  fakeAsync,
  flushMicrotasks,
  tick,
} from '@angular/core/testing';
import { ApiUser } from '../../../interfaces/user';
import { LoggerService } from '../../../services/logger.service';
import { ComponenteReactivo } from './componente-reactivo';

const API = 'https://jsonplaceholder.typicode.com/users';

// 7 usuarios; con id par (2, 4, 6) hay 3 "activos".
const apiUsers: ApiUser[] = Array.from({ length: 7 }, (_, i) => ({
  id: i + 1,
  name: `Nombre${i + 1} Apellido${i + 1}`,
  email: `user${i + 1}@example.com`,
}));

describe('ComponenteReactivo', () => {
  let fixture: ComponentFixture<ComponenteReactivo>;
  let component: ComponenteReactivo;
  let http: HttpTestingController;
  let logger: LoggerService;

  const el = () => fixture.nativeElement as HTMLElement;
  const text = () => el().textContent ?? '';
  const tipos = (tipo: string) => component.logs.filter((l) => l.tipo === tipo);
  const escribir = (selector: string, valor: string) => {
    const input = el().querySelector(selector) as HTMLInputElement;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const pulsar = (textoBoton: string) => {
    const boton = Array.from(el().querySelectorAll('button')).find((b) =>
      b.textContent?.includes(textoBoton),
    ) as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();
  };

  /** Crea el componente y responde a la carga inicial de usuarios. */
  const crear = () => {
    fixture = TestBed.createComponent(ComponenteReactivo);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne(API).flush(apiUsers);
    flushMicrotasks();
    fixture.detectChanges();
  };

  /** Destruye el componente (cancela el `interval` de las estadísticas) y limpia los temporizadores. */
  const cerrar = () => {
    fixture.destroy();
    discardPeriodicTasks();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ComponenteReactivo],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    logger = TestBed.inject(LoggerService);
    spyOn(logger, 'info');
  });

  afterEach(() => http.verify());

  it('se crea, carga los usuarios y registra su inicialización', fakeAsync(() => {
    crear();
    expect(component).toBeTruthy();
    expect(logger.info).toHaveBeenCalledWith(
      'RegistroUsuarios - Componente inicializado con ejemplos de Observables',
    );
    cerrar();
  }));

  describe('Ejemplo 1: búsqueda con debounce', () => {
    it('espera 500 ms, evita búsquedas intermedias y muestra los resultados', fakeAsync(() => {
      crear();
      escribir('input[aria-label="Buscar usuario"]', 'nom');
      tick(200);
      escribir('input[aria-label="Buscar usuario"]', 'nombre3');
      tick(499);
      expect(tipos('Búsqueda').filter((l) => l.mensaje.startsWith('Buscando')).length).toBe(0);

      tick(1); // fin del debounce
      expect(tipos('Búsqueda').filter((l) => l.mensaje.startsWith('Buscando')).length).toBe(1);

      tick(300); // latencia simulada del servicio
      fixture.detectChanges();
      expect(el().querySelectorAll('.usuario-item').length).toBe(1);
      expect(text()).toContain('Nombre3 Apellido3');
      expect(tipos('Búsqueda').some((l) => l.mensaje === 'Encontrados 1 resultados')).toBeTrue();
      cerrar();
    }));

    it('muestra "No se encontraron resultados" si nada coincide', fakeAsync(() => {
      crear();
      escribir('input[aria-label="Buscar usuario"]', 'zzz');
      tick(800);
      fixture.detectChanges();
      expect(text()).toContain('No se encontraron resultados');
      cerrar();
    }));

    it('un término en blanco no consulta y no muestra nada', fakeAsync(() => {
      crear();
      escribir('input[aria-label="Buscar usuario"]', '   ');
      tick(800);
      fixture.detectChanges();
      expect(el().querySelectorAll('.usuario-item').length).toBe(0);
      expect(text()).not.toContain('No se encontraron resultados');
      cerrar();
    }));

    it('no repite la búsqueda si el término no cambia (distinctUntilChanged)', fakeAsync(() => {
      crear();
      escribir('input[aria-label="Buscar usuario"]', 'nombre1');
      tick(500);
      escribir('input[aria-label="Buscar usuario"]', 'nombre1');
      tick(500);
      expect(tipos('Búsqueda').filter((l) => l.mensaje.startsWith('Buscando')).length).toBe(1);
      cerrar();
    }));
  });

  describe('Ejemplo 2: validación de email', () => {
    it('valida el formato tras 300 ms', fakeAsync(() => {
      crear();
      escribir('input[type="email"]', 'abc');
      tick(300);
      fixture.detectChanges();
      expect(el().querySelector('.input-invalido')).not.toBeNull();
      expect(text()).toContain('Email inválido');

      escribir('input[type="email"]', 'ana@example.com');
      tick(300);
      fixture.detectChanges();
      expect(el().querySelector('.input-valido')).not.toBeNull();
      expect(text()).toContain('Email válido');
      cerrar();
    }));

    it('usa una única suscripción: cada pulsación se valida una sola vez', fakeAsync(() => {
      crear();
      escribir('input[type="email"]', 'a@b.co');
      tick(300);
      fixture.detectChanges();
      expect(tipos('Email').filter((l) => l.mensaje.startsWith('Validando')).length).toBe(1);
      expect(tipos('Email').filter((l) => l.mensaje.startsWith('Resultado')).length).toBe(1);
      cerrar();
    }));
  });

  describe('Ejemplo 3: contador con scan', () => {
    it('acumula un click por pulsación', fakeAsync(() => {
      crear();
      pulsar('Incrementar');
      pulsar('Incrementar');
      pulsar('Incrementar');
      expect(component.contadorClicks).toBe(3);
      expect(el().querySelector('.numero-grande')?.textContent).toContain('3');
      cerrar();
    }));
  });

  describe('Ejemplo 4: estadísticas con combineLatest', () => {
    it('combina usuarios, estado del servidor y un temporizador de 5 s', fakeAsync(() => {
      crear();
      tick(100); // estado del servidor
      fixture.detectChanges();
      const valores = Array.from(el().querySelectorAll('.stat-value')).map((v) =>
        v.textContent?.trim(),
      );
      expect(valores.slice(0, 3)).toEqual(['7', 'Online', '3']);
      expect(tipos('Estadísticas').length).toBe(1);

      tick(5000);
      fixture.detectChanges();
      expect(tipos('Estadísticas').length).toBe(2);
      cerrar();
    }));
  });

  describe('Ejemplo 5: switchMap vs mergeMap vs concatMap', () => {
    const ejecutar = (operador: string, ms: number) => {
      component.operadorActual = operador;
      component.demostrarOperadorTransformacion();
      tick(ms);
    };

    it('switchMap cancela las anteriores: solo llega la última', fakeAsync(() => {
      crear();
      ejecutar('switchMap', 1000);
      expect(component.resultadosOperador).toEqual(['Petición 3 completada']);
      cerrar();
    }));

    it('mergeMap las lanza en paralelo: llegan por orden de duración', fakeAsync(() => {
      crear();
      ejecutar('mergeMap', 1000);
      expect(component.resultadosOperador).toEqual([
        'Petición 2 completada',
        'Petición 3 completada',
        'Petición 1 completada',
      ]);
      cerrar();
    }));

    it('concatMap las encadena: llegan en orden y tardan la suma (1800 ms)', fakeAsync(() => {
      crear();
      ejecutar('concatMap', 1799);
      expect(component.resultadosOperador.length).toBe(2);
      tick(1);
      expect(component.resultadosOperador).toEqual([
        'Petición 1 completada',
        'Petición 2 completada',
        'Petición 3 completada',
      ]);
      expect(tipos('Operadores').at(0)?.mensaje).toBe('Demostración completada');
      cerrar();
    }));

    it('un operador desconocido informa del error', fakeAsync(() => {
      crear();
      ejecutar('otro', 0);
      expect(component.resultadosOperador).toEqual(['Error: operador no reconocido']);
      cerrar();
    }));

    it('la interfaz permite elegir el operador y ejecutar la demo', fakeAsync(() => {
      crear();
      const select = el().querySelector('select') as HTMLSelectElement;
      select.value = 'concatMap';
      select.dispatchEvent(new Event('change'));
      pulsar('Ejecutar Demo');
      tick(1800);
      fixture.detectChanges();
      expect(el().querySelectorAll('.resultados-operador li').length).toBe(3);
      cerrar();
    }));
  });

  describe('Ejemplo 6: retry y catchError', () => {
    it('reintenta dos veces (3 intentos en total) y se queda con el valor de respaldo', fakeAsync(() => {
      spyOn(Math, 'random').and.returnValue(0.1); // siempre falla
      crear();
      component.probarManejoErrores();
      tick(1500);
      fixture.detectChanges();

      expect(component.intentosReintentos).toBe(3);
      expect(component.errorManejado).toBe('Error simulado en la petición');
      expect(tipos('Errores').some((l) => l.mensaje.includes('Datos de respaldo'))).toBeTrue();
      const info = el().querySelector('.info-reintentos')?.textContent ?? '';
      expect(info).toContain('Intentos realizados:');
      expect(info).toMatch(/3/);
      expect(info).toContain('Error simulado en la petición');
      cerrar();
    }));

    it('si la primera petición tiene éxito, solo hay un intento y ningún error', fakeAsync(() => {
      spyOn(Math, 'random').and.returnValue(0.9);
      crear();
      component.probarManejoErrores();
      tick(500);
      fixture.detectChanges();

      expect(component.intentosReintentos).toBe(1);
      expect(component.errorManejado).toBe('');
      expect(tipos('Errores').some((l) => l.mensaje.includes('Petición exitosa'))).toBeTrue();
      cerrar();
    }));

    it('cada nueva prueba reinicia el contador de intentos', fakeAsync(() => {
      spyOn(Math, 'random').and.returnValue(0.1);
      crear();
      component.probarManejoErrores();
      tick(1500);
      component.probarManejoErrores();
      tick(1500);
      expect(component.intentosReintentos).toBe(3);
      cerrar();
    }));
  });

  describe('Ejemplo 7: forkJoin', () => {
    it('espera a las tres fuentes y resume los datos cargados', fakeAsync(() => {
      crear();
      component.cargarDatosParalelos();
      tick(150); // la más lenta es la configuración
      const resumen = tipos('ForkJoin').at(0)?.mensaje ?? '';
      expect(resumen).toContain('7 usuarios');
      expect(resumen).toContain('Estado: Online');
      expect(resumen).toContain('"idioma":"es"');
      expect(tipos('ForkJoin').some((l) => l.mensaje === 'Todas las peticiones completadas')).toBeTrue();
      cerrar();
    }));
  });

  describe('Registro de eventos', () => {
    it('conserva como máximo los 50 últimos logs', fakeAsync(() => {
      crear();
      for (let i = 0; i < 40; i++) {
        component.incrementarContador(); // 2 logs por click
      }
      expect(component.logs.length).toBe(50);
      cerrar();
    }));

    it('"Limpiar" vacía el panel y deja solo el aviso del sistema', fakeAsync(() => {
      crear();
      component.incrementarContador();
      pulsar('Limpiar');
      expect(component.logs.length).toBe(1);
      expect(component.logs[0].tipo).toBe('Sistema');
      expect(text()).toContain('Logs limpiados');
      cerrar();
    }));

    it('el panel indica cuándo no hay logs', fakeAsync(() => {
      crear();
      component.logs = [];
      fixture.detectChanges();
      expect(text()).toContain('No hay logs aún');
      cerrar();
    }));
  });

  describe('Destrucción', () => {
    it('cancela las suscripciones al destruirse (takeUntil + destroy$)', fakeAsync(() => {
      crear();
      component.incrementarContador();
      expect(component.contadorClicks).toBe(1);

      fixture.destroy();
      component.incrementarContador();
      expect(component.contadorClicks).toBe(1);
      expect(logger.info).toHaveBeenCalledWith(
        'RegistroUsuarios - Componente destruido - Observables cancelados',
      );
      discardPeriodicTasks();
    }));
  });

  it('avisa en el panel si no se pueden cargar los usuarios', fakeAsync(() => {
    fixture = TestBed.createComponent(ComponenteReactivo);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne(API).flush('error', { status: 500, statusText: 'Server Error' });
    flushMicrotasks();
    fixture.detectChanges();

    expect(tipos('Sistema').some((l) => l.mensaje === 'No se pudieron cargar los usuarios')).toBeTrue();
    cerrar();
  }));
});
