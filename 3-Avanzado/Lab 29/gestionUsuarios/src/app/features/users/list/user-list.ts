import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, map, tap } from 'rxjs';
import { UserInterface } from '../../../interfaces/user';
import { FilterUsersPipe, SearchField } from '../../../pipes/filter-users-pipe';
import { UserActions } from '../../../services/user-actions';
import { User } from '../../../services/user';
import { UserCard } from './user-card/user-card';

@Component({
  selector: 'app-user-list',
  imports: [ReactiveFormsModule, RouterLink, UserCard],
  templateUrl: './user-list.html',
  styleUrl: './user-list.scss',
})
export class UserList implements OnInit {
  private readonly userService = inject(User);
  private readonly actions = inject(UserActions);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  // El pipe de filtrado se usa también desde TypeScript para poder paginar el resultado filtrado.
  private readonly filterPipe = new FilterUsersPipe();

  protected readonly pageSize = 5;
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  private readonly requestedPage = signal(1);

  // Formulario reactivo de la búsqueda: texto + campo por el que se busca.
  protected readonly filterForm = inject(FormBuilder).nonNullable.group({
    search: '',
    field: 'all' as SearchField,
  });
  // Filtro "aplicado": lo que escribe el usuario llega 300 ms después de dejar de teclear y solo si
  // ha cambiado de verdad. `toSignal` se desuscribe solo al destruir el componente.
  private readonly filter = toSignal(
    this.filterForm.valueChanges.pipe(
      map(() => this.filterForm.getRawValue()),
      debounceTime(300),
      distinctUntilChanged((a, b) => a.search === b.search && a.field === b.field),
      tap(() => this.requestedPage.set(1)), // al cambiar el filtro se vuelve a la primera página
    ),
    { initialValue: this.filterForm.getRawValue() },
  );

  protected readonly filtered = computed(() =>
    this.filterPipe.transform(this.userService.users(), this.filter().search, this.filter().field),
  );
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filtered().length / this.pageSize)),
  );
  // Se acota al rango válido: si se borra el último usuario de la última página, retrocede sola.
  protected readonly page = computed(() => Math.min(this.requestedPage(), this.totalPages()));
  protected readonly pageItems = computed<UserInterface[]>(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });
  protected readonly pages = computed(() =>
    Array.from({ length: this.totalPages() }, (_, i) => i + 1),
  );

  constructor() {
    // `effect` es para efectos secundarios fuera de la plantilla (aquí, el título de la pestaña). Lo que se
    // calcula para mostrar en pantalla (filtro, páginas) sigue siendo `computed`. `onCleanup` devuelve el
    // título anterior antes de cada reejecución y al salir de la lista.
    effect((onCleanup) => {
      const previous = this.title.getTitle();
      this.title.setTitle(this.loading() ? 'Usuarios' : `Usuarios (${this.filtered().length})`);
      onCleanup(() => this.title.setTitle(previous));
    });
  }

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.userService.getUsers().subscribe({
      next: () => this.loading.set(false),
      error: () => {
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }

  protected clearSearch(): void {
    this.filterForm.reset();
  }

  protected goTo(page: number): void {
    this.requestedPage.set(page);
  }

  protected onViewDetails(id: number): void {
    this.router.navigate(['/users', id]);
  }

  protected onDelete(user: UserInterface): void {
    // Avisa de las tareas que se borrarán con él, confirma, borra y notifica (véase UserActions).
    this.actions.remove(user).subscribe();
  }
}
