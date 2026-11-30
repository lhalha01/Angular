import { Routes } from '@angular/router';

/**
 * Rutas del feature de usuarios (se cuelgan de `/users`). Cada pantalla sigue siendo `loadComponent`,
 * así que el feature entero se descarga al entrar en `/users` y cada pantalla en su propio chunk.
 *
 * El orden importa: `add` (literal) va antes que `:id` (comodín), o «add» se tomaría por un id.
 */
export const USERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./list/user-list').then((m) => m.UserList),
    title: 'Usuarios',
  },
  {
    path: 'add',
    loadComponent: () => import('./add/add-user').then((m) => m.AddUser),
    title: 'Añadir usuario',
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./edit/user-edit').then((m) => m.UserEdit),
    title: 'Editar usuario',
  },
  {
    path: ':id',
    loadComponent: () => import('./detail/user-detail').then((m) => m.UserDetail),
    title: 'Detalle de usuario',
  },
];
