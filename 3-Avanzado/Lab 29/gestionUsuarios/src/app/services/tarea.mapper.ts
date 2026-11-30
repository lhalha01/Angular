import { EstadoTarea, NuevaTarea, PrioridadTarea, Tarea } from '../models/tarea.model';

/** Una tarea tal como la devuelve el backend (`/todos`). `status` no existe en JSONPlaceholder. */
export interface ApiTodo {
  id: number;
  userId: number;
  title: string;
  completed: boolean;
  createdAt?: string;
  priority?: string;
  description?: string | null;
  endDate?: string | null;
  tags?: string[];
  status?: string;
  completedDate?: string | null;
}

/** Correspondencia entre los estados de la aplicación (español) y los del backend (inglés). */
const ESTADO_A_API: Record<EstadoTarea, string> = {
  [EstadoTarea.PENDIENTE]: 'pending',
  [EstadoTarea.EN_PROGRESO]: 'in-progress',
  [EstadoTarea.COMPLETADA]: 'completed',
  [EstadoTarea.CANCELADA]: 'cancelled',
};

const PRIORIDAD_A_API: Record<PrioridadTarea, string> = {
  [PrioridadTarea.BAJA]: 'low',
  [PrioridadTarea.MEDIA]: 'medium',
  [PrioridadTarea.ALTA]: 'high',
  [PrioridadTarea.URGENTE]: 'urgent',
};

const invertir = <K extends string>(mapa: Record<K, string>): Record<string, K> =>
  Object.fromEntries(Object.entries(mapa).map(([clave, valor]) => [valor, clave])) as Record<string, K>;

const ESTADO_DESDE_API = invertir(ESTADO_A_API);
const PRIORIDAD_DESDE_API = invertir(PRIORIDAD_A_API);

/** Día ISO (`AAAA-MM-DD`) → `Date` a medianoche **local** (así no se desplaza un día por la zona horaria). */
export function diaADate(dia: string | null | undefined): Date | undefined {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia ?? '');
  return partes ? new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3])) : undefined;
}

/** `Date` → día ISO (`AAAA-MM-DD`) en hora local. */
export function dateADia(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

/**
 * Convierte una tarea del backend en una `Tarea`. Tolera la API pública (JSONPlaceholder), que no trae
 * `status` ni `priority`: el estado se deduce de `completed` y la prioridad es «media».
 */
export function tareaDesdeApi(todo: ApiTodo): Tarea {
  const estado =
    ESTADO_DESDE_API[todo.status ?? ''] ?? (todo.completed ? EstadoTarea.COMPLETADA : EstadoTarea.PENDIENTE);
  return {
    id: todo.id,
    titulo: todo.title,
    descripcion: todo.description || undefined,
    estado,
    prioridad: PRIORIDAD_DESDE_API[todo.priority ?? ''] ?? PrioridadTarea.MEDIA,
    fechaCreacion: todo.createdAt ? new Date(todo.createdAt) : new Date(0),
    fechaVencimiento: diaADate(todo.endDate),
    fechaCompletada: estado === EstadoTarea.COMPLETADA ? diaADate(todo.completedDate) : undefined,
    usuarioAsignadoId: todo.userId,
    etiquetas: todo.tags ?? [],
  };
}

/**
 * Cuerpo que se envía al backend. Solo incluye lo que viene en `datos` (sirve para POST y para PATCH).
 * Una fecha de vencimiento o una descripción **vacías** se envían como `null` para poder borrarlas.
 */
export function tareaHaciaApi(datos: Partial<NuevaTarea>): Record<string, unknown> {
  const cuerpo: Record<string, unknown> = {};
  if (datos.titulo !== undefined) cuerpo['title'] = datos.titulo;
  if (datos.descripcion !== undefined) cuerpo['description'] = datos.descripcion.trim() || null;
  if (datos.estado !== undefined) cuerpo['status'] = ESTADO_A_API[datos.estado];
  if (datos.prioridad !== undefined) cuerpo['priority'] = PRIORIDAD_A_API[datos.prioridad];
  if ('fechaVencimiento' in datos) {
    cuerpo['endDate'] = datos.fechaVencimiento ? dateADia(datos.fechaVencimiento) : null;
  }
  if (datos.fechaCompletada) cuerpo['completedDate'] = dateADia(datos.fechaCompletada);
  if (datos.usuarioAsignadoId !== undefined) cuerpo['userId'] = datos.usuarioAsignadoId;
  if (datos.etiquetas !== undefined) cuerpo['tags'] = datos.etiquetas;
  return cuerpo;
}
