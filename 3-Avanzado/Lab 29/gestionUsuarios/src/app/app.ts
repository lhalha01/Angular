import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { environment } from '../environments/environment';
import { Toast } from './shared/toast/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Toast],
  template: `
    <header class="app-header">
      <div class="container header-content">
        <a class="brand" routerLink="/">Gestor de Usuarios</a>
        <span class="source" [class.source-local]="persistente" role="status">
          Datos: {{ persistente ? 'Backend local (se guardan los cambios)' : 'JSONPlaceholder (los cambios no se guardan)' }}
        </span>
        <nav>
          <a routerLink="/users" routerLinkActive="active">Usuarios</a>
          <a routerLink="/users/add" routerLinkActive="active">Añadir usuario</a>
          <a routerLink="/tareas" routerLinkActive="active">Tareas</a>
          <a routerLink="/observables" routerLinkActive="active">Observables</a>
        </nav>
      </div>
    </header>

    <main class="container">
      <router-outlet />
    </main>

    <footer class="app-footer">
      <div class="container footer-grid">
        <p class="footer-marca">Gestión de usuarios · Angular avanzado · Lab 29</p>
        <nav class="footer-enlaces" aria-label="Pie de página">
          <a routerLink="/users">Usuarios</a>
          <a routerLink="/tareas">Tareas</a>
          <a routerLink="/observables">Observables</a>
        </nav>
        <p class="footer-datos">{{ persistente ? 'Backend local' : 'JSONPlaceholder' }}</p>
      </div>
    </footer>

    <app-toast />
  `,
  styleUrl: './app.scss',
})
export class App {
  /** Fuente de datos elegida al arrancar (`detectBackend`); no cambia hasta recargar la página. */
  protected readonly persistente = environment.persistentApi;
}
