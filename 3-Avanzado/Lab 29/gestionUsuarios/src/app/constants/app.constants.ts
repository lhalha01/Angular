import { EstadoTarea, PrioridadTarea } from '../models/tarea.model';

/** Cómo se presenta un estado: texto, color, clase CSS e icono. */
export interface ConfigEstado {
  label: string;
  color: string;
  cssClass: string;
  icon: string;
}

/** Cómo se presenta una prioridad. `peso` sirve para ordenar (más alto = más importante). */
export interface ConfigPrioridad {
  label: string;
  color: string;
  cssClass: string;
  icon: string;
  peso: number;
}

export const ESTADOS_TAREA: Record<EstadoTarea, ConfigEstado> = {
  [EstadoTarea.PENDIENTE]: { label: 'Pendiente', color: '#6c757d', cssClass: 'estado-pendiente', icon: '⏳' },
  [EstadoTarea.EN_PROGRESO]: { label: 'En progreso', color: '#0d6efd', cssClass: 'estado-en-progreso', icon: '🔄' },
  [EstadoTarea.COMPLETADA]: { label: 'Completada', color: '#198754', cssClass: 'estado-completada', icon: '✅' },
  [EstadoTarea.CANCELADA]: { label: 'Cancelada', color: '#dc3545', cssClass: 'estado-cancelada', icon: '❌' },
};

export const PRIORIDADES_TAREA: Record<PrioridadTarea, ConfigPrioridad> = {
  [PrioridadTarea.BAJA]: { label: 'Baja', color: '#28a745', cssClass: 'prioridad-baja', icon: '🟢', peso: 1 },
  [PrioridadTarea.MEDIA]: { label: 'Media', color: '#a16207', cssClass: 'prioridad-media', icon: '🟡', peso: 2 },
  [PrioridadTarea.ALTA]: { label: 'Alta', color: '#d9480f', cssClass: 'prioridad-alta', icon: '🟠', peso: 3 },
  [PrioridadTarea.URGENTE]: { label: 'Urgente', color: '#c92a2a', cssClass: 'prioridad-urgente', icon: '🔴', peso: 4 },
};

/** Estados y prioridades en el orden en que se ofrecen en los selectores. */
export const LISTA_ESTADOS: readonly EstadoTarea[] = Object.values(EstadoTarea);
export const LISTA_PRIORIDADES: readonly PrioridadTarea[] = Object.values(PrioridadTarea);

/** Un estado en el que la tarea ya no requiere trabajo. */
export const ESTADOS_CERRADOS: readonly EstadoTarea[] = [EstadoTarea.COMPLETADA, EstadoTarea.CANCELADA];

export const TITULO_MIN = 3;
export const TITULO_MAX = 100;
/** El backend guarda la descripción con un máximo de 500 caracteres. */
export const DESCRIPCION_MAX = 500;
/** Tareas por página en la lista. */
export const TAREAS_POR_PAGINA = 6;
/** Una tarea activa que vence en este número de días o menos se considera «por vencer». */
export const DIAS_POR_VENCER = 2;
