import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ESTADOS_TAREA, PRIORIDADES_TAREA } from '../../../../constants/app.constants';
import { Tarea } from '../../../../models/tarea.model';
import { TareaUtilitiesService } from '../../../../services/tarea-utilities.service';

/** Tarjeta de una tarea en la lista. Es presentacional: no llama a ningún servicio de datos, avisa con eventos. */
@Component({
  selector: 'app-tarea-card',
  imports: [DatePipe, RouterLink],
  templateUrl: './tarea-card.component.html',
  styleUrl: './tarea-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TareaCard {
  private readonly utilidades = inject(TareaUtilitiesService);

  readonly tarea = input.required<Tarea>();
  /** Nombre completo del usuario asignado (vacío si aún no se conoce). */
  readonly nombreUsuario = input('');

  /** Emiten el id de la tarea. */
  readonly ver = output<number>();
  readonly editar = output<number>();
  readonly eliminar = output<number>();

  protected readonly estado = computed(() => ESTADOS_TAREA[this.tarea().estado]);
  protected readonly prioridad = computed(() => PRIORIDADES_TAREA[this.tarea().prioridad]);
  protected readonly vencida = computed(() => this.utilidades.esTareaVencida(this.tarea()));
  protected readonly porVencer = computed(() => this.utilidades.estaPorVencer(this.tarea()));
  protected readonly activa = computed(() => this.utilidades.esActiva(this.tarea()));
  protected readonly diasRestantes = computed(() => {
    const fecha = this.tarea().fechaVencimiento;
    return fecha ? this.utilidades.calcularDiasRestantes(fecha) : null;
  });
}
