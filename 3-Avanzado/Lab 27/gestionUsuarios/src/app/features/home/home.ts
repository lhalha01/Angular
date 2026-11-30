import { Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { User } from '../../services/user';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <section class="card hero">
      <h1>Gestor de Usuarios</h1>
      <p>
        Práctica final de Angular básico: lista, consulta, crea, edita y elimina
        usuarios consumiendo una API mockeada con <code>HttpClient</code>.
      </p>
      @if (totalUsers() > 0) {
        <p class="stat">
          <strong>{{ totalUsers() }}</strong>
          {{ totalUsers() === 1 ? 'usuario registrado' : 'usuarios registrados' }}
        </p>
      }
      <div class="actions">
        <a class="btn btn-primary" routerLink="/users">Ver usuarios</a>
        <a class="btn btn-outline" routerLink="/users/add">Añadir usuario</a>
      </div>
    </section>
  `,
  styles: `
    .hero { text-align: center; }
    .stat { font-size: 1.1rem; }
    .actions { display: flex; gap: 0.75rem; justify-content: center; margin-top: 1.5rem; }
  `,
})
export class Home implements OnInit {
  private readonly userService = inject(User);

  /** Se deriva del signal del servicio: se actualiza solo cuando cambia la lista. */
  protected readonly totalUsers = computed(() => this.userService.users().length);

  ngOnInit(): void {
    // Solo dispara la carga (el servicio la guarda en su signal); si falla, la portada simplemente no muestra el total.
    this.userService.getUsers().subscribe({ error: () => undefined });
  }
}
