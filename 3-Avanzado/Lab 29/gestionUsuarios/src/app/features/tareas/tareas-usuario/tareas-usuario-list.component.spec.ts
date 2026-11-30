import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { crearTodo } from '../../../testing/tarea-fixtures';
import { TareasUsuarioList } from './tareas-usuario-list.component';

const BACKEND = 'http://localhost:8000';

/** 7 tareas del usuario 1: 3 pendientes, 1 en progreso, 2 completadas y 1 cancelada. */
const tareasUsuario1 = [
  crearTodo({ id: 1, userId: 1, title: 'T1', status: 'pending' }),
  crearTodo({ id: 2, userId: 1, title: 'T2', status: 'pending' }),
  crearTodo({ id: 3, userId: 1, title: 'T3', status: 'pending' }),
  crearTodo({ id: 4, userId: 1, title: 'T4', status: 'in-progress' }),
  crearTodo({ id: 5, userId: 1, title: 'T5', status: 'completed', completed: true, completedDate: '2026-01-02' }),
  crearTodo({ id: 6, userId: 1, title: 'T6', status: 'completed', completed: true, completedDate: '2026-01-02' }),
  crearTodo({ id: 7, userId: 1, title: 'T7', status: 'cancelled' }),
];

describe('TareasUsuarioList', () => {
  const original = { ...environment };
  let fixture: ComponentFixture<TareasUsuarioList>;
  let http: HttpTestingController;

  const el = () => fixture.nativeElement as HTMLElement;
  const peticionDe = (usuario: number): TestRequest =>
    http.expectOne((r) => r.url === `${BACKEND}/todos` && r.params.get('userId') === String(usuario));
  const resumen = () => Array.from(el().querySelectorAll('.resumen li')).map((li) => li.textContent!.replace(/\s+/g, ' ').trim());

  function crear(usuarioId: number): void {
    fixture = TestBed.createComponent(TareasUsuarioList);
    fixture.componentRef.setInput('usuarioId', usuarioId);
    fixture.detectChanges();
  }

  beforeEach(() => {
    environment.apiUrl = BACKEND;
    environment.persistentApi = true;
    TestBed.configureTestingModule({
      imports: [TareasUsuarioList],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    Object.assign(environment, original);
  });

  it('pide solo las tareas de ese usuario y muestra «Cargando» mientras tanto', () => {
    crear(1);
    expect(el().textContent).toContain('Cargando tareas');
    peticionDe(1).flush(tareasUsuario1);
    fixture.detectChanges();
    expect(el().textContent).not.toContain('Cargando tareas');
  });

  it('muestra las estadísticas del usuario', () => {
    crear(1);
    peticionDe(1).flush(tareasUsuario1);
    fixture.detectChanges();
    const texto = resumen();
    expect(texto).toContain('7 en total');
    expect(texto).toContain('3 pendientes');
    expect(texto).toContain('1 en progreso');
    expect(texto).toContain('2 completadas');
    expect(texto).toContain('1 canceladas');
    expect(el().textContent).toContain('% completado');
  });

  it('lista como máximo 5 tareas y enlaza al resto con ?usuario=', () => {
    crear(1);
    peticionDe(1).flush(tareasUsuario1);
    fixture.detectChanges();
    expect(el().querySelectorAll('.lista li').length).toBe(5);
    const enlace = el().querySelector<HTMLAnchorElement>('.ver-todas')!;
    expect(enlace.textContent).toContain('Ver las 7 tareas');
    expect(enlace.getAttribute('href')).toBe('/tareas?usuario=1');
  });

  it('con 5 tareas o menos no ofrece «Ver las N tareas»', () => {
    crear(1);
    peticionDe(1).flush(tareasUsuario1.slice(0, 5));
    fixture.detectChanges();
    expect(el().querySelector('.ver-todas')).toBeNull();
  });

  it('sin tareas lo indica', () => {
    crear(1);
    peticionDe(1).flush([]);
    fixture.detectChanges();
    expect(el().textContent).toContain('Este usuario no tiene tareas asignadas');
    expect(el().querySelector('.resumen')).toBeNull();
  });

  it('al cambiar el usuario (input) vuelve a cargar las tareas del nuevo', () => {
    crear(1);
    peticionDe(1).flush(tareasUsuario1);
    fixture.detectChanges();

    fixture.componentRef.setInput('usuarioId', 2);
    fixture.detectChanges();
    peticionDe(2).flush([crearTodo({ id: 20, userId: 2, title: 'Solo del 2' })]);
    fixture.detectChanges();
    expect(resumen()).toContain('1 en total');
    expect(el().textContent).toContain('Solo del 2');
    expect(el().textContent).not.toContain('T1');
  });

  it('un error muestra el mensaje y «Reintentar» vuelve a pedirlas', () => {
    crear(1);
    peticionDe(1).flush({ detail: 'Fallo del servidor' }, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(el().querySelector('[role=alert]')!.textContent).toContain('Fallo del servidor');

    el().querySelector<HTMLButtonElement>('[role=alert] button')!.click();
    peticionDe(1).flush(tareasUsuario1);
    fixture.detectChanges();
    expect(resumen()).toContain('7 en total');
  });
});
