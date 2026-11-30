import { EstadoTarea, PrioridadTarea } from '../models/tarea.model';
import { crearTodo } from '../testing/tarea-fixtures';
import { dateADia, diaADate, tareaDesdeApi, tareaHaciaApi } from './tarea.mapper';

describe('tarea.mapper', () => {
  describe('días', () => {
    it('un día ISO se convierte en medianoche local (sin desplazarse por la zona horaria)', () => {
      const fecha = diaADate('2026-03-05')!;
      expect([fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), fecha.getHours()]).toEqual([2026, 2, 5, 0]);
    });

    it('ida y vuelta: dateADia(diaADate(x)) === x', () => {
      for (const dia of ['2026-01-01', '2026-12-31', '2028-02-29']) {
        expect(dateADia(diaADate(dia)!)).toBe(dia);
      }
    });

    it('un texto que no es un día devuelve undefined', () => {
      expect(diaADate('')).toBeUndefined();
      expect(diaADate(null)).toBeUndefined();
      expect(diaADate('05/03/2026')).toBeUndefined();
    });
  });

  describe('tareaDesdeApi', () => {
    it('traduce estado y prioridad al español', () => {
      const t = tareaDesdeApi(crearTodo({ status: 'in-progress', priority: 'urgent' }));
      expect(t.estado).toBe(EstadoTarea.EN_PROGRESO);
      expect(t.prioridad).toBe(PrioridadTarea.URGENTE);
    });

    it('convierte los nombres y las fechas', () => {
      const t = tareaDesdeApi(
        crearTodo({
          id: 7,
          userId: 3,
          title: 'Comprar pan',
          description: 'Integral',
          endDate: '2026-05-10',
          tags: ['casa'],
          status: 'completed',
          completed: true,
          completedDate: '2026-05-01',
        }),
      );
      expect(t.id).toBe(7);
      expect(t.titulo).toBe('Comprar pan');
      expect(t.descripcion).toBe('Integral');
      expect(t.usuarioAsignadoId).toBe(3);
      expect(t.etiquetas).toEqual(['casa']);
      expect(dateADia(t.fechaVencimiento!)).toBe('2026-05-10');
      expect(dateADia(t.fechaCompletada!)).toBe('2026-05-01');
      expect(t.fechaCreacion).toEqual(new Date('2026-01-01T10:00:00.000Z'));
    });

    it('sin fecha de vencimiento ni descripción, quedan sin definir', () => {
      const t = tareaDesdeApi(crearTodo());
      expect(t.fechaVencimiento).toBeUndefined();
      expect(t.descripcion).toBeUndefined();
      expect(t.fechaCompletada).toBeUndefined();
    });

    it('con la API pública (sin status ni priority) deduce el estado de `completed` y la prioridad es media', () => {
      const hecha = tareaDesdeApi({ id: 1, userId: 1, title: 'x', completed: true });
      const pendiente = tareaDesdeApi({ id: 2, userId: 1, title: 'y', completed: false });
      expect(hecha.estado).toBe(EstadoTarea.COMPLETADA);
      expect(pendiente.estado).toBe(EstadoTarea.PENDIENTE);
      expect(hecha.prioridad).toBe(PrioridadTarea.MEDIA);
    });

    it('no conserva la fecha de finalización si la tarea no está completada', () => {
      expect(tareaDesdeApi(crearTodo({ completedDate: '2026-05-01' })).fechaCompletada).toBeUndefined();
    });
  });

  describe('tareaHaciaApi', () => {
    it('traduce estado y prioridad al inglés del backend', () => {
      expect(tareaHaciaApi({ estado: EstadoTarea.CANCELADA, prioridad: PrioridadTarea.ALTA })).toEqual({
        status: 'cancelled',
        priority: 'high',
      });
    });

    it('solo incluye lo que se le pasa (sirve para PATCH)', () => {
      expect(tareaHaciaApi({ titulo: 'Nuevo' })).toEqual({ title: 'Nuevo' });
    });

    it('una fecha de vencimiento indicada pero vacía se envía como null para poder borrarla', () => {
      expect(tareaHaciaApi({ fechaVencimiento: undefined })).toEqual({ endDate: null });
      expect(tareaHaciaApi({ fechaVencimiento: diaADate('2026-06-01') })).toEqual({ endDate: '2026-06-01' });
    });

    it('una descripción en blanco se envía como null', () => {
      expect(tareaHaciaApi({ descripcion: '   ' })).toEqual({ description: null });
    });

    it('asigna usuario y etiquetas', () => {
      expect(tareaHaciaApi({ usuarioAsignadoId: 4, etiquetas: ['a', 'b'] })).toEqual({ userId: 4, tags: ['a', 'b'] });
    });
  });
});
