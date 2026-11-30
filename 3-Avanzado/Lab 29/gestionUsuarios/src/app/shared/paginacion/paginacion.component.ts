import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/**
 * Paginación reutilizable: botones Anterior/Siguiente y un botón por página. No guarda la página: la recibe
 * y avisa con `cambiar` de la que se elige, para que el padre decida (así un filtro puede volver a la primera).
 */
@Component({
  selector: 'app-paginacion',
  templateUrl: './paginacion.component.html',
  styleUrl: './paginacion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Paginacion {
  /** Página actual (empieza en 1). */
  readonly pagina = input.required<number>();
  readonly totalPaginas = input.required<number>();
  readonly cambiar = output<number>();

  protected readonly paginas = computed(() => Array.from({ length: this.totalPaginas() }, (_, i) => i + 1));
}
