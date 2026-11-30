import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ApiUser, UserInterface } from '../interfaces/user';
import { ObservablesService } from './observables.service';

const API = 'https://jsonplaceholder.typicode.com/users';

const apiUsers: ApiUser[] = [
  { id: 1, name: 'Ana García', email: 'ana@example.com' },
  { id: 2, name: 'Carlos López', email: 'carlos@example.com' },
  { id: 3, name: 'María Rodríguez', email: 'maria@example.com' },
];

describe('ObservablesService', () => {
  let service: ObservablesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ObservablesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('buscarUsuarios filtra por nombre o email (sin tildes) tras 300 ms de latencia simulada', fakeAsync(() => {
    let resultado: UserInterface[] | undefined;
    service.buscarUsuarios('maria').subscribe((r) => (resultado = r));
    http.expectOne(API).flush(apiUsers);

    tick(299);
    expect(resultado).toBeUndefined();
    tick(1);
    expect(resultado?.map((u) => u.id)).toEqual([3]);
  }));

  it('buscarUsuarios encuentra por email', fakeAsync(() => {
    let resultado: UserInterface[] | undefined;
    service.buscarUsuarios('carlos@').subscribe((r) => (resultado = r));
    http.expectOne(API).flush(apiUsers);
    tick(300);
    expect(resultado?.map((u) => u.id)).toEqual([2]);
  }));

  it('obtenerUsuarioPorId devuelve el usuario tras 300 ms', fakeAsync(() => {
    let usuario: UserInterface | undefined;
    service.obtenerUsuarioPorId(2).subscribe((u) => (usuario = u));
    http.expectOne(`${API}/2`).flush(apiUsers[1]);
    tick(300);
    expect(usuario?.firstName).toBe('Carlos');
  }));

  it('obtenerEstadoServidor emite "Online" tras 100 ms', fakeAsync(() => {
    let estado = '';
    service.obtenerEstadoServidor().subscribe((e) => (estado = e));
    tick(99);
    expect(estado).toBe('');
    tick(1);
    expect(estado).toBe('Online');
  }));

  it('obtenerConfiguracion emite idioma y tema tras 150 ms', fakeAsync(() => {
    let config: { idioma: string; tema: string } | undefined;
    service.obtenerConfiguracion().subscribe((c) => (config = c));
    tick(150);
    expect(config).toEqual({ idioma: 'es', tema: 'claro' });
  }));

  it('peticionSimulada tarda 800, 400 y 600 ms según el número, y 500 ms por defecto', fakeAsync(() => {
    const recibidos: string[] = [];
    [1, 2, 3, 9].forEach((n) => service.peticionSimulada(n).subscribe((r) => recibidos.push(r)));

    tick(400);
    expect(recibidos).toEqual(['Petición 2 completada']);
    tick(100);
    expect(recibidos).toEqual(['Petición 2 completada', 'Petición 9 completada']);
    tick(100);
    expect(recibidos.at(-1)).toBe('Petición 3 completada');
    tick(200);
    expect(recibidos.at(-1)).toBe('Petición 1 completada');
  }));

  it('peticionConError falla si random < 0,7 y tiene éxito en caso contrario', fakeAsync(() => {
    const random = spyOn(Math, 'random');

    random.and.returnValue(0.1);
    let error: Error | undefined;
    service.peticionConError().subscribe({ error: (e: Error) => (error = e) });
    tick(500);
    expect(error?.message).toBe('Error simulado en la petición');

    random.and.returnValue(0.9);
    let resultado: { data: string } | undefined;
    service.peticionConError().subscribe((r) => (resultado = r));
    tick(500);
    expect(resultado).toEqual({ data: 'Petición exitosa' });
  }));

  it('streamDatos emite 1, 2, 3… cada intervalo', fakeAsync(() => {
    const valores: number[] = [];
    const sub = service.streamDatos(100).subscribe((v) => valores.push(v));
    tick(250);
    sub.unsubscribe();
    expect(valores).toEqual([1, 2, 3]);
  }));

  it('validarEmailDisponible rechaza los emails ocupados (sin distinguir mayúsculas)', fakeAsync(() => {
    const resultados: boolean[] = [];
    service.validarEmailDisponible('ADMIN@example.com').subscribe((r) => resultados.push(r));
    service.validarEmailDisponible('libre@example.com').subscribe((r) => resultados.push(r));
    tick(500);
    expect(resultados).toEqual([false, true]);
  }));

  it('crearObservablePersonalizado emite 5 mensajes y completa', fakeAsync(() => {
    const mensajes: string[] = [];
    let completado = false;
    service
      .crearObservablePersonalizado()
      .subscribe({ next: (m) => mensajes.push(m), complete: () => (completado = true) });

    tick(5000);
    expect(mensajes).toEqual(['Mensaje 1', 'Mensaje 2', 'Mensaje 3', 'Mensaje 4', 'Mensaje 5']);
    expect(completado).toBeTrue();
  }));

  it('crearObservablePersonalizado limpia su intervalo al cancelar la suscripción', fakeAsync(() => {
    const mensajes: string[] = [];
    const sub = service.crearObservablePersonalizado().subscribe((m) => mensajes.push(m));
    tick(2000);
    sub.unsubscribe();
    tick(5000);
    expect(mensajes.length).toBe(2);
  }));

  it('emitirValoresMultiples emite 1..5 cada 500 ms y completa', fakeAsync(() => {
    const valores: number[] = [];
    let completado = false;
    service
      .emitirValoresMultiples()
      .subscribe({ next: (v) => valores.push(v), complete: () => (completado = true) });

    tick(2500);
    expect(valores).toEqual([1, 2, 3, 4, 5]);
    expect(completado).toBeFalse();
    tick(500);
    expect(completado).toBeTrue();
  }));

  it('cargarDatosConProgreso avanza de 20 en 20 y termina con "Carga completada"', fakeAsync(() => {
    const progresos: number[] = [];
    const mensajes: string[] = [];
    let completado = false;
    service.cargarDatosConProgreso().subscribe({
      next: (e) => {
        progresos.push(e.progreso);
        mensajes.push(e.mensaje);
      },
      complete: () => (completado = true),
    });

    tick(2500);
    expect(progresos).toEqual([20, 40, 60, 80, 100, 100]);
    expect(mensajes[0]).toBe('Cargando... 20%');
    expect(mensajes.at(-1)).toBe('Carga completada');
    expect(completado).toBeTrue();
  }));
});
