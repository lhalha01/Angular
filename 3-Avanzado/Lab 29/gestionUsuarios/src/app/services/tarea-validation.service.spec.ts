import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { EstadoTarea } from '../models/tarea.model';
import { crearTarea } from '../testing/tarea-fixtures';
import { dateADia } from './tarea.mapper';
import { RETRASO_VALIDACION_MS, TareaValidationService, parsearEtiquetas } from './tarea-validation.service';

const hoy = () => dateADia(new Date());
const desdeHoy = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return dateADia(d);
};

describe('TareaValidationService', () => {
  let v: TareaValidationService;
  beforeEach(() => (v = TestBed.inject(TareaValidationService)));

  describe('validarFechaFutura (Ejercicio 1)', () => {
    it('una fecha pasada da el error `fechaPasada` con la fecha mínima', () => {
      expect(v.validarFechaFutura(new FormControl(desdeHoy(-1)))).toEqual({ fechaPasada: { minima: hoy() } });
    });

    it('hoy y el futuro son válidos', () => {
      expect(v.validarFechaFutura(new FormControl(hoy()))).toBeNull();
      expect(v.validarFechaFutura(new FormControl(desdeHoy(30)))).toBeNull();
    });

    it('vacía es válida: la fecha es opcional (Ejercicio 5)', () => {
      expect(v.validarFechaFutura(new FormControl(''))).toBeNull();
      expect(v.validarFechaFutura(new FormControl(null))).toBeNull();
    });

    it('una fecha que no existe (30 de febrero) es inválida', () => {
      expect(v.validarFechaFutura(new FormControl('2099-02-30'))).toEqual({ fechaInvalida: true });
    });

    it('el error queda en el propio control: el campo se marca como inválido (no «verde»)', () => {
      const control = new FormControl(desdeHoy(-3), v.validarFechaFutura);
      expect(control.invalid).toBeTrue();
      expect(control.errors?.['fechaPasada']).toBeDefined();
    });
  });

  describe('fechaFuturaSalvoOriginal', () => {
    it('no exige nada si la fecha es la original (editar una tarea ya vencida)', () => {
      const pasada = desdeHoy(-10);
      expect(v.fechaFuturaSalvoOriginal(() => pasada)(new FormControl(pasada))).toBeNull();
    });

    it('si se cambia a otra fecha pasada, sí da error', () => {
      expect(v.fechaFuturaSalvoOriginal(() => desdeHoy(-10))(new FormControl(desdeHoy(-5)))?.['fechaPasada']).toBeDefined();
    });

    it('al crear (original vacío) se comporta como validarFechaFutura', () => {
      expect(v.fechaFuturaSalvoOriginal(() => '')(new FormControl(desdeHoy(-1)))?.['fechaPasada']).toBeDefined();
      expect(v.fechaFuturaSalvoOriginal(() => '')(new FormControl(''))).toBeNull();
    });
  });

  describe('validarAsignacionUsuario', () => {
    it('acepta un id numérico positivo (número o texto)', () => {
      expect(v.validarAsignacionUsuario(new FormControl(3))).toBeNull();
      expect(v.validarAsignacionUsuario(new FormControl('3'))).toBeNull();
    });

    it('rechaza vacío, null, 0, negativos, decimales y texto', () => {
      for (const valor of ['', null, undefined, 0, -1, 1.5, 'abc']) {
        expect(v.validarAsignacionUsuario(new FormControl(valor))).toEqual({ usuarioNoAsignado: true });
      }
    });
  });

  describe('validadorEstadoCompletado', () => {
    const grupo = (estado: EstadoTarea, fechaCompletada: string) =>
      new FormGroup({ estado: new FormControl(estado), fechaCompletada: new FormControl(fechaCompletada) });

    it('completada sin fecha de finalización es inválida', () => {
      expect(v.validadorEstadoCompletado(grupo(EstadoTarea.COMPLETADA, ''))).toEqual({ fechaCompletadaRequerida: true });
    });

    it('completada con fecha, o cualquier otro estado sin fecha, es válida', () => {
      expect(v.validadorEstadoCompletado(grupo(EstadoTarea.COMPLETADA, hoy()))).toBeNull();
      expect(v.validadorEstadoCompletado(grupo(EstadoTarea.PENDIENTE, ''))).toBeNull();
    });
  });

  describe('validarEtiquetas / parsearEtiquetas', () => {
    it('separa por comas, recorta, descarta vacías y quita repetidas', () => {
      expect(parsearEtiquetas(' casa, Trabajo ,, casa , ')).toEqual(['casa', 'Trabajo']);
      expect(parsearEtiquetas(null)).toEqual([]);
    });

    it('rechaza etiquetas de más de 20 caracteres', () => {
      expect(v.validarEtiquetas(new FormControl('a'.repeat(21)))?.['etiquetaLarga']).toBeDefined();
      expect(v.validarEtiquetas(new FormControl('a'.repeat(20)))).toBeNull();
    });

    it('rechaza más de 20 etiquetas', () => {
      const muchas = Array.from({ length: 21 }, (_, i) => `e${i}`).join(',');
      expect(v.validarEtiquetas(new FormControl(muchas))?.['demasiadasEtiquetas']).toBeDefined();
    });
  });

  describe('tituloNoDuplicado (asíncrono)', () => {
    const tareas = [crearTarea({ id: 1, titulo: 'Comprar pan', usuarioAsignadoId: 1 })];

    function formulario(titulo: string, usuario: number | '', idEditado: number | null = null) {
      const titleControl = new FormControl(titulo, { asyncValidators: v.tituloNoDuplicado(() => tareas, () => idEditado) });
      const grupo = new FormGroup({ titulo: titleControl, usuarioAsignadoId: new FormControl(usuario) });
      return { grupo, titleControl };
    }

    it('detecta un título repetido del mismo usuario, sin distinguir mayúsculas ni espacios', fakeAsync(() => {
      const { titleControl } = formulario('  COMPRAR pan ', 1);
      titleControl.updateValueAndValidity();
      expect(titleControl.pending).toBeTrue();
      tick(RETRASO_VALIDACION_MS);
      expect(titleControl.errors).toEqual({ tituloDuplicado: true });
    }));

    it('el mismo título de otro usuario es válido', fakeAsync(() => {
      const { titleControl } = formulario('Comprar pan', 2);
      titleControl.updateValueAndValidity();
      tick(RETRASO_VALIDACION_MS);
      expect(titleControl.errors).toBeNull();
    }));

    it('al editar, la propia tarea no cuenta como duplicado', fakeAsync(() => {
      const { titleControl } = formulario('Comprar pan', 1, 1);
      titleControl.updateValueAndValidity();
      tick(RETRASO_VALIDACION_MS);
      expect(titleControl.errors).toBeNull();
    }));

    it('sin usuario elegido no comprueba nada (y no queda pendiente)', () => {
      const { titleControl } = formulario('Comprar pan', '');
      titleControl.updateValueAndValidity();
      expect(titleControl.pending).toBeFalse();
      expect(titleControl.errors).toBeNull();
    });
  });
});
