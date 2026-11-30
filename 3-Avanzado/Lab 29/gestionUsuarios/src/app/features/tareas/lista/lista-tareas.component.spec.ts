import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { crearTodo } from '../../../testing/tarea-fixtures';
import { DEBOUNCE_FILTROS_MS, ListaTareas } from './lista-tareas.component';

const BACKEND = 'http://localhost:8000';

const usuarios = [
  { id: 1, name: 'Ada Lovelace', email: 'ada@x.com' },
  { id: 2, name: 'Alan Turing', email: 'alan@x.com' },
];

/** 8 tareas del usuario 1 y 2: ninguna cancelada ni urgente (el escenario de los Ejercicios 2 y 3). */
const todos = [
  crearTodo({ id: 1, userId: 1, title: 'Comprar pan', status: 'pending', priority: 'low' }),
  crearTodo({ id: 2, userId: 1, title: 'Escribir informe', status: 'in-progress', priority: 'high' }),
  crearTodo({ id: 3, userId: 1, title: 'Llamar al banco', status: 'completed', completed: true, completedDate: '2026-01-02', priority: 'high' }),
  crearTodo({ id: 4, userId: 2, title: 'Revisar código', status: 'pending', priority: 'medium' }),
  crearTodo({ id: 5, userId: 2, title: 'Preparar demo', status: 'in-progress', priority: 'medium' }),
  crearTodo({ id: 6, userId: 2, title: 'Subir informe', status: 'pending', priority: 'low' }),
  crearTodo({ id: 7, userId: 2, title: 'Pagar factura', status: 'pending', priority: 'high' }),
  crearTodo({ id: 8, userId: 2, title: 'Leer correo', status: 'pending', priority: 'low' }),
];

describe('ListaTareas', () => {
  const original = { ...environment };
  let fixture: ComponentFixture<ListaTareas>;
  let http: HttpTestingController;
  let consulta = convertToParamMap({});

  const el = () => fixture.nativeElement as HTMLElement;
  const titulos = () => Array.from(el().querySelectorAll('app-tarea-card h3')).map((h) => h.textContent!.trim());
  const select = (etiqueta: string) => el().querySelector<HTMLSelectElement>(`select[aria-label="${etiqueta}"]`)!;
  const elegir = (etiqueta: string, indice: number) => {
    const s = select(etiqueta);
    s.selectedIndex = indice;
    s.dispatchEvent(new Event('change'));
  };
  const escribir = (texto: string) => {
    const input = el().querySelector<HTMLInputElement>('input[type=search]')!;
    input.value = texto;
    input.dispatchEvent(new Event('input'));
  };
  /** Cambia un filtro y deja pasar el debounce. */
  const aplicar = () => {
    tick(DEBOUNCE_FILTROS_MS);
    fixture.detectChanges();
  };

  function crear(configurar?: () => void): void {
    configurar?.();
    fixture = TestBed.createComponent(ListaTareas);
    fixture.detectChanges();
    http.expectOne(`${BACKEND}/users`).flush(usuarios);
    http.expectOne(`${BACKEND}/todos`).flush(todos);
    fixture.detectChanges();
  }

  beforeEach(() => {
    environment.apiUrl = BACKEND;
    environment.persistentApi = true;
    consulta = convertToParamMap({});
    TestBed.configureTestingModule({
      imports: [ListaTareas],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { get queryParamMap() { return consulta; } } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    Object.assign(environment, original);
  });

  it('muestra «Cargando» y después la primera página (6 tarjetas) con paginación', () => {
    fixture = TestBed.createComponent(ListaTareas);
    fixture.detectChanges();
    expect(el().textContent).toContain('Cargando tareas');
    http.expectOne(`${BACKEND}/users`).flush(usuarios);
    http.expectOne(`${BACKEND}/todos`).flush(todos);
    fixture.detectChanges();
    expect(el().querySelectorAll('app-tarea-card').length).toBe(6);
    expect(el().textContent).toContain('8 tareas');
    expect(el().querySelector('app-paginacion')).not.toBeNull();
  });

  it('muestra el error y permite reintentar', () => {
    fixture = TestBed.createComponent(ListaTareas);
    fixture.detectChanges();
    http.expectOne(`${BACKEND}/users`).flush(usuarios);
    http.expectOne(`${BACKEND}/todos`).flush({ detail: 'Fallo' }, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(el().querySelector('[role=alert]')!.textContent).toContain('Fallo');
    el().querySelector<HTMLButtonElement>('[role=alert] button')!.click();
    http.expectOne(`${BACKEND}/todos`).flush(todos);
    fixture.detectChanges();
    expect(el().querySelectorAll('app-tarea-card').length).toBe(6);
  });

  it('la tarjeta muestra el nombre del usuario asignado', () => {
    crear();
    expect(el().querySelector('app-tarea-card')!.textContent).toMatch(/Ada Lovelace|Alan Turing/);
  });

  it('la búsqueda espera 300 ms (debounce) antes de filtrar', fakeAsync(() => {
    crear();
    escribir('informe');
    fixture.detectChanges();
    tick(DEBOUNCE_FILTROS_MS - 1);
    fixture.detectChanges();
    expect(el().querySelectorAll('app-tarea-card').length).toBe(6); // aún no
    tick(1);
    fixture.detectChanges();
    expect(titulos().sort()).toEqual(['Escribir informe', 'Subir informe']);
  }));

  describe('Ejercicio 2: Canceladas → Todos los estados', () => {
    it('al volver a «Todos los estados» se vuelven a mostrar las tareas', fakeAsync(() => {
      crear();
      const opciones = Array.from(select('Filtrar por estado').options).map((o) => o.textContent!.trim());
      elegir('Filtrar por estado', opciones.indexOf('Cancelada'));
      aplicar();
      expect(el().querySelectorAll('app-tarea-card').length).toBe(0);
      expect(el().textContent).toContain('Ninguna tarea coincide con los filtros');

      elegir('Filtrar por estado', 0); // Todos los estados
      aplicar();
      expect(el().querySelectorAll('app-tarea-card').length).toBe(6);
      expect(el().textContent).toContain('8 tareas');
    }));

    it('de «Pendiente» a «Todos» también funciona', fakeAsync(() => {
      crear();
      elegir('Filtrar por estado', 1);
      aplicar();
      expect(el().textContent).toContain('5 tareas');
      elegir('Filtrar por estado', 0);
      aplicar();
      expect(el().textContent).toContain('8 tareas');
    }));
  });

  describe('Ejercicio 3: prioridad y usuario asignado', () => {
    it('prioridad sin resultados (Urgente) → otra con datos → Todas', fakeAsync(() => {
      crear();
      const opciones = Array.from(select('Filtrar por prioridad').options).map((o) => o.textContent!.trim());
      elegir('Filtrar por prioridad', opciones.indexOf('Urgente'));
      aplicar();
      expect(el().querySelectorAll('app-tarea-card').length).toBe(0);

      elegir('Filtrar por prioridad', opciones.indexOf('Alta'));
      aplicar();
      expect(titulos().sort()).toEqual(['Escribir informe', 'Llamar al banco', 'Pagar factura']);

      elegir('Filtrar por prioridad', 0);
      aplicar();
      expect(el().textContent).toContain('8 tareas');
    }));

    it('usuario sin tareas → otro usuario → Todos', fakeAsync(() => {
      crear();
      // Usuario 1 (índice 1): 3 tareas. Se filtra a la vez por una prioridad que no tiene (Media) para quedarse sin resultados.
      elegir('Filtrar por usuario asignado', 1);
      elegir('Filtrar por prioridad', 2); // Media
      aplicar();
      expect(el().querySelectorAll('app-tarea-card').length).toBe(0);

      elegir('Filtrar por prioridad', 0);
      elegir('Filtrar por usuario asignado', 2); // usuario 2
      aplicar();
      expect(el().textContent).toContain('5 tareas');

      elegir('Filtrar por usuario asignado', 0);
      aplicar();
      expect(el().textContent).toContain('8 tareas');
    }));
  });

  it('cambiar un filtro vuelve a la primera página', fakeAsync(() => {
    crear();
    el().querySelectorAll<HTMLButtonElement>('app-paginacion .page-btn')[1].click();
    fixture.detectChanges();
    expect(el().querySelectorAll('app-tarea-card').length).toBe(2); // 8 tareas: página 2 = 2
    escribir('o');
    fixture.detectChanges();
    aplicar();
    expect(el().querySelector('app-paginacion .page-btn.active')?.textContent?.trim() ?? '1').toBe('1');
  }));

  it('«Limpiar filtros» quita todos los filtros', fakeAsync(() => {
    crear();
    elegir('Filtrar por estado', 1);
    aplicar();
    el().querySelector<HTMLButtonElement>('form .btn-outline')!.click();
    aplicar();
    expect(el().textContent).toContain('8 tareas');
  }));

  it('/tareas?usuario=2 abre la lista ya filtrada por ese usuario', () => {
    consulta = convertToParamMap({ usuario: '2' });
    crear();
    expect(el().textContent).toContain('5 tareas');
    expect(select('Filtrar por usuario asignado').selectedOptions[0].textContent).toContain('Alan Turing');
  });

  describe('acciones', () => {
    it('Ver y Editar navegan a su pantalla', () => {
      crear();
      const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      const botones = el().querySelectorAll<HTMLButtonElement>('app-tarea-card .acciones button');
      botones[0].click();
      botones[1].click();
      const id = Number(el().querySelector('app-tarea-card a')!.getAttribute('href')!.split('/').pop());
      expect(navegar.calls.allArgs()).toEqual([[['/tareas', 'detalle', id]], [['/tareas', 'formulario', id]]]);
    });

    it('Eliminar pide confirmación y, si se acepta, borra la tarea', fakeAsync(() => {
      crear();
      spyOn(window, 'confirm').and.returnValue(true);
      el().querySelector<HTMLButtonElement>('app-tarea-card .btn-danger')!.click();
      const id = Number(el().querySelector('app-tarea-card a')!.getAttribute('href')!.split('/').pop());
      http.expectOne({ method: 'DELETE', url: `${BACKEND}/todos/${id}` }).flush(null, { status: 204, statusText: 'No Content' });
      fixture.detectChanges();
      expect(el().textContent).toContain('7 tareas');
      tick(3500); // el aviso se descarta solo
    }));

    it('si se cancela la confirmación no se hace ninguna petición', () => {
      crear();
      spyOn(window, 'confirm').and.returnValue(false);
      el().querySelector<HTMLButtonElement>('app-tarea-card .btn-danger')!.click();
      http.expectNone(() => true);
    });
  });
});
