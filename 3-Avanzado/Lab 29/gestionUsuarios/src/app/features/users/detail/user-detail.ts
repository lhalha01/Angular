import { DatePipe, UpperCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ROLES, Role, UserInterface } from '../../../interfaces/user';
import { FullNamePipe } from '../../../pipes/full-name-pipe';
import { Notifier } from '../../../services/notification';
import { User } from '../../../services/user';
import { UserActions } from '../../../services/user-actions';
import { TareasUsuarioList } from '../../tareas/tareas-usuario/tareas-usuario-list.component';

@Component({
  selector: 'app-user-detail',
  imports: [RouterLink, DatePipe, UpperCasePipe, FullNamePipe, ReactiveFormsModule, TareasUsuarioList],
  template: `
    <a class="back" routerLink="/users">← Volver a la lista</a>

    @if (loading()) {
      <p class="status">Cargando usuario…</p>
    } @else if (user(); as u) {
      <article class="card detail">
        <img class="avatar" [src]="u.avatar" [alt]="'Avatar de ' + u.firstName + ' ' + u.lastName" width="128" height="128" />
        <div class="data">
          <h1>{{ u | fullName }}</h1>
          <dl>
            <dt>ID</dt><dd>{{ u.id }}</dd>
            <dt>Nombre</dt><dd>{{ u.firstName | uppercase }}</dd>
            <dt>Apellidos</dt><dd>{{ u.lastName | uppercase }}</dd>
            <dt>Email</dt><dd>{{ u.email }}</dd>
            <dt>Rol</dt><dd class="role">{{ u.role ?? '—' }}</dd>
            <dt>Teléfono</dt><dd>{{ u.phone || '—' }}</dd>
            <dt>Ciudad</dt><dd>{{ u.city || '—' }}</dd>
            <dt>Empresa</dt><dd>{{ u.company || '—' }}</dd>
            <dt>Web</dt><dd>{{ u.website || '—' }}</dd>
            <dt>Fecha de alta</dt><dd>{{ u.createdAt | date: 'longDate' }}</dd>
          </dl>
          <div class="actions">
            <button type="button" class="btn btn-outline" (click)="openAssignRole()">Asignar rol</button>
            <a class="btn btn-primary" [routerLink]="['/users', u.id, 'edit']">Editar</a>
            <button type="button" class="btn btn-danger" (click)="onDelete(u)">Eliminar</button>
          </div>
        </div>
      </article>

      <app-tareas-usuario-list [usuarioId]="u.id" />

      @if (roleModalOpen()) {
        <div class="overlay" (click)="closeAssignRole()" (keydown.escape)="closeAssignRole()">
          <form
            class="card modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-title"
            (click)="$event.stopPropagation()"
            (submit)="$event.preventDefault(); submitAssignRole()"
            novalidate
          >
            <h2 id="role-title">Asignar rol a {{ u | fullName }}</h2>
            <label for="role">Rol *</label>
            <select id="role" [formControl]="roleControl">
              <option value="" disabled>Selecciona un rol…</option>
              @for (r of roles; track r) {
                <option [value]="r">{{ r }}</option>
              }
            </select>
            @if (roleControl.invalid && roleControl.touched) {
              <small class="error">El rol es obligatorio.</small>
            }
            <div class="modal-actions">
              <button type="button" class="btn btn-outline" (click)="closeAssignRole()">Cancelar</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving()">Confirmar</button>
            </div>
          </form>
        </div>
      }
    } @else {
      <p class="status">El usuario solicitado no existe.</p>
    }
  `,
  styles: `
    .back { display: inline-block; margin-bottom: 1rem; }
    .status { padding: 2rem 0; text-align: center; color: var(--muted); }
    .detail { display: flex; gap: 1.5rem; align-items: flex-start; flex-wrap: wrap; }
    .avatar { border-radius: 50%; background: var(--border); }
    .data { flex: 1; min-width: 240px; }
    h1 { margin-top: 0; }
    dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.35rem 1rem; }
    dt { font-weight: 600; color: var(--muted); }
    dd { margin: 0; }
    .actions { display: flex; gap: 0.5rem; margin-top: 1.25rem; flex-wrap: wrap; }
    .role { text-transform: capitalize; }
    .overlay {
      position: fixed; inset: 0; z-index: 10;
      display: flex; align-items: center; justify-content: center;
      background: rgba(0, 0, 0, 0.45);
    }
    .modal { display: flex; flex-direction: column; gap: 0.5rem; width: min(26rem, 92vw); }
    .modal h2 { margin: 0 0 0.5rem; font-size: 1.15rem; }
    .modal label { font-weight: 600; }
    .modal select { padding: 0.6rem 0.8rem; border: 1px solid var(--border); border-radius: 8px; font-size: 1rem; text-transform: capitalize; }
    .modal select.ng-invalid.ng-touched { border-color: #dc3545; }
    .modal option { text-transform: capitalize; }
    .error { color: #dc3545; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.75rem; }
  `,
})
export class UserDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly userService = inject(User);
  private readonly actions = inject(UserActions);
  private readonly notifier = inject(Notifier);

  protected readonly roles = ROLES;
  protected readonly loading = signal(true);
  protected readonly user = signal<UserInterface | undefined>(undefined);
  protected readonly roleModalOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly roleControl = new FormControl<Role | ''>('', {
    nonNullable: true,
    validators: Validators.required,
  });

  ngOnInit(): void {
    // El id llega como parámetro de ruta (/users/:id).
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.userService.getUser(id).subscribe((user) => {
      this.user.set(user);
      this.loading.set(false);
    });
  }

  protected openAssignRole(): void {
    this.roleControl.reset(this.user()?.role ?? ''); // parte del rol actual, o vacío y sin tocar
    this.roleModalOpen.set(true);
  }

  protected closeAssignRole(): void {
    this.roleModalOpen.set(false);
  }

  protected submitAssignRole(): void {
    const user = this.user();
    const role = this.roleControl.value;
    if (!user || this.saving()) {
      return;
    }
    if (this.roleControl.invalid || role === '') {
      this.roleControl.markAsTouched();
      return;
    }
    this.saving.set(true);
    this.userService.assignRole(user.id, role).subscribe({
      next: (updated) => {
        this.user.set(updated);
        this.saving.set(false);
        this.closeAssignRole();
        this.notifier.show(`Rol «${role}» asignado a ${updated.firstName} ${updated.lastName}`);
      },
      error: () => {
        this.saving.set(false);
        this.notifier.show('No se pudo asignar el rol', 'error');
      },
    });
  }

  protected onDelete(user: UserInterface): void {
    // Avisa de las tareas que se borrarán con él, confirma, borra y notifica (véase UserActions).
    this.actions.remove(user).subscribe((deleted) => {
      if (deleted) {
        this.router.navigate(['/users']);
      }
    });
  }
}
