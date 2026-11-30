import { Injectable } from '@angular/core';

/** Registro mínimo en consola; lo usa el componente de ejemplos de Observables. */
@Injectable({ providedIn: 'root' })
export class LoggerService {
  info(message: string): void {
    console.info(message);
  }
}
