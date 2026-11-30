import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AppError, EstadoTarea, NuevaTarea, PrioridadTarea } from '../models/tarea.model';
import { crearTodo, dia } from '../testing/tarea-fixtures';
import { dateADia } from './tarea.mapper';
import { TareaService } from './tarea.service';

const nueva: NuevaTarea = {
  titulo: 'Preparar informe',
  estado: EstadoTarea.PENDIENTE,
  prioridad: PrioridadTarea.ALTA,
  usuarioAsignadoId: 2,
  fechaVencimiento: dia(3),
  etiquetas: ['trabajo'],
};

/** Captura el error de un observable. */
function errorDe(obs: Observable<unknown>): AppError | undefined {
  let capturado: AppError | undefined;
  obs.subscribe({ error: (e) => (capturado = e as AppError) });
  return capturado;
}

describe('TareaService con el backend propio (persistentApi)', () => {
  const URL = 'http://localhost:8000/todos';
  const original = { ...environment };
  let service: TareaService;
  let http: HttpTestingController;

  /** Atiende la carga completa para dejar el signal `tareas` con datos. */
  function cargar(todos = [crearTodo({ id: 1, userId: 1 }), crearTodo({ id: 2, userId: 2, title: 'Otra' })]): void {
    service.obtenerTareas().subscribe();
    http.expectOne(URL).flush(todos);
  }

  beforeEach(() => {
    environment.apiUrl = 'http://localhost:8000';
    environment.persistentApi = true;
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(TareaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    Object.assign(environment, original);
  });

  it('obtenerTareas pide todas las tareas y rellena el signal', () => {
    cargar();
    expect(service.tareas().map((t) => t.id)).toEqual([1, 2]);
  });

  it('con el backend propio vuelve a pedir los datos cada vez (ve los borrados en cascada)', () => {
    cargar();
    cargar([crearTodo({ id: 2, userId: 2 })]);
    expect(service.tareas().map((t) => t.id)).toEqual([2]);
  });

  it('tareasProcesadas está ordenada: con fecha primero, sin fecha al final', () => {
    cargar([
      crearTodo({ id: 1, endDate: null }),
      crearTodo({ id: 2, endDate: dateADia(dia(5)) }),
      crearTodo({ id: 3, endDate: dateADia(dia(1)) }),
    ]);
    expect(service.tareasProcesadas().map((t) => t.id)).toEqual([3, 2, 1]);
  });

  it('obtenerTarea pide /todos/:id y devuelve undefined si es un 404', () => {
    let encontrada: unknown = 'pendiente';
    service.obtenerTarea(99).subscribe((t) => (encontrada = t));
    http.expectOne(`${URL}/99`).flush({ detail: 'Tarea 99 no encontrada' }, { status: 404, statusText: 'Not Found' });
    expect(encontrada).toBeUndefined();
  });

  it('obtenerTareasPorUsuario pide ?userId= y reemplaza solo las tareas de ese usuario en el signal', () => {
    cargar();
    service.obtenerTareasPorUsuario(1).subscribe();
    http
      .expectOne((r) => r.url === URL && r.params.get('userId') === '1')
      .flush([crearTodo({ id: 1, userId: 1 }), crearTodo({ id: 5, userId: 1, title: 'Nueva' })]);
    expect(service.tareas().map((t) => t.id).sort()).toEqual([1, 2, 5]);
  });

  it('agregarTarea hace POST con el cuerpo del backend y añade la tarea devuelta', () => {
    let creada;
    service.agregarTarea(nueva).subscribe((t) => (creada = t));
    const req = http.expectOne({ method: 'POST', url: URL });
    expect(req.request.body).toEqual({
      title: 'Preparar informe',
      status: 'pending',
      priority: 'high',
      userId: 2,
      endDate: dateADia(dia(3)),
      tags: ['trabajo'],
    });
    req.flush(crearTodo({ id: 77, userId: 2, title: 'Preparar informe', priority: 'high' }));
    expect(creada).toBeDefined();
    expect(service.tareas().map((t) => t.id)).toEqual([77]);
  });

  it('actualizarTarea hace PATCH solo con los cambios y sustituye la tarea', () => {
    cargar();
    service.actualizarTarea(1, { estado: EstadoTarea.EN_PROGRESO }).subscribe();
    const req = http.expectOne({ method: 'PATCH', url: `${URL}/1` });
    expect(req.request.body).toEqual({ status: 'in-progress' });
    req.flush(crearTodo({ id: 1, status: 'in-progress' }));
    expect(service.tareas().find((t) => t.id === 1)!.estado).toBe(EstadoTarea.EN_PROGRESO);
  });

  it('eliminarTarea hace DELETE y la quita del signal', () => {
    cargar();
    service.eliminarTarea(1).subscribe();
    http.expectOne({ method: 'DELETE', url: `${URL}/1` }).flush(null, { status: 204, statusText: 'No Content' });
    expect(service.tareas().map((t) => t.id)).toEqual([2]);
  });

  describe('errores (AppError)', () => {
    it('un 404 llega con status y el mensaje del servidor, no como HttpErrorResponse', () => {
      cargar();
      let error: AppError | undefined;
      service.actualizarTarea(9, { titulo: 'x' }).subscribe({ error: (e) => (error = e) });
      http.expectOne(`${URL}/9`).flush({ detail: 'Tarea 9 no encontrada' }, { status: 404, statusText: 'Not Found' });
      expect(error).toEqual({ status: 404, message: 'Tarea 9 no encontrada' });
    });

    it('un 422 junta los mensajes de validación', () => {
      let error: AppError | undefined;
      service.agregarTarea(nueva).subscribe({ error: (e) => (error = e) });
      http.expectOne({ method: 'POST', url: URL }).flush(
        { detail: [{ msg: 'Campo uno' }, { msg: 'Campo dos' }] },
        { status: 422, statusText: 'Unprocessable' },
      );
      expect(error).toEqual({ status: 422, message: 'Campo uno; Campo dos' });
    });

    it('sin conexión (status 0) da un mensaje comprensible', () => {
      let error: AppError | undefined;
      service.obtenerTareas().subscribe({ error: (e) => (error = e) });
      http.expectOne(URL).error(new ProgressEvent('error'));
      expect(error).toEqual({ status: 0, message: 'No se pudo conectar con el servidor' });
    });

    it('un fallo al cargar no deja datos a medias', () => {
      service.obtenerTareas().subscribe({ error: () => undefined });
      http.expectOne(URL).flush({}, { status: 500, statusText: 'Error' });
      expect(service.tareas()).toEqual([]);
    });
  });
});

describe('TareaService con JSONPlaceholder (sin persistencia)', () => {
  const URL = 'https://jsonplaceholder.typicode.com/todos';
  let service: TareaService;
  let http: HttpTestingController;

  const cargar = () => {
    service.obtenerTareas().subscribe();
    http.expectOne(URL).flush([
      { id: 1, userId: 1, title: 'Hecha', completed: true },
      { id: 2, userId: 1, title: 'Pendiente', completed: false },
      { id: 3, userId: 2, title: 'De otro', completed: false },
    ]);
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(TareaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('deduce el estado de `completed` y solo llama a la API una vez', () => {
    cargar();
    expect(service.tareas().map((t) => t.estado)).toEqual([
      EstadoTarea.COMPLETADA,
      EstadoTarea.PENDIENTE,
      EstadoTarea.PENDIENTE,
    ]);
    service.obtenerTareas().subscribe();
    expect(http.match(URL).length).toBe(0);
  });

  it('las escrituras son locales: no hacen ninguna llamada HTTP', () => {
    cargar();
    let creada;
    service.agregarTarea(nueva).subscribe((t) => (creada = t));
    expect(creada).toBeDefined();
    expect(service.tareas().length).toBe(4);
    expect(service.tareas().at(-1)!.id).toBe(4); // id = máximo + 1
    http.expectNone(() => true);
  });

  it('actualizar cambia la memoria; completar le pone la fecha de hoy', () => {
    cargar();
    service.actualizarTarea(2, { estado: EstadoTarea.COMPLETADA }).subscribe();
    const t = service.tareas().find((x) => x.id === 2)!;
    expect(t.estado).toBe(EstadoTarea.COMPLETADA);
    expect(dateADia(t.fechaCompletada!)).toBe(dateADia(new Date()));
  });

  it('reabrir una tarea completada borra su fecha de finalización', () => {
    cargar();
    service.actualizarTarea(1, { estado: EstadoTarea.PENDIENTE }).subscribe();
    expect(service.tareas().find((x) => x.id === 1)!.fechaCompletada).toBeUndefined();
  });

  it('eliminar la quita de la memoria; actualizar o eliminar una inexistente da AppError 404', () => {
    cargar();
    service.eliminarTarea(1).subscribe();
    expect(service.tareas().map((t) => t.id)).toEqual([2, 3]);
    expect(errorDe(service.eliminarTarea(99))).toEqual({ status: 404, message: 'Tarea 99 no encontrada' });
    expect(errorDe(service.actualizarTarea(99, { titulo: 'x' }))?.status).toBe(404);
  });

  it('obtenerTareasPorUsuario filtra la memoria', () => {
    cargar();
    let suyas: number[] = [];
    service.obtenerTareasPorUsuario(1).subscribe((l) => (suyas = l.map((t) => t.id)));
    expect(suyas).toEqual([1, 2]);
  });

  it('obtenerTarea devuelve undefined si no existe', () => {
    cargar();
    let t: unknown = 'pendiente';
    service.obtenerTarea(99).subscribe((x) => (t = x));
    expect(t).toBeUndefined();
  });
});
