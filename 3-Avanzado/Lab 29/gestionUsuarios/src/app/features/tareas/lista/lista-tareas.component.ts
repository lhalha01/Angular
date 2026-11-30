import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, map, tap } from 'rxjs';
import {
  ESTADOS_TAREA,
  LISTA_ESTADOS,
  LISTA_PRIORIDADES,
  PRIORIDADES_TAREA,
  TAREAS_POR_PAGINA,
} from '../../../constants/app.constants';
import { FILTROS_VACIOS, FiltrosTareas, Tarea } from '../../../models/tarea.model';
import { Notifier } from '../../../services/notification';
import { aAppError } from '../../../services/app-error';
import { TareaService } from '../../../services/tarea.service';
import { User } from '../../../services/user';
import { Paginacion } from '../../../shared/paginacion/paginacion.component';
import { filtrarTareas } from '../filtros-tareas';
import { TareaCard } from './tarea-card/tarea-card.component';

/** Milisegundos que se espera tras el último cambio de un filtro antes de aplicarlo. */
export const DEBOUNCE_FILTROS_MS = 300;

const mismosFiltros = (a: FiltrosTareas, b: FiltrosTareas): boolean =>
  a.busqueda === b.busqueda && a.estado === b.estado && a.prioridad === b.prioridad && a.usuarioId === b.usuarioId;

/**
 * Lista de tareas con búsqueda, filtros por estado, prioridad y usuario, paginación y borrado con confirmación.
 * Filtra siempre sobre la lista completa que guarda `TareaService` (no sobre el resultado del filtro anterior).
 */
@Component({
  selector: 'app-lista-tareas',
  imports: [ReactiveFormsModule, RouterLink, TareaCard, Paginacion],
  templateUrl: './lista-tareas.component.html',
  styleUrl: './lista-tareas.component.scss',
})
export class ListaTareas implements OnInit {
  private readonly tareaService = inject(TareaService);
  private readonly usuarioService = inject(User);
  private readonly notifier = inject(Notifier);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly estados = LISTA_ESTADOS.map((valor) => ({ valor, ...ESTADOS_TAREA[valor] }));
  protected readonly prioridades = LISTA_PRIORIDADES.map((valor) => ({ valor, ...PRIORIDADES_TAREA[valor] }));
  protected readonly usuarios = this.usuarioService.users;

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  private readonly paginaPedida = signal(1);

  // `/tareas?usuario=3` (el enlace «Ver todas» del detalle de usuario) abre la lista ya filtrada por ese usuario.
  private readonly usuarioInicial = Number(this.route.snapshot.queryParamMap.get('usuario'));

  protected readonly filtroForm = inject(FormBuilder).nonNullable.group({
    busqueda: FILTROS_VACIOS.busqueda,
    estado: FILTROS_VACIOS.estado,
    prioridad: FILTROS_VACIOS.prioridad,
    usuarioId: (this.usuarioInicial > 0 ? this.usuarioInicial : FILTROS_VACIOS.usuarioId) as number | '',
  });

  // Filtros «aplicados»: llegan 300 ms después del último cambio y solo si cambian de verdad. Al cambiar
  // cualquiera se vuelve a la primera página. `toSignal` se desuscribe solo al destruir el componente.
  protected readonly filtros = toSignal(
    this.filtroForm.valueChanges.pipe(
      map(() => this.filtroForm.getRawValue() as FiltrosTareas),
      debounceTime(DEBOUNCE_FILTROS_MS),
      distinctUntilChanged(mismosFiltros),
      tap(() => this.paginaPedida.set(1)),
    ),
    { initialValue: this.filtroForm.getRawValue() as FiltrosTareas },
  );

  protected readonly filtradas = computed(() => filtrarTareas(this.tareaService.tareasProcesadas(), this.filtros()));
  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtradas().length / TAREAS_POR_PAGINA)));
  // Se acota al rango válido: si se borra la última tarea de la última página, retrocede sola.
  protected readonly pagina = computed(() => Math.min(this.paginaPedida(), this.totalPaginas()));
  protected readonly tareasPagina = computed(() => {
    const inicio = (this.pagina() - 1) * TAREAS_POR_PAGINA;
    return this.filtradas().slice(inicio, inicio + TAREAS_POR_PAGINA);
  });
  protected readonly hayFiltros = computed(() => !mismosFiltros(this.filtros(), FILTROS_VACIOS));

  private readonly nombres = computed(
    () => new Map(this.usuarios().map((u) => [u.id, `${u.firstName} ${u.lastName}`.trim()])),
  );

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.loading.set(true);
    this.error.set(null);
    // Los nombres de los usuarios son un complemento: si fallan, las tarjetas muestran «Usuario N».
    this.usuarioService.getUsers().subscribe({ error: () => undefined });
    this.tareaService.obtenerTareas().subscribe({
      next: () => this.loading.set(false),
      error: (e: unknown) => {
        this.loading.set(false);
        this.error.set(aAppError(e).message);
      },
    });
  }

  protected nombreDe(tarea: Tarea): string {
    return this.nombres().get(tarea.usuarioAsignadoId) ?? '';
  }

  protected limpiarFiltros(): void {
    this.filtroForm.reset(FILTROS_VACIOS); // no `reset()` a secas: volvería al usuario inicial de `?usuario=`
  }

  protected irA(pagina: number): void {
    this.paginaPedida.set(pagina);
  }

  protected ver(id: number): void {
    this.router.navigate(['/tareas', 'detalle', id]);
  }

  protected editar(id: number): void {
    this.router.navigate(['/tareas', 'formulario', id]);
  }

  protected eliminar(id: number): void {
    const tarea = this.tareaService.tareas().find((t) => t.id === id);
    if (!tarea || !window.confirm(`¿Eliminar la tarea «${tarea.titulo}»?\n\nEsta acción no se puede deshacer.`)) {
      return;
    }
    this.tareaService.eliminarTarea(id).subscribe({
      next: () => this.notifier.show(`Tarea «${tarea.titulo}» eliminada`),
      error: (e: unknown) => this.notifier.show(`No se pudo eliminar la tarea: ${aAppError(e).message}`, 'error'),
    });
  }
}
