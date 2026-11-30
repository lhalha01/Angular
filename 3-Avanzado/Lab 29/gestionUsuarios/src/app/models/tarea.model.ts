/** Estado de una tarea. Los valores son los que se muestran en la URL y en los formularios (kebab-case). */
export enum EstadoTarea {
  PENDIENTE = 'pendiente',
  EN_PROGRESO = 'en-progreso',
  COMPLETADA = 'completada',
  CANCELADA = 'cancelada',
}

/** Prioridad de una tarea, de menor a mayor. */
export enum PrioridadTarea {
  BAJA = 'baja',
  MEDIA = 'media',
  ALTA = 'alta',
  URGENTE = 'urgente',
}

/**
 * Una tarea tal como la usa la aplicación.
 *
 * Adaptaciones respecto al enunciado: `usuarioAsignadoId` es **obligatorio** (el backend exige que toda tarea
 * pertenezca a un usuario) y `fechaVencimiento` es **opcional** (Ejercicio 5: una tarea puede no tener fecha).
 */
export interface Tarea {
  id: number;
  titulo: string;
  descripcion?: string;
  estado: EstadoTarea;
  prioridad: PrioridadTarea;
  fechaCreacion: Date;
  /** Día (sin hora, en hora local) en que vence. Sin valor, la tarea no tiene fecha límite. */
  fechaVencimiento?: Date;
  /** Día en que se completó. Solo tiene sentido con el estado `completada`. */
  fechaCompletada?: Date;
  usuarioAsignadoId: number;
  etiquetas?: string[];
}

/** Datos para crear una tarea (el servidor asigna el `id` y la `fechaCreacion`). */
export interface NuevaTarea {
  titulo: string;
  descripcion?: string;
  estado: EstadoTarea;
  prioridad: PrioridadTarea;
  fechaVencimiento?: Date;
  fechaCompletada?: Date;
  usuarioAsignadoId: number;
  etiquetas?: string[];
}

/** Resumen numérico de un conjunto de tareas. */
export interface EstadisticasTareas {
  total: number;
  pendientes: number;
  enProgreso: number;
  completadas: number;
  canceladas: number;
  /** Activas (ni completadas ni canceladas) cuya fecha de vencimiento ya pasó. */
  vencidas: number;
  /** Porcentaje (0-100, redondeado) de tareas completadas sobre el total. */
  tasaCompletud: number;
}

/** Error de la aplicación que llega a los componentes: nunca un `HttpErrorResponse` en bruto. */
export interface AppError {
  status: number;
  message: string;
}

/** Valores de los filtros de la lista. Una cadena vacía significa «todos». */
export interface FiltrosTareas {
  busqueda: string;
  estado: EstadoTarea | '';
  prioridad: PrioridadTarea | '';
  usuarioId: number | '';
}

export const FILTROS_VACIOS: FiltrosTareas = { busqueda: '', estado: '', prioridad: '', usuarioId: '' };
