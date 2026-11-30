import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { EstadoTarea } from '../../../models/tarea.model';
import { RETRASO_VALIDACION_MS } from '../../../services/tarea-validation.service';
import { dateADia } from '../../../services/tarea.mapper';
import { crearTodo, dia } from '../../../testing/tarea-fixtures';
import { FormularioTarea } from './formulario-tarea.component';

const BACKEND = 'http://localhost:8000';
const usuarios = [
  { id: 1, name: 'Ada Lovelace', email: 'ada@x.com' },
  { id: 2, name: 'Alan Turing', email: 'alan@x.com' },
];
const todos = [
  crearTodo({ id: 1, userId: 1, title: 'Comprar pan' }),
  crearTodo({ id: 2, userId: 2, title: 'Escribir informe', priority: 'high', endDate: '2099-01-01', tags: ['casa'] }),
];

describe('FormularioTarea', () => {
  const original = { ...environment };
  let fixture: ComponentFixture<FormularioTarea>;
  let http: HttpTestingController;
  let navegar: jasmine.Spy;
  let params = of(convertToParamMap({}));

  const el = () => fixture.nativeElement as HTMLElement;
  const campo = <T extends HTMLElement>(id: string) => el().querySelector<T>(`#${id}`)!;
  const escribir = (id: string, valor: string) => {
    const c = campo<HTMLInputElement>(id);
    c.value = valor;
    c.dispatchEvent(new Event('input'));
    c.dispatchEvent(new Event('change'));
  };
  const tocar = (id: string) => campo(id).dispatchEvent(new Event('blur'));
  const elegirUsuario = (indice: number) => {
    const s = campo<HTMLSelectElement>('usuario');
    s.selectedIndex = indice; // 0 es el texto «Selecciona un usuario…»
    s.dispatchEvent(new Event('change'));
  };
  const enviar = () => {
    el().querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  const errores = () => Array.from(el().querySelectorAll('.error')).map((e) => e.textContent!.trim());

  function crear(idEditado?: string): void {
    params = of(convertToParamMap(idEditado ? { id: idEditado } : {}));
    fixture = TestBed.createComponent(FormularioTarea);
    navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture.detectChanges();
    http.expectOne(`${BACKEND}/users`).flush(usuarios);
    http.expectOne(`${BACKEND}/todos`).flush(todos);
    fixture.detectChanges();
  }

  beforeEach(() => {
    environment.apiUrl = BACKEND;
    environment.persistentApi = true;
    TestBed.configureTestingModule({
      imports: [FormularioTarea],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { get paramMap() { return params; } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    Object.assign(environment, original);
  });

  describe('alta', () => {
    it('empieza vacío, en modo «Nueva tarea» y sin errores a la vista', () => {
      crear();
      expect(el().querySelector('h1')!.textContent).toContain('Nueva tarea');
      expect(errores()).toEqual([]);
    });

    it('no envía nada si falta el título o el usuario, y muestra los errores', () => {
      crear();
      enviar();
      http.expectNone(`${BACKEND}/todos`);
      expect(errores()).toContain('Este campo es obligatorio.');
      expect(errores()).toContain('Elige el usuario al que se asigna la tarea.');
    });

    it('un título demasiado corto da error', () => {
      crear();
      escribir('titulo', 'ab');
      tocar('titulo');
      fixture.detectChanges();
      expect(errores()).toContain('Escribe al menos 3 caracteres.');
    });

    describe('Ejercicio 1: fecha de vencimiento en el pasado', () => {
      it('ayer: el campo queda inválido (rojo) y se explica por qué', () => {
        crear();
        escribir('fechaVencimiento', dateADia(dia(-1)));
        tocar('fechaVencimiento');
        fixture.detectChanges();
        const input = campo<HTMLInputElement>('fechaVencimiento');
        expect(input.classList).toContain('ng-invalid');
        expect(input.classList).toContain('ng-touched');
        expect(errores().join(' ')).toContain('no puede ser anterior a hoy');
      });

      it('el error es del propio control (no del formulario entero)', () => {
        crear();
        escribir('fechaVencimiento', dateADia(dia(-3)));
        fixture.detectChanges();
        // @ts-expect-error acceso al formulario protegido, solo para comprobar dónde vive el error
        const form = fixture.componentInstance.form;
        expect(form.controls.fechaVencimiento.hasError('fechaPasada')).toBeTrue();
        expect(form.errors?.['fechaPasada']).toBeUndefined();
      });

      it('hoy y mañana son válidas', () => {
        crear();
        for (const d of [0, 1]) {
          escribir('fechaVencimiento', dateADia(dia(d)));
          fixture.detectChanges();
          expect(campo<HTMLInputElement>('fechaVencimiento').classList).toContain('ng-valid');
        }
      });

      it('no envía el formulario con una fecha pasada', () => {
        crear();
        escribir('titulo', 'Tarea nueva');
        elegirUsuario(1);
        escribir('fechaVencimiento', dateADia(dia(-1)));
        fixture.detectChanges();
        enviar();
        http.expectNone(`${BACKEND}/todos`);
      });
    });

    describe('Ejercicio 5: la fecha de vencimiento es opcional', () => {
      it('se puede crear una tarea sin fecha', fakeAsync(() => {
        crear();
        escribir('titulo', 'Tarea sin fecha');
        elegirUsuario(2);
        fixture.detectChanges();
        tick(RETRASO_VALIDACION_MS);
        enviar();
        const req = http.expectOne({ method: 'POST', url: `${BACKEND}/todos` });
        expect(req.request.body.title).toBe('Tarea sin fecha');
        expect(req.request.body.userId).toBe(2);
        expect(req.request.body.endDate ?? null).toBeNull();
        req.flush(crearTodo({ id: 9, userId: 2, title: 'Tarea sin fecha' }), { status: 201, statusText: 'Created' });
        tick(3500);
        expect(navegar).toHaveBeenCalledWith(['/tareas']);
      }));

      it('con fecha futura la envía como día ISO (endDate)', fakeAsync(() => {
        crear();
        escribir('titulo', 'Tarea con fecha');
        elegirUsuario(1);
        escribir('fechaVencimiento', dateADia(dia(5)));
        fixture.detectChanges();
        tick(RETRASO_VALIDACION_MS);
        enviar();
        const req = http.expectOne({ method: 'POST', url: `${BACKEND}/todos` });
        expect(req.request.body.endDate).toBe(dateADia(dia(5)));
        req.flush(crearTodo({ id: 9 }), { status: 201, statusText: 'Created' });
        tick(3500);
      }));
    });

    it('un título repetido para el mismo usuario da error tras el retraso del validador', fakeAsync(() => {
      crear();
      elegirUsuario(1);
      escribir('titulo', 'comprar PAN');
      tocar('titulo');
      fixture.detectChanges();
      expect(errores().join(' ')).not.toContain('ya tiene una tarea');
      tick(RETRASO_VALIDACION_MS);
      fixture.detectChanges();
      expect(errores().join(' ')).toContain('ya tiene una tarea con ese título');
    }));

    it('el mismo título para otro usuario es válido', fakeAsync(() => {
      crear();
      elegirUsuario(2);
      escribir('titulo', 'Comprar pan');
      tocar('titulo');
      tick(RETRASO_VALIDACION_MS);
      fixture.detectChanges();
      expect(errores().join(' ')).not.toContain('ya tiene una tarea');
    }));

    it('al elegir «Completada» propone la fecha de hoy y al cambiar de estado la borra', () => {
      crear();
      expect(el().querySelector('#fechaCompletada')).toBeNull();
      escribir('estado', EstadoTarea.COMPLETADA);
      fixture.detectChanges();
      expect(campo<HTMLInputElement>('fechaCompletada').value).toBe(dateADia(new Date()));
      escribir('estado', EstadoTarea.PENDIENTE);
      fixture.detectChanges();
      expect(el().querySelector('#fechaCompletada')).toBeNull();
    });

    it('la vista previa refleja lo que se escribe', () => {
      crear();
      expect(el().querySelector('.titulo-previa')!.textContent).toContain('Sin título');
      escribir('titulo', 'Mi tarea');
      escribir('etiquetas', 'casa, trabajo');
      fixture.detectChanges();
      const previa = el().querySelector('.previa')!.textContent!;
      expect(previa).toContain('Mi tarea');
      expect(previa).toContain('#casa');
      expect(previa).toContain('#trabajo');
    });

    it('si el servidor rechaza el alta, se queda en el formulario', fakeAsync(() => {
      crear();
      escribir('titulo', 'Tarea nueva');
      elegirUsuario(1);
      fixture.detectChanges();
      tick(RETRASO_VALIDACION_MS);
      enviar();
      http
        .expectOne({ method: 'POST', url: `${BACKEND}/todos` })
        .flush({ detail: 'Datos no válidos' }, { status: 422, statusText: 'Unprocessable' });
      tick(3500);
      expect(navegar).not.toHaveBeenCalled();
    }));
  });

  describe('edición', () => {
    it('rellena el formulario con la tarea y conserva su fecha aunque ya haya pasado', () => {
      crear('2');
      expect(el().querySelector('h1')!.textContent).toContain('Editar tarea');
      expect(campo<HTMLInputElement>('titulo').value).toBe('Escribir informe');
      expect(campo<HTMLSelectElement>('prioridad').value).toBe('alta');
      expect(campo<HTMLInputElement>('fechaVencimiento').value).toBe('2099-01-01');
      expect(campo<HTMLInputElement>('etiquetas').value).toBe('casa');
    });

    it('guarda con PATCH y no considera duplicado su propio título', fakeAsync(() => {
      crear('2');
      escribir('descripcion', 'Con más detalle');
      tick(RETRASO_VALIDACION_MS);
      enviar();
      const req = http.expectOne({ method: 'PATCH', url: `${BACKEND}/todos/2` });
      expect(req.request.body.description).toBe('Con más detalle');
      req.flush(crearTodo({ id: 2, userId: 2, title: 'Escribir informe', description: 'Con más detalle' }));
      tick(3500);
      expect(navegar).toHaveBeenCalledWith(['/tareas']);
    }));

    it('una tarea que no existe vuelve a la lista', () => {
      crear('99');
      expect(navegar).toHaveBeenCalledWith(['/tareas']);
    });

    it('un id no válido vuelve a la lista sin pedir tareas', () => {
      params = of(convertToParamMap({ id: 'abc' }));
      fixture = TestBed.createComponent(FormularioTarea);
      navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      fixture.detectChanges();
      http.expectOne(`${BACKEND}/users`).flush(usuarios);
      expect(navegar).toHaveBeenCalledWith(['/tareas']);
    });
  });
});
