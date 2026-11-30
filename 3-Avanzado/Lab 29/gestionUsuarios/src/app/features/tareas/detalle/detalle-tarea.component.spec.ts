import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { crearTodo } from '../../../testing/tarea-fixtures';
import { DetalleTarea } from './detalle-tarea.component';

const BACKEND = 'http://localhost:8000';
const usuario = { id: 2, name: 'Alan Turing', email: 'alan@x.com' };

describe('DetalleTarea', () => {
  const original = { ...environment };
  let fixture: ComponentFixture<DetalleTarea>;
  let http: HttpTestingController;
  let navegar: jasmine.Spy;
  let params = of(convertToParamMap({}));

  const el = () => fixture.nativeElement as HTMLElement;

  function crear(id: string): void {
    params = of(convertToParamMap({ id }));
    navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(DetalleTarea);
    fixture.detectChanges();
  }

  /** Atiende las dos peticiones de una carga normal: la tarea y su usuario. */
  function cargar(todo: object | null, usuarioApi: object | null = usuario, idTarea = 5): void {
    if (todo === null) {
      http.expectOne(`${BACKEND}/todos/${idTarea}`).flush({ detail: 'No existe' }, { status: 404, statusText: 'Not Found' });
    } else {
      http.expectOne(`${BACKEND}/todos/${idTarea}`).flush(todo);
      const peticion = http.expectOne(`${BACKEND}/users/2`);
      if (usuarioApi) {
        peticion.flush(usuarioApi);
      } else {
        peticion.flush({ detail: 'No existe' }, { status: 404, statusText: 'Not Found' });
      }
    }
    fixture.detectChanges();
  }

  beforeEach(() => {
    environment.apiUrl = BACKEND;
    environment.persistentApi = true;
    TestBed.configureTestingModule({
      imports: [DetalleTarea],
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

  it('muestra «Cargando» y después la tarea con la tarjeta de su usuario', () => {
    crear('5');
    expect(el().textContent).toContain('Cargando tarea');
    cargar(crearTodo({ id: 5, userId: 2, title: 'Preparar demo', description: 'Para el viernes', priority: 'high', tags: ['demo'] }));
    expect(el().querySelector('h1')!.textContent).toContain('Preparar demo');
    expect(el().textContent).toContain('Para el viernes');
    expect(el().textContent).toContain('#demo');
    expect(el().querySelector('.usuario-datos')!.textContent).toContain('Alan Turing');
  });

  it('«Ver perfil» lleva a /users/:id del usuario asignado', () => {
    crear('5');
    cargar(crearTodo({ id: 5, userId: 2 }));
    const enlace = Array.from(el().querySelectorAll<HTMLAnchorElement>('a')).find((a) => a.textContent!.includes('Ver perfil'))!;
    expect(enlace.getAttribute('href')).toBe('/users/2');
  });

  it('una tarea sin fecha de vencimiento lo indica', () => {
    crear('5');
    cargar(crearTodo({ id: 5, userId: 2, endDate: null }));
    expect(el().textContent).toContain('Sin fecha');
    expect(el().querySelector('.aviso-vencida')).toBeNull();
  });

  it('una tarea activa con la fecha pasada muestra el aviso de vencida', () => {
    crear('5');
    cargar(crearTodo({ id: 5, userId: 2, endDate: '2020-01-01' }));
    expect(el().querySelector('.aviso-vencida')!.textContent).toContain('vencida');
  });

  it('una tarea completada con fecha pasada no se considera vencida', () => {
    crear('5');
    cargar(crearTodo({ id: 5, userId: 2, endDate: '2020-01-01', status: 'completed', completed: true, completedDate: '2020-01-01' }));
    expect(el().querySelector('.aviso-vencida')).toBeNull();
    expect(el().textContent).toContain('Completada');
  });

  it('una tarea urgente muestra su aviso', () => {
    crear('5');
    cargar(crearTodo({ id: 5, userId: 2, priority: 'urgent' }));
    expect(el().querySelector('.aviso-urgente')).not.toBeNull();
  });

  it('una tarea que no existe lo dice', () => {
    crear('5');
    cargar(null);
    expect(el().textContent).toContain('La tarea solicitada no existe');
  });

  it('si el usuario asignado ya no existe, la tarea se muestra igualmente', () => {
    crear('5');
    cargar(crearTodo({ id: 5, userId: 2, title: 'Huérfana' }), null);
    expect(el().querySelector('h1')!.textContent).toContain('Huérfana');
    expect(el().textContent).toContain('El usuario 2 ya no existe');
  });

  it('un id no válido vuelve a la lista sin hacer peticiones', () => {
    crear('abc');
    expect(navegar).toHaveBeenCalledWith(['/tareas']);
  });

  it('un error del servidor no rompe la pantalla', () => {
    crear('5');
    http.expectOne(`${BACKEND}/todos/5`).flush({ detail: 'Fallo' }, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(el().textContent).toContain('La tarea solicitada no existe');
  });

  describe('eliminar', () => {
    it('con confirmación borra la tarea y vuelve a la lista', () => {
      crear('5');
      cargar(crearTodo({ id: 5, userId: 2 }));
      spyOn(window, 'confirm').and.returnValue(true);
      el().querySelector<HTMLButtonElement>('.btn-danger')!.click();
      http.expectOne({ method: 'DELETE', url: `${BACKEND}/todos/5` }).flush(null, { status: 204, statusText: 'No Content' });
      expect(navegar).toHaveBeenCalledWith(['/tareas']);
    });

    it('si se cancela la confirmación no hace nada', () => {
      crear('5');
      cargar(crearTodo({ id: 5, userId: 2 }));
      spyOn(window, 'confirm').and.returnValue(false);
      el().querySelector<HTMLButtonElement>('.btn-danger')!.click();
      http.expectNone(() => true);
      expect(navegar).not.toHaveBeenCalled();
    });
  });
});
