import { Pipe, PipeTransform } from '@angular/core';
import { UserInterface } from '../interfaces/user';

/** Campo por el que se busca: nombre completo, email o ambos. */
export type SearchField = 'all' | 'name' | 'email';

/** Filtra usuarios por nombre y/o email (sin distinguir mayúsculas ni tildes). */
@Pipe({ name: 'filterUsers' })
export class FilterUsersPipe implements PipeTransform {
  transform(users: UserInterface[], term: string, field: SearchField = 'all'): UserInterface[] {
    const needle = normalize(term);
    if (!needle) {
      return users;
    }
    return users.filter((u) => {
      const haystack =
        field === 'name' ? `${u.firstName} ${u.lastName}`
        : field === 'email' ? u.email
        : `${u.firstName} ${u.lastName} ${u.email}`;
      return normalize(haystack).includes(needle);
    });
  }
}

function normalize(text: string): string {
  return (text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}
