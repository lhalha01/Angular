import { TestBed } from '@angular/core/testing';
import { EstadoTarea, PrioridadTarea } from '../models/tarea.model';
import { crearTarea, dia } from '../testing/tarea-fixtures';
import { TareaUtilitiesService } from './tarea-utilities.service';

describe('TareaUtilitiesService', () => {
  let util: TareaUtilitiesService;
  beforeEach(() => (util = TestBed.inject(TareaUtilitiesService)));

  describe('esTareaVencida', () => {
    it('una tarea activa con la fecha pasada está vencida', () => {
      expect(util.esTareaVencida(crearTarea({ fechaVencimiento: dia(-1) }))).toBeTrue();
    });

    it('una que vence hoy todavía no está vencida', () => {
      expect(util.esTareaVencida(crearTarea({ fechaVencimiento: dia(0) }))).toBeFalse();
    });

    it('una sin fecha nunca está vencida', () => {
      expect(util.esTareaVencida(crearTarea())).toBeFalse();
    });

    it('una completada o cancelada no está vencida aunque la fecha pasara', () => {
      for (const estado of [EstadoTarea.COMPLETADA, EstadoTarea.CANCELADA]) {
        expect(util.esTareaVencida(crearTarea({ estado, fechaVencimiento: dia(-5) }))).toBeFalse();
      }
    });
  });

  describe('esTareaUrgente', () => {
    it('solo si la prioridad es urgente y sigue activa', () => {
      expect(util.esTareaUrgente(crearTarea({ prioridad: PrioridadTarea.URGENTE }))).toBeTrue();
      expect(util.esTareaUrgente(crearTarea({ prioridad: PrioridadTarea.ALTA }))).toBeFalse();
      expect(
        util.esTareaUrgente(crearTarea({ prioridad: PrioridadTarea.URGENTE, estado: EstadoTarea.COMPLETADA })),
      ).toBeFalse();
    });
  });

  describe('calcularDiasRestantes / estaPorVencer', () => {
    it('cuenta días naturales: hoy 0, mañana 1, ayer -1', () => {
      expect(util.calcularDiasRestantes(dia(0))).toBe(0);
      expect(util.calcularDiasRestantes(dia(1))).toBe(1);
      expect(util.calcularDiasRestantes(dia(-1))).toBe(-1);
      expect(util.calcularDiasRestantes(dia(10))).toBe(10);
    });

    it('no depende de la hora del día', () => {
      const casiMedianoche = new Date(dia(0).getTime() + 23 * 3_600_000 + 59 * 60_000);
      expect(util.calcularDiasRestantes(dia(1), casiMedianoche)).toBe(1);
    });

    it('está por vencer entre hoy y dentro de 2 días (y solo si está activa)', () => {
      expect(util.estaPorVencer(crearTarea({ fechaVencimiento: dia(0) }))).toBeTrue();
      expect(util.estaPorVencer(crearTarea({ fechaVencimiento: dia(2) }))).toBeTrue();
      expect(util.estaPorVencer(crearTarea({ fechaVencimiento: dia(3) }))).toBeFalse();
      expect(util.estaPorVencer(crearTarea({ fechaVencimiento: dia(-1) }))).toBeFalse();
      expect(util.estaPorVencer(crearTarea())).toBeFalse();
      expect(util.estaPorVencer(crearTarea({ fechaVencimiento: dia(1), estado: EstadoTarea.CANCELADA }))).toBeFalse();
    });
  });

  describe('información visual', () => {
    it('clase del estado, icono y color de la prioridad', () => {
      expect(util.obtenerClaseEstado(EstadoTarea.EN_PROGRESO)).toBe('estado-en-progreso');
      expect(util.obtenerIconoPrioridad(PrioridadTarea.URGENTE)).toBe('🔴');
      expect(util.obtenerColorPrioridad(PrioridadTarea.BAJA)).toBe('#28a745');
    });
  });

  describe('ordenarTareas', () => {
    it('ordena por vencimiento ascendente y deja las tareas sin fecha al final (Ejercicio 5)', () => {
      const sinFecha = crearTarea({ id: 1, prioridad: PrioridadTarea.URGENTE });
      const lejana = crearTarea({ id: 2, fechaVencimiento: dia(30) });
      const cercana = crearTarea({ id: 3, fechaVencimiento: dia(1) });
      expect(util.ordenarTareas([sinFecha, lejana, cercana]).map((t) => t.id)).toEqual([3, 2, 1]);
    });

    it('con la misma fecha, primero la de mayor prioridad', () => {
      const baja = crearTarea({ id: 1, fechaVencimiento: dia(1), prioridad: PrioridadTarea.BAJA });
      const urgente = crearTarea({ id: 2, fechaVencimiento: dia(1), prioridad: PrioridadTarea.URGENTE });
      const alta = crearTarea({ id: 3, fechaVencimiento: dia(1), prioridad: PrioridadTarea.ALTA });
      expect(util.ordenarTareas([baja, urgente, alta]).map((t) => t.id)).toEqual([2, 3, 1]);
    });

    it('con todo igual, la más reciente primero', () => {
      const vieja = crearTarea({ id: 1, fechaCreacion: new Date(2026, 0, 1) });
      const nueva = crearTarea({ id: 2, fechaCreacion: new Date(2026, 5, 1) });
      expect(util.ordenarTareas([vieja, nueva]).map((t) => t.id)).toEqual([2, 1]);
    });

    it('entre varias tareas sin fecha mantiene el orden por prioridad (Infinity - Infinity no rompe el orden)', () => {
      const a = crearTarea({ id: 1, prioridad: PrioridadTarea.BAJA });
      const b = crearTarea({ id: 2, prioridad: PrioridadTarea.ALTA });
      const c = crearTarea({ id: 3, prioridad: PrioridadTarea.MEDIA });
      expect(util.ordenarTareas([a, b, c]).map((t) => t.id)).toEqual([2, 3, 1]);
    });

    it('no modifica el array original', () => {
      const original = [crearTarea({ id: 1 }), crearTarea({ id: 2, fechaVencimiento: dia(1) })];
      util.ordenarTareas(original);
      expect(original.map((t) => t.id)).toEqual([1, 2]);
    });
  });

  describe('calcularEstadisticas', () => {
    it('cuenta por estado, vencidas y tasa de completud', () => {
      const e = util.calcularEstadisticas([
        crearTarea({ id: 1, estado: EstadoTarea.PENDIENTE, fechaVencimiento: dia(-2) }),
        crearTarea({ id: 2, estado: EstadoTarea.EN_PROGRESO }),
        crearTarea({ id: 3, estado: EstadoTarea.COMPLETADA, fechaVencimiento: dia(-2) }),
        crearTarea({ id: 4, estado: EstadoTarea.COMPLETADA }),
        crearTarea({ id: 5, estado: EstadoTarea.CANCELADA }),
      ]);
      expect(e).toEqual({ total: 5, pendientes: 1, enProgreso: 1, completadas: 2, canceladas: 1, vencidas: 1, tasaCompletud: 40 });
    });

    it('sin tareas, todo es 0 (sin dividir entre cero)', () => {
      expect(util.calcularEstadisticas([]).tasaCompletud).toBe(0);
    });

    it('la tasa se redondea', () => {
      const tareas = [
        crearTarea({ id: 1, estado: EstadoTarea.COMPLETADA }),
        crearTarea({ id: 2 }),
        crearTarea({ id: 3 }),
      ];
      expect(util.calcularEstadisticas(tareas).tasaCompletud).toBe(33);
    });
  });
});
