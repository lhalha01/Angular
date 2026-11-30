import { EstadoTarea, FILTROS_VACIOS, FiltrosTareas, PrioridadTarea, Tarea } from '../../models/tarea.model';
import { crearTarea } from '../../testing/tarea-fixtures';
import { coincideFiltro, filtrarTareas } from './filtros-tareas';

const tareas: Tarea[] = [
  crearTarea({ id: 1, titulo: 'Comprar pan', estado: EstadoTarea.PENDIENTE, prioridad: PrioridadTarea.BAJA, usuarioAsignadoId: 1 }),
  crearTarea({ id: 2, titulo: 'Escribir informe', descripcion: 'Para el lunes', estado: EstadoTarea.EN_PROGRESO, prioridad: PrioridadTarea.ALTA, usuarioAsignadoId: 2 }),
  crearTarea({ id: 3, titulo: 'Llamar al banco', estado: EstadoTarea.COMPLETADA, prioridad: PrioridadTarea.ALTA, usuarioAsignadoId: 2, etiquetas: ['finanzas'] }),
];

const con = (cambios: Partial<FiltrosTareas>): FiltrosTareas => ({ ...FILTROS_VACIOS, ...cambios });
const ids = (lista: Tarea[]) => lista.map((t) => t.id);

describe('coincideFiltro', () => {
  it('un filtro sin valor (Todos) siempre pasa', () => {
    for (const vacio of ['', null, undefined]) {
      expect(coincideFiltro('lo-que-sea', vacio)).toBeTrue();
    }
  });

  it('con valor, solo pasa la igualdad exacta', () => {
    expect(coincideFiltro('a', 'a')).toBeTrue();
    expect(coincideFiltro('a', 'b')).toBeFalse();
    expect(coincideFiltro(0, 0)).toBeTrue(); // 0 no es «sin valor»
  });
});

describe('filtrarTareas', () => {
  it('sin filtros devuelve todas, en el mismo orden', () => {
    expect(ids(filtrarTareas(tareas, FILTROS_VACIOS))).toEqual([1, 2, 3]);
  });

  it('filtra por estado, prioridad y usuario', () => {
    expect(ids(filtrarTareas(tareas, con({ estado: EstadoTarea.EN_PROGRESO })))).toEqual([2]);
    expect(ids(filtrarTareas(tareas, con({ prioridad: PrioridadTarea.ALTA })))).toEqual([2, 3]);
    expect(ids(filtrarTareas(tareas, con({ usuarioId: 2 })))).toEqual([2, 3]);
  });

  it('combina los filtros (todos deben cumplirse)', () => {
    expect(ids(filtrarTareas(tareas, con({ prioridad: PrioridadTarea.ALTA, estado: EstadoTarea.COMPLETADA })))).toEqual([3]);
    expect(ids(filtrarTareas(tareas, con({ usuarioId: 1, prioridad: PrioridadTarea.ALTA })))).toEqual([]);
  });

  it('busca en título, descripción y etiquetas, sin distinguir mayúsculas', () => {
    expect(ids(filtrarTareas(tareas, con({ busqueda: 'PAN' })))).toEqual([1]);
    expect(ids(filtrarTareas(tareas, con({ busqueda: 'lunes' })))).toEqual([2]);
    expect(ids(filtrarTareas(tareas, con({ busqueda: 'finanzas' })))).toEqual([3]);
    expect(ids(filtrarTareas(tareas, con({ busqueda: '   ' })))).toEqual([1, 2, 3]);
  });

  it('el usuario llega como texto desde un <select> y también filtra', () => {
    expect(ids(filtrarTareas(tareas, con({ usuarioId: '2' as unknown as number })))).toEqual([2, 3]);
  });

  it('no modifica el array de entrada', () => {
    const copia = [...tareas];
    filtrarTareas(tareas, con({ estado: EstadoTarea.COMPLETADA }));
    expect(tareas).toEqual(copia);
  });

  // Ejercicios 2 y 3: un filtro sin resultados no debe «pegarse». Como cada llamada parte de la lista
  // completa, el resultado solo depende de los filtros actuales, no de los anteriores.
  describe('sin estado previo: Canceladas → Todos (Ejercicio 2)', () => {
    it('tras filtrar por un estado sin tareas, «Todos» devuelve todas', () => {
      expect(filtrarTareas(tareas, con({ estado: EstadoTarea.CANCELADA }))).toEqual([]);
      expect(ids(filtrarTareas(tareas, con({ estado: '' })))).toEqual([1, 2, 3]);
    });

    it('funciona desde cualquier estado previo', () => {
      for (const previo of Object.values(EstadoTarea)) {
        filtrarTareas(tareas, con({ estado: previo }));
        expect(ids(filtrarTareas(tareas, con({ estado: '' })))).toEqual([1, 2, 3]);
      }
    });
  });

  describe('prioridad y usuario (Ejercicio 3)', () => {
    it('prioridad sin resultados → otra con datos', () => {
      expect(filtrarTareas(tareas, con({ prioridad: PrioridadTarea.URGENTE }))).toEqual([]);
      expect(ids(filtrarTareas(tareas, con({ prioridad: PrioridadTarea.BAJA })))).toEqual([1]);
      expect(ids(filtrarTareas(tareas, con({ prioridad: '' })))).toEqual([1, 2, 3]);
    });

    it('usuario sin resultados → otro con datos → Todos', () => {
      expect(filtrarTareas(tareas, con({ usuarioId: 99 }))).toEqual([]);
      expect(ids(filtrarTareas(tareas, con({ usuarioId: 1 })))).toEqual([1]);
      expect(ids(filtrarTareas(tareas, con({ usuarioId: '' })))).toEqual([1, 2, 3]);
    });
  });
});
