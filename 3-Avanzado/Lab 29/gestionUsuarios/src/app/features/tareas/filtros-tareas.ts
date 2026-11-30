import { FiltrosTareas, Tarea } from '../../models/tarea.model';

/**
 * Decide si un valor de la tarea pasa un filtro de «igualdad». Si el filtro no tiene valor (`''`, `null` o
 * `undefined`: la opción «Todos» del selector) **siempre pasa**.
 *
 * Es la única regla de los filtros de estado, prioridad y usuario (Ejercicios 2 y 3): como no hay una condición
 * propia en cada filtro, ninguno puede quedarse «pegado» tras un resultado vacío, y añadir otro filtro es
 * llamar a esta misma función.
 * @param valor - Valor de la tarea (p. ej. su estado).
 * @param filtro - Valor elegido en el selector.
 */
export function coincideFiltro<T>(valor: T, filtro: T | '' | null | undefined): boolean {
  return filtro === '' || filtro === null || filtro === undefined || valor === filtro;
}

/** El valor de un `<select>` de usuarios puede llegar como número o como texto («2»); `''` es «Todos». */
function aIdOVacio(valor: number | string | null | undefined): number | '' {
  if (valor === '' || valor === null || valor === undefined) {
    return '';
  }
  const id = Number(valor);
  return Number.isFinite(id) ? id : '';
}

/** Aplica los filtros de la lista. No modifica el array y conserva su orden. */
export function filtrarTareas(tareas: readonly Tarea[], filtros: FiltrosTareas): Tarea[] {
  const busqueda = filtros.busqueda.trim().toLowerCase();
  const usuarioId = aIdOVacio(filtros.usuarioId);
  return tareas.filter(
    (t) =>
      coincideFiltro(t.estado, filtros.estado) &&
      coincideFiltro(t.prioridad, filtros.prioridad) &&
      coincideFiltro(t.usuarioAsignadoId, usuarioId) &&
      (busqueda === '' ||
        t.titulo.toLowerCase().includes(busqueda) ||
        (t.descripcion ?? '').toLowerCase().includes(busqueda) ||
        (t.etiquetas ?? []).some((e) => e.toLowerCase().includes(busqueda))),
  );
}
