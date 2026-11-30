import { Routes } from '@angular/router';

/** Rutas del feature de observables (Lab 21), colgadas de `/observables`. */
export const OBSERVABLES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./componente-reactivo/componente-reactivo').then((m) => m.ComponenteReactivo),
    title: 'Observables',
  },
];
