import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiUser } from '../../interfaces/user';
import { User } from '../../services/user';
import { Home } from './home';

const API = 'https://jsonplaceholder.typicode.com/users';

const apiUsers = (n: number): ApiUser[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `Nombre${i + 1} Apellido${i + 1}`,
    email: `user${i + 1}@example.com`,
  }));

describe('Home', () => {
  let fixture: ComponentFixture<Home>;
  let http: HttpTestingController;

  const stat = () => fixture.nativeElement.querySelector('.stat') as HTMLElement | null;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('no muestra el total mientras la lista no ha cargado', () => {
    http.expectOne(API);
    expect(stat()).toBeNull();
  });

  it('muestra el total de usuarios en cuanto llega la lista', () => {
    http.expectOne(API).flush(apiUsers(10));
    fixture.detectChanges();
    expect(stat()?.textContent?.replace(/\s+/g, ' ').trim()).toBe('10 usuarios registrados');
  });

  it('usa el singular con un solo usuario', () => {
    http.expectOne(API).flush(apiUsers(1));
    fixture.detectChanges();
    expect(stat()?.textContent?.replace(/\s+/g, ' ').trim()).toBe('1 usuario registrado');
  });

  it('el total se actualiza solo al cambiar el estado del servicio (computed)', () => {
    http.expectOne(API).flush(apiUsers(3));
    fixture.detectChanges();
    expect(stat()?.textContent).toContain('3');

    TestBed.inject(User).deleteUser(1).subscribe();
    http.expectOne({ method: 'DELETE', url: `${API}/1` }).flush({});
    fixture.detectChanges();
    expect(stat()?.textContent).toContain('2');
  });

  it('si la carga falla, la portada sigue funcionando sin total', () => {
    http.expectOne(API).flush('error', { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(stat()).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Gestor de Usuarios');
  });
});
