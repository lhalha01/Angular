import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ESTADOS_TAREA, PRIORIDADES_TAREA } from '../../../constants/app.constants';
import { EstadoTarea } from '../../../models/tarea.model';
import { aAppError } from '../../../services/app-error';
import { TareaService } from '../../../services/tarea.service';
import { TareaUtilitiesService } from '../../../services/tarea-utilities.service';

/** Cuántas tareas se listan como máximo; las demás están en el enlace «Ver todas». */
const MAX_VISIBLES = 5;

/**
 * Tareas de un usuario con sus estadísticas, para el detalle del usuario. Recibe el id como `input()` y un
 * `effect` vuelve a cargar las tareas cuando cambia. La lista se lee del signal de `TareaService`, así que se
 * actualiza sola si una tarea cambia desde cualquier otra pantalla.
 */
@Component({
  selector: 'app-tareas-usuario-list',
  imports: [RouterLink],
  templateUrl: './tareas-usuario-list.component.html',
  styleUrl: './tareas-usuario-list.component.scss',
})
export class TareasUsuarioList {
  private readonly tareaService = inject(TareaService);
  private readonly utilidades = inject(TareaUtilitiesService);

  /** Id del usuario cuyas tareas se muestran. */
  readonly usuarioId = input.required<number>();

  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly tareasUsuario = computed(() =>
    this.tareaService.tareasProcesadas().filter((t) => t.usuarioAsignadoId === this.usuarioId()),
  );
  protected readonly visibles = computed(() => this.tareasUsuario().slice(0, MAX_VISIBLES));
  protected readonly ocultas = computed(() => Math.max(0, this.tareasUsuario().length - MAX_VISIBLES));

  protected readonly tareasPendientes = computed(() => this.tareasUsuario().filter((t) => t.estado === EstadoTarea.PENDIENTE));
  protected readonly tareasCompletadas = computed(() => this.tareasUsuario().filter((t) => t.estado === EstadoTarea.COMPLETADA));
  protected readonly estadisticas = computed(() => this.utilidades.calcularEstadisticas(this.tareasUsuario()));

  protected readonly estados = ESTADOS_TAREA;
  protected readonly prioridades = PRIORIDADES_TAREA;

  constructor() {
    // Se vuelve a cargar cuando cambia el usuario. Solo `usuarioId` se rastrea: las escrituras en signals
    // de la carga (`cargando`, `error`) y el signal de tareas no deben relanzar el efecto.
    effect(() => {
      const id = this.usuarioId();
      untracked(() => this.cargar(id));
    });
  }

  protected cargar(id: number = this.usuarioId()): void {
    this.cargando.set(true);
    this.error.set(null);
    this.tareaService.obtenerTareasPorUsuario(id).subscribe({
      next: () => this.cargando.set(false),
      error: (e: unknown) => {
        this.cargando.set(false);
        this.error.set(aAppError(e).message);
      },
    });
  }
}
