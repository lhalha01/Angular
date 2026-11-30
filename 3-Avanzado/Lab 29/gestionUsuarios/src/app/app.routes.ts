import { Routes } from '@angular/router';
import { Home } from './features/home/home';

export const routes: Routes = [
  {
    // Portada: es la ruta inicial y es pequeña, así que va en el paquete inicial (eager).
    path: '',
    pathMatch: 'full',
    component: Home,
    title: 'Inicio - Gestor de Usuarios',
  },
  {
    // Lazy: lista, alta, detalle y edición (véase users.routes.ts).
    path: 'users',
    loadChildren: () => import('./features/users/users.routes').then((m) => m.USERS_ROUTES),
  },
  {
    // Compatibilidad con la ruta anterior del alta (antes de reorganizar en features).
    path: 'add-user',
    redirectTo: 'users/add',
    pathMatch: 'full',
  },
  {
    // Lab 29: gestión de tareas (CRUD, filtros, detalle). Lazy.
    path: 'tareas',
    loadChildren: () => import('./features/tareas/tareas.routes').then((m) => m.TAREAS_ROUTES),
  },
  {
    // Lab 21: ejemplos prácticos de programación reactiva (RxJS). Lazy.
    path: 'observables',
    loadChildren: () =>
      import('./features/observables/observables.routes').then((m) => m.OBSERVABLES_ROUTES),
  },
  { path: '**', redirectTo: '' },
];
