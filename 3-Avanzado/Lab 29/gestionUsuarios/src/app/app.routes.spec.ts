import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { Home } from './features/home/home';
import { ComponenteReactivo } from './features/observables/componente-reactivo/componente-reactivo';
import { OBSERVABLES_ROUTES } from './features/observables/observables.routes';
import { AddUser } from './features/users/add/add-user';
import { UserDetail } from './features/users/detail/user-detail';
import { UserEdit } from './features/users/edit/user-edit';
import { UserList } from './features/users/list/user-list';
import { USERS_ROUTES } from './features/users/users.routes';

describe('Rutas (lazy loading)', () => {
  describe('configuración', () => {
    it('la portada va en el paquete inicial (component) y no es lazy', () => {
      const home = routes.find((r) => r.path === '')!;
      expect(home.component).toBe(Home);
      expect(home.loadComponent).toBeUndefined();
    });

    it('users y observables cargan sus rutas bajo demanda (loadChildren)', () => {
      for (const path of ['users', 'observables']) {
        const route = routes.find((r) => r.path === path)!;
        expect(route.loadChildren).withContext(path).toBeDefined();
        expect(route.component).withContext(path).toBeUndefined();
      }
    });

    it('cada pantalla de los features es lazy (loadComponent) y ninguna se importa de forma estática', () => {
      for (const route of [...USERS_ROUTES, ...OBSERVABLES_ROUTES]) {
        expect(route.loadComponent).withContext(String(route.path)).toBeDefined();
        expect(route.component).withContext(String(route.path)).toBeUndefined();
      }
    });

    it('`add` va antes que `:id` (si no, «add» se tomaría por un id)', () => {
      const paths = USERS_ROUTES.map((r) => r.path);
      expect(paths.indexOf('add')).toBeLessThan(paths.indexOf(':id'));
      expect(paths.indexOf(':id/edit')).toBeLessThan(paths.indexOf(':id'));
    });
  });

  describe('navegación', () => {
    let harness: RouterTestingHarness;
    let router: Router;

    beforeEach(async () => {
      TestBed.configureTestingModule({
        providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
      });
      harness = await RouterTestingHarness.create();
      router = TestBed.inject(Router);
    });

    it('/ muestra la portada', async () => {
      await harness.navigateByUrl('/', Home);
      expect(router.url).toBe('/');
    });

    it('/users carga la lista', async () => {
      await harness.navigateByUrl('/users', UserList);
    });

    it('/users/add carga el alta y no el detalle', async () => {
      await harness.navigateByUrl('/users/add', AddUser);
    });

    it('/users/3 carga el detalle', async () => {
      const detail = await harness.navigateByUrl('/users/3', UserDetail);
      expect(detail).toBeInstanceOf(UserDetail);
    });

    it('/users/3/edit carga la edición', async () => {
      await harness.navigateByUrl('/users/3/edit', UserEdit);
    });

    it('/observables carga la página de observables', async () => {
      await harness.navigateByUrl('/observables', ComponenteReactivo);
    });

    it('la ruta anterior /add-user redirige a /users/add', async () => {
      await harness.navigateByUrl('/add-user', AddUser);
      expect(router.url).toBe('/users/add');
    });

    it('una ruta desconocida vuelve a la portada', async () => {
      await harness.navigateByUrl('/no-existe', Home);
      expect(router.url).toBe('/');
    });

    it('los títulos de pestaña se conservan en las rutas hijas', async () => {
      await harness.navigateByUrl('/users/add', AddUser);
      expect(document.title).toBe('Añadir usuario');
      await harness.navigateByUrl('/observables', ComponenteReactivo);
      expect(document.title).toBe('Observables');
    });
  });
});
