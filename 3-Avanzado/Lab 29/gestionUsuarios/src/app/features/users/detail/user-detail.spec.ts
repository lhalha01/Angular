import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { ApiUser } from '../../../interfaces/user';
import { Notifier } from '../../../services/notification';
import { UserDetail } from './user-detail';

const API = 'https://jsonplaceholder.typicode.com/users';
const API_TODOS = 'https://jsonplaceholder.typicode.com/todos';
const apiUser: ApiUser = { id: 3, name: 'Clementine Bauch', email: 'c@x.com' };

describe('UserDetail: asignar rol', () => {
  let fixture: ComponentFixture<UserDetail>;
  let http: HttpTestingController;

  const q = <T extends HTMLElement>(selector: string) => fixture.nativeElement.querySelector(selector) as T | null;
  const text = () => fixture.nativeElement.textContent as string;
  const openModal = () => {
    q('.actions .btn-outline')!.click();
    fixture.detectChanges();
  };
  const choose = (value: string) => {
    const select = q<HTMLSelectElement>('#role')!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };
  const submit = () => {
    q<HTMLFormElement>('form[role=dialog]')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  /** El servicio carga la lista completa antes de escribir (igual que al editar): se atiende y se espera el PATCH. */
  const expectPatch = () => {
    http.expectOne(API).flush([apiUser]);
    return http.expectOne({ method: 'PATCH', url: `${API}/3` });
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UserDetail],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['id', '3']]) } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(UserDetail);
    fixture.detectChanges();
    http.expectOne(`${API}/3`).flush(apiUser);
    fixture.detectChanges();
    // El detalle incluye la lista de tareas del usuario (<app-tareas-usuario-list>), que pide las tareas.
    http.expectOne(API_TODOS).flush([
      { userId: 3, id: 21, title: 'Tarea del usuario 3', completed: false },
      { userId: 4, id: 22, title: 'Tarea de otro', completed: true },
    ]);
    fixture.detectChanges();
  });

  it('muestra solo las tareas asignadas a este usuario', () => {
    expect(text()).toContain('Tareas asignadas');
    expect(text()).toContain('Tarea del usuario 3');
    expect(text()).not.toContain('Tarea de otro');
  });

  it('muestra «—» como rol si el usuario no tiene ninguno', () => {
    expect(q('.role')!.textContent).toBe('—');
  });

  it('el modal está cerrado al principio y se abre con «Asignar rol»', () => {
    expect(q('form[role=dialog]')).toBeNull();
    openModal();
    expect(q('form[role=dialog]')).not.toBeNull();
    expect(text()).toContain('Asignar rol a Sr. Bauch, Clementine');
  });

  it('ofrece los cinco roles del backend', () => {
    openModal();
    const options = Array.from(fixture.nativeElement.querySelectorAll('#role option')) as HTMLOptionElement[];
    expect(options.map((o) => o.value)).toEqual(['', 'desarrollador', 'diseñador', 'qa', 'devops', 'manager']);
  });

  it('sin elegir rol no envía nada y muestra el error', () => {
    openModal();
    submit();
    http.expectNone((r) => r.method === 'PATCH');
    expect(text()).toContain('El rol es obligatorio.');
    expect(q('form[role=dialog]')).not.toBeNull();
  });

  it('con un rol hace PATCH, cierra el modal, actualiza el detalle y avisa', () => {
    openModal();
    choose('qa');
    submit();
    const req = expectPatch();
    expect(req.request.body).toEqual({ role: 'qa' });
    req.flush({});
    fixture.detectChanges();

    expect(q('form[role=dialog]')).toBeNull();
    expect(q('.role')!.textContent).toBe('qa');
    expect(TestBed.inject(Notifier).items().map((n) => n.text)).toContain('Rol «qa» asignado a Clementine Bauch');
  });

  it('si la API falla, el modal sigue abierto y se avisa del error', () => {
    openModal();
    choose('manager');
    submit();
    expectPatch().flush({}, { status: 500, statusText: 'Error' });
    fixture.detectChanges();

    expect(q('form[role=dialog]')).not.toBeNull();
    expect(q('.role')!.textContent).toBe('—');
    expect(TestBed.inject(Notifier).items().some((n) => n.type === 'error')).toBeTrue();
  });

  it('«Cancelar» cierra el modal sin llamar a la API', () => {
    openModal();
    q('.modal-actions .btn-outline')!.click();
    fixture.detectChanges();
    expect(q('form[role=dialog]')).toBeNull();
    http.expectNone((r) => r.method === 'PATCH');
  });

  it('al reabrir parte del rol actual', () => {
    openModal();
    choose('devops');
    submit();
    expectPatch().flush({});
    fixture.detectChanges();

    openModal();
    expect(q<HTMLSelectElement>('#role')!.value).toBe('devops');
  });
});
