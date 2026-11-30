import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap, tap } from 'rxjs';
import { ESTADOS_TAREA, PRIORIDADES_TAREA } from '../../../constants/app.constants';
import { UserInterface } from '../../../interfaces/user';
import { Tarea } from '../../../models/tarea.model';
import { aAppError } from '../../../services/app-error';
import { Notifier } from '../../../services/notification';
import { TareaUtilitiesService } from '../../../services/tarea-utilities.service';
import { TareaService } from '../../../services/tarea.service';
import { User } from '../../../services/user';

/** Vista de solo lectura de una tarea, con la tarjeta del usuario asignado. */
@Component({
  selector: 'app-detalle-tarea',
  imports: [DatePipe, RouterLink],
  templateUrl: './detalle-tarea.component.html',
  styleUrl: './detalle-tarea.component.scss',
})
export class DetalleTarea {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tareaService = inject(TareaService);
  private readonly usuarioService = inject(User);
  private readonly utilidades = inject(TareaUtilitiesService);
  private readonly notifier = inject(Notifier);

  protected readonly cargando = signal(true);
  protected readonly tarea = signal<Tarea | undefined>(undefined);
  protected readonly usuario = signal<UserInterface | undefined>(undefined);

  protected readonly estado = computed(() => {
    const t = this.tarea();
    return t ? ESTADOS_TAREA[t.estado] : undefined;
  });
  protected readonly prioridad = computed(() => {
    const t = this.tarea();
    return t ? PRIORIDADES_TAREA[t.prioridad] : undefined;
  });
  protected readonly estaVencida = computed(() => {
    const t = this.tarea();
    return !!t && this.utilidades.esTareaVencida(t);
  });
  protected readonly esUrgente = computed(() => {
    const t = this.tarea();
    return !!t && this.utilidades.esTareaUrgente(t);
  });
  protected readonly diasRestantes = computed(() => {
    const fecha = this.tarea()?.fechaVencimiento;
    return fecha ? this.utilidades.calcularDiasRestantes(fecha) : null;
  });

  constructor() {
    // Se lee el observable de la ruta (no el `snapshot`): si el componente se reutiliza con otro `:id`, se recarga.
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        tap(() => this.cargando.set(true)),
        switchMap((id) => {
          if (!Number.isInteger(id) || id < 1) {
            this.notifier.show('El identificador de la tarea no es válido', 'error');
            this.router.navigate(['/tareas']);
            return of(null);
          }
          return this.tareaService.obtenerTarea(id).pipe(
            switchMap((tarea) =>
              tarea
                ? this.usuarioService
                    .getUser(tarea.usuarioAsignadoId)
                    .pipe(map((usuario) => ({ tarea, usuario })))
                : of({ tarea: undefined, usuario: undefined }),
            ),
            catchError((e: unknown) => {
              this.notifier.show(`No se pudo cargar la tarea: ${aAppError(e).message}`, 'error');
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((resultado) => {
        this.tarea.set(resultado?.tarea);
        this.usuario.set(resultado?.usuario);
        this.cargando.set(false);
      });
  }

  protected eliminar(tarea: Tarea): void {
    if (!window.confirm(`¿Eliminar la tarea «${tarea.titulo}»?\n\nEsta acción no se puede deshacer.`)) {
      return;
    }
    this.tareaService.eliminarTarea(tarea.id).subscribe({
      next: () => {
        this.notifier.show(`Tarea «${tarea.titulo}» eliminada`);
        this.router.navigate(['/tareas']);
      },
      error: (e: unknown) => this.notifier.show(`No se pudo eliminar la tarea: ${aAppError(e).message}`, 'error'),
    });
  }
}
