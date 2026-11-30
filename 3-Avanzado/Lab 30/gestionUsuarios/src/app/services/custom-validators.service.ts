import { Injectable } from '@angular/core';
import { AbstractControl, AsyncValidatorFn, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Observable, catchError, map, of, switchMap, timer } from 'rxjs';

// Teléfono opcional. Admite los formatos de la API ("1-770-736-8031 x56442", "210.067.6132"):
// dígitos, espacios, + - ( ) . y la "x" de extensión.
const PHONE = /^[0-9+().\-xX ]{6,25}$/;
// Web opcional, con o sin http(s)://
const WEBSITE = /^(https?:\/\/)?[\w.-]+\.[a-zA-Z]{2,}(\/.*)?$/;

/**
 * Validadores reutilizables para formularios reactivos. Un validador no depende del formulario
 * donde se use: recibe un control y devuelve `null` (válido) o un objeto de errores.
 */
@Injectable({ providedIn: 'root' })
export class CustomValidators {
  /** Teléfono con formato válido. Un campo vacío es válido (para exigirlo se combina con `required`). */
  telefonoValido(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = String(control.value ?? '').trim();
      return !value || PHONE.test(value) ? null : { telefonoInvalido: true };
    };
  }

  /** Dirección web válida, con o sin protocolo. Un campo vacío es válido. */
  urlValida(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = String(control.value ?? '').trim();
      return !value || WEBSITE.test(value) ? null : { urlInvalida: true };
    };
  }

  /**
   * Validador asíncrono: el email no debe estar ya en uso.
   *
   * `isTaken` decide si un email está ocupado (aquí, consultando los usuarios cargados). La
   * espera de `delayMs` hace de "debounce": Angular cancela la validación anterior cuando el
   * valor cambia, así que solo se consulta cuando el usuario deja de escribir. Si la consulta
   * falla se da por válido: no se bloquea el formulario por un fallo ajeno al dato.
   */
  emailUnico(isTaken: (email: string) => Observable<boolean>, delayMs = 500): AsyncValidatorFn {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {
      const value = String(control.value ?? '').trim().toLowerCase();
      if (!value) {
        return of(null);
      }
      return timer(delayMs).pipe(
        switchMap(() => isTaken(value)),
        map((taken) => (taken ? { emailUnico: true } : null)),
        catchError(() => of(null)),
      );
    };
  }
}
