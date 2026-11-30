import { Routes } from '@angular/router';
import { DetalleTarea } from './detalle/detalle-tarea.component';
import { FormularioTarea } from './formulario/formulario-tarea.component';
import { ListaTareas } from './lista/lista-tareas.component';

/**
 * Rutas del feature de tareas (se cuelgan de `/tareas`, que se carga de forma diferida: véase `app.routes.ts`).
 *
 * `nuevo` y `formulario/:id` usan el mismo componente: el modo (crear o editar) se deduce de si hay `:id`.
 */
export const TAREAS_ROUTES: Routes = [
  { path: '', component: ListaTareas, title: 'Tareas' },
  { path: 'nuevo', component: FormularioTarea, title: 'Nueva tarea' },
  { path: 'formulario/:id', component: FormularioTarea, title: 'Editar tarea' },
  { path: 'detalle/:id', component: DetalleTarea, title: 'Detalle de tarea' },
  { path: '**', redirectTo: '' },
];
