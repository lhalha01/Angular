import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ApiUser } from '../../../interfaces/user';
import { UserList } from './user-list';

const API = 'https://jsonplaceholder.typicode.com/users';

// 7 usuarios: con 5 por página hay 2 páginas (5 + 2).
const apiUsers: ApiUser[] = Array.from({ length: 7 }, (_, i) => ({
  id: i + 1,
  name: `Nombre${i + 1} Apellido${i + 1}`,
  email: `user${i + 1}@example.com`,
}));

describe('UserList', () => {
  let fixture: ComponentFixture<UserList>;
  let http: HttpTestingController;
  let baseTitle: string;

  const rows = () => Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.user-row'));
  const click = (selector: string, index = 0) => {
    (fixture.nativeElement.querySelectorAll(selector)[index] as HTMLElement).click();
    fixture.detectChanges();
  };
  // Escribe en el buscador y espera al debounce (hay que llamarlo dentro de fakeAsync).
  const search = (value: string, wait = 300) => {
    const input = fixture.nativeElement.querySelector('.search') as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    tick(wait);
    fixture.detectChanges();
  };
  const selectField = (value: string) => {
    const select = fixture.nativeElement.querySelector('.search-field') as HTMLSelectElement;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    tick(300);
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UserList],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    baseTitle = document.title;
    fixture = TestBed.createComponent(UserList);
    fixture.detectChanges();
    http.expectOne(API).flush(apiUsers);
    fixture.detectChanges();
  });

  it('muestra la primera página con 5 usuarios', () => {
    expect(rows().length).toBe(5);
    expect(fixture.nativeElement.textContent).toContain('Sr. Apellido1, Nombre1');
  });

  it('pagina: la página 2 muestra los 2 usuarios restantes', () => {
    click('.page-btn', 1);
    expect(rows().length).toBe(2);
  });

  it('resalta únicamente las filas con id par', () => {
    const highlighted = rows().map((r) => r.style.backgroundColor !== '');
    expect(highlighted).toEqual([false, true, false, true, false]);
  });

  it('filtra por nombre o email y vuelve a la primera página', fakeAsync(() => {
    click('.page-btn', 1);
    search('user3@');
    expect(rows().length).toBe(1);
    expect(rows()[0].textContent).toContain('Apellido3');
  }));

  it('muestra un mensaje si el filtro no encuentra usuarios', fakeAsync(() => {
    search('zzz');
    expect(fixture.nativeElement.textContent).toContain('No hay usuarios que mostrar');
  }));

  describe('búsqueda con formulario reactivo', () => {
    it('no filtra hasta pasados 300 ms sin teclear (debounce)', fakeAsync(() => {
      search('user3@', 299);
      expect(rows().length).toBe(5);
      tick(1);
      fixture.detectChanges();
      expect(rows().length).toBe(1);
    }));

    it('solo aplica el último valor si se teclea deprisa', fakeAsync(() => {
      search('user1', 100);
      search('user3@', 300);
      expect(rows().length).toBe(1);
      expect(rows()[0].textContent).toContain('Apellido3');
    }));

    it('"Solo email" ignora las coincidencias en el nombre', fakeAsync(() => {
      search('Apellido3'); // coincide con el nombre de un usuario
      expect(rows().length).toBe(1);
      selectField('email');
      expect(fixture.nativeElement.textContent).toContain('No hay usuarios que mostrar');
    }));

    it('"Solo nombre" ignora las coincidencias en el email', fakeAsync(() => {
      search('user3@'); // coincide con el email
      selectField('name');
      expect(fixture.nativeElement.textContent).toContain('No hay usuarios que mostrar');
    }));

    it('cambiar solo el campo también vuelve a la primera página', fakeAsync(() => {
      click('.page-btn', 1);
      expect(rows().length).toBe(2);
      selectField('name');
      expect(rows().length).toBe(5);
    }));

    it('"Limpiar" solo aparece con texto y restablece el formulario', fakeAsync(() => {
      const clear = () => fixture.nativeElement.querySelector('.filters .btn-outline');
      expect(clear()).toBeNull();
      search('user3@');
      expect(clear()).not.toBeNull();
      click('.filters .btn-outline');
      tick(300);
      fixture.detectChanges();
      expect(rows().length).toBe(5);
      expect(clear()).toBeNull();
      expect((fixture.nativeElement.querySelector('.search') as HTMLInputElement).value).toBe('');
    }));
  });

  it('elimina un usuario tras confirmar y actualiza la lista', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    click('.btn-danger', 0);
    http.expectOne({ method: 'DELETE', url: `${API}/1` }).flush({});
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Apellido1,');
    // Al quedar 6 usuarios, la primera página sigue mostrando 5.
    expect(rows().length).toBe(5);
  });

  it('con la API pública no consulta tareas: la confirmación es la sencilla', () => {
    const confirm = spyOn(window, 'confirm').and.returnValue(false);
    click('.btn-danger', 0);
    http.expectNone((r) => r.url.includes('/todos'));
    expect(confirm).toHaveBeenCalledOnceWith('¿Eliminar a Nombre1 Apellido1?');
  });

  it('no elimina nada si se cancela la confirmación', () => {
    spyOn(window, 'confirm').and.returnValue(false);
    click('.btn-danger', 0);
    http.expectNone(`${API}/1`);
    expect(rows().length).toBe(5);
  });

  it('delega cada fila en un app-user-card', () => {
    const cards = fixture.nativeElement.querySelectorAll('app-user-card');
    expect(cards.length).toBe(5);
    expect(cards[0].textContent).toContain('Sr. Apellido1, Nombre1');
  });

  it('"Detalle" navega al detalle del usuario de esa tarjeta', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    click('app-user-card .btn-outline', 2); // tercera tarjeta (id 3)
    expect(navigate).toHaveBeenCalledOnceWith(['/users', 3]);
  });

  describe('título de la pestaña (effect)', () => {
    it('muestra el número de usuarios una vez cargada la lista', () => {
      expect(document.title).toBe('Usuarios (7)');
    });

    it('se actualiza solo al filtrar, sin llamar a nada desde el componente', fakeAsync(() => {
      search('user3@');
      expect(document.title).toBe('Usuarios (1)');
      search('');
      expect(document.title).toBe('Usuarios (7)');
    }));

    it('se actualiza al borrar un usuario', () => {
      spyOn(window, 'confirm').and.returnValue(true);
      click('.btn-danger', 0);
      http.expectOne({ method: 'DELETE', url: `${API}/1` }).flush({});
      fixture.detectChanges();
      expect(document.title).toBe('Usuarios (6)');
    });

    it('al salir de la lista se restaura el título anterior (onCleanup)', () => {
      fixture.destroy();
      expect(document.title).toBe(baseTitle);
    });
  });
});
