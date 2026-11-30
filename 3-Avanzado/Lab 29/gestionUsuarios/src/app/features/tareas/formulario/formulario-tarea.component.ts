import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { filter, map, startWith, switchMap, take } from 'rxjs';
import {
  DESCRIPCION_MAX,
  ESTADOS_TAREA,
  LISTA_ESTADOS,
  LISTA_PRIORIDADES,
  PRIORIDADES_TAREA,
  TITULO_MAX,
  TITULO_MIN,
} from '../../../constants/app.constants';
import { EstadoTarea, NuevaTarea, PrioridadTarea, Tarea } from '../../../models/tarea.model';
import { aAppError } from '../../../services/app-error';
import { Notifier } from '../../../services/notification';
import { TareaService } from '../../../services/tarea.service';
import { dateADia, diaADate } from '../../../services/tarea.mapper';
import { TareaValidationService, parsearEtiquetas } from '../../../services/tarea-validation.service';
import { User } from '../../../services/user';

/**
 * Formulario de alta y edición de tareas. El modo se deduce de la ruta: `/tareas/nuevo` crea y
 * `/tareas/formulario/:id` edita. El `id` se lee del **observable** `paramMap` (no de un `snapshot`): si Angular
 * reutiliza el componente al cambiar de `:id`, el formulario se vuelve a rellenar.
 */
@Component({
  selector: 'app-formulario-tarea',
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  templateUrl: './formulario-tarea.component.html',
  styleUrl: './formulario-tarea.component.scss',
})
export class FormularioTarea implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tareaService = inject(TareaService);
  private readonly usuarioService = inject(User);
  private readonly validacion = inject(TareaValidationService);
  private readonly notifier = inject(Notifier);

  protected readonly estados = LISTA_ESTADOS.map((valor) => ({ valor, ...ESTADOS_TAREA[valor] }));
  protected readonly prioridades = LISTA_PRIORIDADES.map((valor) => ({ valor, ...PRIORIDADES_TAREA[valor] }));
  protected readonly usuarios = this.usuarioService.users;
  protected readonly tituloMin = TITULO_MIN;
  protected readonly tituloMax = TITULO_MAX;
  protected readonly descripcionMax = DESCRIPCION_MAX;

  /** `null` al crear; el id de la tarea al editar. */
  protected readonly idEditado = signal<number | null>(null);
  protected readonly editando = computed(() => this.idEditado() !== null);
  protected readonly cargando = signal(false);
  protected readonly guardando = signal(false);

  /** Fecha de vencimiento con la que se cargó la tarea: si no se toca, no se exige que sea futura. */
  private fechaOriginal = '';

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      titulo: [
        '',
        {
          validators: [Validators.required, Validators.minLength(TITULO_MIN), Validators.maxLength(TITULO_MAX)],
          asyncValidators: [
            this.validacion.tituloNoDuplicado(
              () => this.tareaService.tareas(),
              () => this.idEditado(),
            ),
          ],
        },
      ],
      descripcion: ['', Validators.maxLength(DESCRIPCION_MAX)],
      estado: [EstadoTarea.PENDIENTE as EstadoTarea],
      prioridad: [PrioridadTarea.MEDIA as PrioridadTarea],
      // Opcional (Ejercicio 5): sin `Validators.required`. Si se rellena, no puede ser anterior a hoy (Ejercicio 1).
      fechaVencimiento: ['', this.validacion.fechaFuturaSalvoOriginal(() => this.fechaOriginal)],
      fechaCompletada: [''],
      usuarioAsignadoId: ['' as number | '', this.validacion.validarAsignacionUsuario],
      etiquetas: ['', this.validacion.validarEtiquetas],
    },
    { validators: [this.validacion.validadorEstadoCompletado] },
  );

  /** Valores del formulario para la vista previa en tiempo real. */
  private readonly valores = toSignal(
    this.form.valueChanges.pipe(
      startWith(null),
      map(() => this.form.getRawValue()),
    ),
    { initialValue: this.form.getRawValue() },
  );
  protected readonly vistaPrevia = computed(() => {
    const v = this.valores();
    return {
      estado: ESTADOS_TAREA[v.estado],
      prioridad: PRIORIDADES_TAREA[v.prioridad],
      titulo: v.titulo.trim(),
      vencimiento: diaADate(v.fechaVencimiento),
      etiquetas: parsearEtiquetas(v.etiquetas),
    };
  });
  protected readonly esCompletada = computed(() => this.valores().estado === EstadoTarea.COMPLETADA);

  ngOnInit(): void {
    this.usuarioService.getUsers().subscribe({ error: () => undefined });

    // Al marcar «completada» se propone la fecha de hoy; al dejar de estarlo se borra.
    this.form.controls.estado.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((estado) => {
      const fecha = this.form.controls.fechaCompletada;
      if (estado === EstadoTarea.COMPLETADA && !fecha.value) {
        fecha.setValue(dateADia(new Date()));
      } else if (estado !== EstadoTarea.COMPLETADA && fecha.value) {
        fecha.setValue('');
      }
    });

    // Un título repetido depende también del usuario: al cambiarlo hay que volver a comprobarlo.
    this.form.controls.usuarioAsignadoId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.form.controls.titulo.updateValueAndValidity());

    this.route.paramMap
      .pipe(
        map((params) => params.get('id')),
        switchMap((idTexto) => {
          if (idTexto === null) {
            this.idEditado.set(null);
            this.fechaOriginal = '';
            this.form.reset(this.valoresIniciales());
            this.tareaService.obtenerTareas().subscribe({ error: () => undefined }); // para detectar duplicados
            return [];
          }
          const id = Number(idTexto);
          if (!Number.isInteger(id) || id < 1) {
            this.notifier.show('El identificador de la tarea no es válido', 'error');
            this.router.navigate(['/tareas']);
            return [];
          }
          this.idEditado.set(id);
          this.cargando.set(true);
          return this.tareaService.obtenerTareas().pipe(map((lista) => ({ id, tarea: lista.find((t) => t.id === id) })));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ id, tarea }) => {
          this.cargando.set(false);
          if (!tarea) {
            this.notifier.show(`La tarea ${id} no existe`, 'error');
            this.router.navigate(['/tareas']);
            return;
          }
          this.rellenar(tarea);
        },
        error: (e: unknown) => {
          this.cargando.set(false);
          this.notifier.show(`No se pudo cargar la tarea: ${aAppError(e).message}`, 'error');
          this.router.navigate(['/tareas']);
        },
      });
  }

  private valoresIniciales() {
    return {
      titulo: '',
      descripcion: '',
      estado: EstadoTarea.PENDIENTE,
      prioridad: PrioridadTarea.MEDIA,
      fechaVencimiento: '',
      fechaCompletada: '',
      usuarioAsignadoId: '' as number | '',
      etiquetas: '',
    };
  }

  private rellenar(tarea: Tarea): void {
    this.fechaOriginal = tarea.fechaVencimiento ? dateADia(tarea.fechaVencimiento) : '';
    this.form.reset({
      titulo: tarea.titulo,
      descripcion: tarea.descripcion ?? '',
      estado: tarea.estado,
      prioridad: tarea.prioridad,
      fechaVencimiento: this.fechaOriginal,
      fechaCompletada: tarea.fechaCompletada ? dateADia(tarea.fechaCompletada) : '',
      usuarioAsignadoId: tarea.usuarioAsignadoId,
      etiquetas: (tarea.etiquetas ?? []).join(', '),
    });
  }

  /** Mensaje de error de un campo, o `null` si no hay que mostrarlo (sin errores o sin tocar). */
  protected error(control: AbstractControl): string | null {
    if (!control.errors || !(control.touched || control.dirty)) {
      return null;
    }
    const e = control.errors;
    if (e['required']) return 'Este campo es obligatorio.';
    if (e['minlength']) return `Escribe al menos ${e['minlength'].requiredLength} caracteres.`;
    if (e['maxlength']) return `No puede superar los ${e['maxlength'].requiredLength} caracteres.`;
    if (e['tituloDuplicado']) return 'Este usuario ya tiene una tarea con ese título.';
    if (e['fechaInvalida']) return 'La fecha no es válida.';
    if (e['fechaPasada']) {
      const [anio, mes, dia] = (e['fechaPasada'].minima as string).split('-');
      return `La fecha de vencimiento no puede ser anterior a hoy (${dia}/${mes}/${anio}).`;
    }
    if (e['usuarioNoAsignado']) return 'Elige el usuario al que se asigna la tarea.';
    if (e['demasiadasEtiquetas']) return `Como máximo ${e['demasiadasEtiquetas'].maximo} etiquetas.`;
    if (e['etiquetaLarga']) return `Cada etiqueta puede tener como máximo ${e['etiquetaLarga'].maximo} caracteres.`;
    return null;
  }

  protected guardar(): void {
    if (this.guardando()) {
      return;
    }
    this.form.markAllAsTouched();
    if (this.form.pending) {
      // El validador asíncrono del título aún no ha respondido: se espera y se reintenta.
      this.form.statusChanges
        .pipe(
          filter((estado) => estado !== 'PENDING'),
          take(1),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe(() => this.guardar());
      return;
    }
    if (this.form.invalid) {
      return;
    }

    const v = this.form.getRawValue();
    const datos: NuevaTarea = {
      titulo: v.titulo.trim(),
      descripcion: v.descripcion.trim(),
      estado: v.estado,
      prioridad: v.prioridad,
      fechaVencimiento: diaADate(v.fechaVencimiento),
      fechaCompletada: v.estado === EstadoTarea.COMPLETADA ? diaADate(v.fechaCompletada) : undefined,
      usuarioAsignadoId: Number(v.usuarioAsignadoId),
      etiquetas: parsearEtiquetas(v.etiquetas),
    };
    const id = this.idEditado();

    this.guardando.set(true);
    const peticion = id === null ? this.tareaService.agregarTarea(datos) : this.tareaService.actualizarTarea(id, datos);
    peticion.subscribe({
      next: (tarea) => {
        this.guardando.set(false);
        this.notifier.show(id === null ? `Tarea «${tarea.titulo}» creada` : `Tarea «${tarea.titulo}» actualizada`);
        this.router.navigate(['/tareas']);
      },
      error: (e: unknown) => {
        this.guardando.set(false);
        this.notifier.show(`No se pudo guardar la tarea: ${aAppError(e).message}`, 'error');
      },
    });
  }
}
