import { EstadoTarea, PrioridadTarea, Tarea } from '../models/tarea.model';
import { ApiTodo } from '../services/tarea.mapper';

/** Una `Tarea` de prueba; solo hay que indicar lo que importa en cada test. */
export function crearTarea(parcial: Partial<Tarea> = {}): Tarea {
  return {
    id: 1,
    titulo: 'Tarea de prueba',
    estado: EstadoTarea.PENDIENTE,
    prioridad: PrioridadTarea.MEDIA,
    fechaCreacion: new Date(2026, 0, 1, 10, 0),
    usuarioAsignadoId: 1,
    etiquetas: [],
    ...parcial,
  };
}

/** Una tarea tal como la devuelve el backend. */
export function crearTodo(parcial: Partial<ApiTodo> = {}): ApiTodo {
  return {
    id: 1,
    userId: 1,
    title: 'Tarea de prueba',
    completed: false,
    createdAt: '2026-01-01T10:00:00.000Z',
    priority: 'medium',
    description: null,
    endDate: null,
    tags: [],
    status: 'pending',
    completedDate: null,
    ...parcial,
  };
}

/** Un día relativo a hoy, a medianoche local (`0` = hoy, `-1` = ayer, `1` = mañana). */
export function dia(desdeHoy: number): Date {
  const hoy = new Date();
  return new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + desdeHoy);
}
