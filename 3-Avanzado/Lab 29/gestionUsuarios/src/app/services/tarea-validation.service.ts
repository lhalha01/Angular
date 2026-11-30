import { Injectable } from '@angular/core';
import { AbstractControl, AsyncValidatorFn, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Observable, map, of, timer } from 'rxjs';
import { EstadoTarea, Tarea } from '../models/tarea.model';
import { dateADia, diaADate } from './tarea.mapper';

/** Pausa que simula la consulta al servidor en el validador asíncrono. */
export const RETRASO_VALIDACION_MS = 300;

/** Límites de las etiquetas (los mismos que impone el backend). */
export const ETIQUETAS_MAX = 20;
export const ETIQUETA_LONGITUD_MAX = 20;

/**
 * Convierte el texto del campo de etiquetas (`"casa, urgente"`) en una lista: separa por comas, recorta los
 * espacios, descarta las vacías y quita las repetidas (sin distinguir mayúsculas).
 * @param texto - Lo que escribió el usuario.
 */
export function parsearEtiquetas(texto: string | null | undefined): string[] {
  const vistas = new Set<string>();
  return (texto ?? '')
    .split(',')
    .map((e) => e.trim())
    .filter((e) => {
      const clave = e.toLowerCase();
      if (e === '' || vistas.has(clave)) {
        return false;
      }
      vistas.add(clave);
      return true;
    });
}

/**
 * Validadores del formulario de tareas. Cada uno es una función que se puede pasar tal cual a un `FormControl`
 * o `FormGroup`. Los valores de fecha son los de un `<input type="date">`: texto `AAAA-MM-DD`, o `''` si está vacío.
 */
@Injectable({ providedIn: 'root' })
export class TareaValidationService {
  /**
   * Valida que la fecha no sea anterior a hoy (hoy sí vale). Una fecha vacía es válida: la fecha de
   * vencimiento es opcional (Ejercicio 5), y exigirla es cosa de `Validators.required`.
   *
   * Se usa **en el control**, no en el formulario: así el campo queda marcado en rojo y muestra el motivo
   * (Ejercicio 1). Un validador a nivel de grupo no marca el campo y la fecha pasada se vería «correcta»
   * aunque el formulario no se pudiera enviar.
   * @param control - Campo con el valor de la fecha.
   * @returns `null` si es válida; `{ fechaInvalida }` si no es una fecha real; `{ fechaPasada: { minima } }` si ya pasó.
   */
  validarFechaFutura = (control: AbstractControl): ValidationErrors | null => {
    const valor = control.value as string | null;
    if (!valor) {
      return null;
    }
    const fecha = diaADate(valor);
    if (!fecha || dateADia(fecha) !== valor) {
      return { fechaInvalida: true };
    }
    const hoy = dateADia(new Date());
    return valor < hoy ? { fechaPasada: { minima: hoy } } : null;
  };

  /**
   * Como {@link validarFechaFutura}, pero no exige nada si la fecha sigue siendo la que tenía la tarea al
   * editarla: se puede guardar una tarea ya vencida sin tener que cambiarle la fecha.
   * @param original - Devuelve la fecha con la que se cargó la tarea (`''` si no tenía; siempre `''` al crear).
   */
  fechaFuturaSalvoOriginal(original: () => string): ValidatorFn {
    return (control) => (control.value && control.value === original() ? null : this.validarFechaFutura(control));
  }

  /**
   * Valida que se haya elegido un usuario: un id numérico positivo (no vacío ni `NaN`).
   * @param control - Campo del usuario asignado.
   * @returns `null` si es válido; `{ usuarioNoAsignado: true }` si no.
   */
  validarAsignacionUsuario = (control: AbstractControl): ValidationErrors | null => {
    const id = Number(control.value);
    const vacio = control.value === null || control.value === undefined || control.value === '';
    return !vacio && Number.isInteger(id) && id > 0 ? null : { usuarioNoAsignado: true };
  };

  /**
   * Valida el texto de etiquetas: como mucho {@link ETIQUETAS_MAX} y de {@link ETIQUETA_LONGITUD_MAX} caracteres cada una.
   * @param control - Campo con el texto separado por comas.
   * @returns `null` si es válido; `{ demasiadasEtiquetas }` o `{ etiquetaLarga }` si no.
   */
  validarEtiquetas = (control: AbstractControl): ValidationErrors | null => {
    const etiquetas = parsearEtiquetas(control.value as string | null);
    if (etiquetas.length > ETIQUETAS_MAX) {
      return { demasiadasEtiquetas: { maximo: ETIQUETAS_MAX } };
    }
    return etiquetas.some((e) => e.length > ETIQUETA_LONGITUD_MAX)
      ? { etiquetaLarga: { maximo: ETIQUETA_LONGITUD_MAX } }
      : null;
  };

  /**
   * Validador de **formulario**: con el estado «completada», la fecha de finalización es obligatoria.
   * @param grupo - Formulario con los controles `estado` y `fechaCompletada`.
   * @returns `null` si es válido; `{ fechaCompletadaRequerida: true }` si falta la fecha.
   */
  validadorEstadoCompletado = (grupo: AbstractControl): ValidationErrors | null => {
    const estado = grupo.get('estado')?.value as EstadoTarea | null;
    const fecha = grupo.get('fechaCompletada')?.value as string | null;
    return estado === EstadoTarea.COMPLETADA && !fecha ? { fechaCompletadaRequerida: true } : null;
  };

  /**
   * Validador **asíncrono** del título: no puede repetirse entre las tareas del mismo usuario (sin distinguir
   * mayúsculas ni espacios de más). Simula una consulta al servidor con una pausa de
   * {@link RETRASO_VALIDACION_MS} ms, que además hace de debounce: si el campo cambia mientras tanto,
   * Angular descarta la comprobación anterior.
   * @param tareas - Tareas conocidas.
   * @param idEditado - Id de la tarea que se edita (no cuenta como duplicado de sí misma), o `null` al crear.
   * @returns Validador que mira el control `usuarioAsignadoId` hermano del título.
   */
  tituloNoDuplicado(tareas: () => readonly Tarea[], idEditado: () => number | null): AsyncValidatorFn {
    return (control): Observable<ValidationErrors | null> => {
      const titulo = String(control.value ?? '').trim().toLowerCase();
      const usuario = Number(control.parent?.get('usuarioAsignadoId')?.value);
      if (!titulo || !usuario) {
        return of(null);
      }
      return timer(RETRASO_VALIDACION_MS).pipe(
        map(() =>
          tareas().some(
            (t) => t.usuarioAsignadoId === usuario && t.id !== idEditado() && t.titulo.trim().toLowerCase() === titulo,
          )
            ? { tituloDuplicado: true }
            : null,
        ),
      );
    };
  }
}
