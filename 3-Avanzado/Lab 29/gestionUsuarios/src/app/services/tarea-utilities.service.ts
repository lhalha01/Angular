import { Injectable } from '@angular/core';
import {
  DIAS_POR_VENCER,
  ESTADOS_CERRADOS,
  ESTADOS_TAREA,
  PRIORIDADES_TAREA,
} from '../constants/app.constants';
import { EstadisticasTareas, EstadoTarea, PrioridadTarea, Tarea } from '../models/tarea.model';

const MS_POR_DIA = 24 * 60 * 60 * 1000;

/** Medianoche local del día de `fecha` (por defecto, hoy). */
export function inicioDelDia(fecha: Date = new Date()): Date {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
}

/**
 * Lógica de tareas que no depende de ningún componente: estados derivados, aspecto visual, orden y
 * estadísticas. Todos los métodos son puros (reciben `hoy` si hace falta), así que se prueban sin TestBed.
 */
@Injectable({ providedIn: 'root' })
export class TareaUtilitiesService {
  /**
   * Una tarea está activa mientras no esté completada ni cancelada.
   * @param tarea - Tarea a comprobar.
   */
  esActiva(tarea: Tarea): boolean {
    return !ESTADOS_CERRADOS.includes(tarea.estado);
  }

  /**
   * Comprueba si una tarea está vencida: sigue activa y su fecha de vencimiento es anterior a hoy.
   * Una tarea sin fecha nunca está vencida; una que vence hoy todavía no lo está.
   * @param tarea - Tarea a comprobar.
   * @param hoy - Fecha de referencia (por defecto, ahora).
   */
  esTareaVencida(tarea: Tarea, hoy: Date = new Date()): boolean {
    return (
      this.esActiva(tarea) &&
      tarea.fechaVencimiento !== undefined &&
      inicioDelDia(tarea.fechaVencimiento) < inicioDelDia(hoy)
    );
  }

  /**
   * Una tarea es urgente si sigue activa y su prioridad es «urgente».
   * @param tarea - Tarea a comprobar.
   */
  esTareaUrgente(tarea: Tarea): boolean {
    return this.esActiva(tarea) && tarea.prioridad === PrioridadTarea.URGENTE;
  }

  /**
   * Una tarea activa con fecha que vence hoy o dentro de {@link DIAS_POR_VENCER} días (sin estar vencida).
   * @param tarea - Tarea a comprobar.
   * @param hoy - Fecha de referencia (por defecto, ahora).
   */
  estaPorVencer(tarea: Tarea, hoy: Date = new Date()): boolean {
    if (!this.esActiva(tarea) || !tarea.fechaVencimiento) {
      return false;
    }
    const dias = this.calcularDiasRestantes(tarea.fechaVencimiento, hoy);
    return dias >= 0 && dias <= DIAS_POR_VENCER;
  }

  /**
   * Días naturales que faltan hasta una fecha: 0 si es hoy, negativo si ya pasó.
   * @param fechaVencimiento - Fecha límite.
   * @param hoy - Fecha de referencia (por defecto, ahora).
   */
  calcularDiasRestantes(fechaVencimiento: Date, hoy: Date = new Date()): number {
    return Math.round((inicioDelDia(fechaVencimiento).getTime() - inicioDelDia(hoy).getTime()) / MS_POR_DIA);
  }

  /**
   * Clase CSS del estado (`estado-pendiente`, `estado-completada`…).
   * @param estado - Estado de la tarea.
   */
  obtenerClaseEstado(estado: EstadoTarea): string {
    return ESTADOS_TAREA[estado].cssClass;
  }

  /**
   * Icono de la prioridad.
   * @param prioridad - Prioridad de la tarea.
   */
  obtenerIconoPrioridad(prioridad: PrioridadTarea): string {
    return PRIORIDADES_TAREA[prioridad].icon;
  }

  /**
   * Color de la prioridad.
   * @param prioridad - Prioridad de la tarea.
   */
  obtenerColorPrioridad(prioridad: PrioridadTarea): string {
    return PRIORIDADES_TAREA[prioridad].color;
  }

  /**
   * Ordena las tareas (sin modificar el array original) por:
   * 1. fecha de vencimiento ascendente, **las tareas sin fecha al final** (Ejercicio 5);
   * 2. prioridad descendente (urgente primero);
   * 3. fecha de creación descendente (las más recientes primero);
   * 4. id descendente, para que el orden sea siempre el mismo.
   * @param tareas - Tareas a ordenar.
   */
  ordenarTareas(tareas: readonly Tarea[]): Tarea[] {
    return [...tareas].sort((a, b) => {
      const vencimientoA = a.fechaVencimiento?.getTime() ?? Number.POSITIVE_INFINITY;
      const vencimientoB = b.fechaVencimiento?.getTime() ?? Number.POSITIVE_INFINITY;
      if (vencimientoA !== vencimientoB) {
        return vencimientoA < vencimientoB ? -1 : 1; // sin `a - b`: con Infinity − Infinity daría NaN
      }
      return (
        PRIORIDADES_TAREA[b.prioridad].peso - PRIORIDADES_TAREA[a.prioridad].peso ||
        b.fechaCreacion.getTime() - a.fechaCreacion.getTime() ||
        b.id - a.id
      );
    });
  }

  /**
   * Cuenta las tareas por estado, las vencidas y el porcentaje completado.
   * @param tareas - Tareas a resumir.
   * @param hoy - Fecha de referencia para las vencidas (por defecto, ahora).
   */
  calcularEstadisticas(tareas: readonly Tarea[], hoy: Date = new Date()): EstadisticasTareas {
    const contar = (estado: EstadoTarea) => tareas.filter((t) => t.estado === estado).length;
    const completadas = contar(EstadoTarea.COMPLETADA);
    return {
      total: tareas.length,
      pendientes: contar(EstadoTarea.PENDIENTE),
      enProgreso: contar(EstadoTarea.EN_PROGRESO),
      completadas,
      canceladas: contar(EstadoTarea.CANCELADA),
      vencidas: tareas.filter((t) => this.esTareaVencida(t, hoy)).length,
      tasaCompletud: tareas.length === 0 ? 0 : Math.round((completadas / tareas.length) * 100),
    };
  }
}
