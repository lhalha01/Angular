import { DatePipe, UpperCasePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { HighlightEven } from '../../../../directives/highlight-even';
import { UserInterface } from '../../../../interfaces/user';
import { FullNamePipe } from '../../../../pipes/full-name-pipe';

/**
 * Componente anidado: muestra un usuario en la lista.
 *
 * - Padre → hijo: recibe el usuario por `user` (input).
 * - Hijo → padre: avisa con `viewDetails` y `remove` (outputs); no navega ni borra por su cuenta.
 */
@Component({
  selector: 'app-user-card',
  imports: [DatePipe, UpperCasePipe, FullNamePipe, HighlightEven],
  templateUrl: './user-card.html',
  styleUrl: './user-card.scss',
})
export class UserCard {
  readonly user = input.required<UserInterface>();

  /** Emite el id del usuario cuyo detalle se quiere ver. */
  readonly viewDetails = output<number>();
  /** Emite el usuario que se quiere eliminar. */
  readonly remove = output<UserInterface>();
}
