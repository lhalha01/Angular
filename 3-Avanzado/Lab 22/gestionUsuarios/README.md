# Gestión de usuarios: componente anidado (Lab 22)

Segundo laboratorio del nivel Avanzado: **componentes anidados** (comunicación padre → hijo con `input` y
hijo → padre con `output`). Parte de la copia del Lab 21 (que no se toca) y extrae la fila de usuario de la
lista a un componente propio, `UserCard`.

- Angular **20.3**, componentes standalone, signals; RxJS 7.8
- Datos: JSONPlaceholder por defecto; con el backend local arrancado se detecta solo (como en el Lab 10.1)
- Conserva todo lo anterior, incluida la página `/observables` del Lab 21

## Instalación y ejecución

El proyecto comparte `node_modules` con el resto de laboratorios normales del nivel (workspace `3-Avanzado`):

```bash
cd 3-Avanzado
npm install

cd "Lab 22/gestionUsuarios"
npm start                 # http://localhost:4200/users

# tests unitarios (necesitan Chrome o Chromium)
npx ng test --watch=false --browsers=ChromeHeadless

# compilación de producción
npm run build
```

## Qué cambia

```text
src/app/features/user-list/
├── user-card/                  ← NUEVO
│   ├── user-card.ts
│   ├── user-card.html
│   ├── user-card.scss
│   └── user-card.spec.ts
├── user-list.ts                ← MODIFICADO (importa UserCard, navega con Router)
├── user-list.html              ← MODIFICADO (cada fila es <app-user-card>)
├── user-list.scss              ← MODIFICADO (los estilos de la fila pasan al hijo)
└── user-list.spec.ts           ← MODIFICADO (2 tests nuevos)
```

| | Padre `UserList` | Hijo `UserCard` |
| --- | --- | --- |
| Responsabilidad | Estado, filtro, paginación, carga, navegación y borrado | Mostrar un usuario y avisar de lo que el usuario pulsa |
| Recibe | — | `user` (`input.required<UserInterface>()`) |
| Emite | — | `viewDetails` (id) y `remove` (usuario completo) |
| Escucha | `(viewDetails)="onViewDetails($event)"` → `Router.navigate(['/users', id])`; `(remove)="onDelete($event)"` → `UserActions.remove` | — |

El hijo no navega ni borra por su cuenta: solo emite. Así `UserCard` se puede reutilizar y probar sin router ni
servicios.

## Adaptaciones respecto al enunciado

| Enunciado | Aquí | Motivo |
| --- | --- | --- |
| `ListaUsuarios`, `UsuarioCardComponent`, modelo `Usuario`, `nombreCompleto`, `ResaltarIdPar` | `UserList`, `UserCard`, `UserInterface`, `fullName`, `HighlightEven` | Se trabaja sobre la aplicación existente (nombres en inglés, como el resto del código). |
| `@Input()` / `@Output()` con `EventEmitter` | `input.required()` / `output()` | Mismo concepto con la API de signals de Angular 20; la base ya la usa (`UserForm`, `HighlightEven`). |
| La tarjeta entera es clicable (`onCardClick`) | No | La base no tenía clic en la fila; añadirlo cambiaría el comportamiento y la accesibilidad. Un refactor no debe alterar lo que hace la aplicación. |
| Tarjetas con cabecera, contenido y acciones, mostrando teléfono, web e iconos | Misma fila de la base (avatar, nombre, email, id · ciudad · alta, y botones) | Lo que se extrae es la fila que ya existía. |
| Eventos `verDetalles` / `eliminar` con `{ id, nombre }` | `viewDetails` (id) / `remove` (usuario) | `UserActions.remove` necesita el usuario completo para contar sus tareas. |
| «Detalle» como botón (el enunciado emite `verDetalles` y el padre navega) | Botón que emite `viewDetails`; el padre navega con `Router` | Antes era un `<a routerLink>`. Se pierde "abrir en otra pestaña" con el botón central: es el precio de que el hijo solo emita. |
| Imagen de respaldo con `via.placeholder.com` al fallar el avatar | No se añade | Ese servicio ya no responde y la base no lo usa. |
| Cada hijo en un `@for` del padre | Igual, dentro de un `<li>` | Se mantiene la lista semántica `<ul>`/`<li>`. |

## Verificación

- **98 tests correctos** (`ng test`, Chrome Headless): 89 heredados del Lab 21, **7 nuevos en `user-card.spec.ts`**
  (datos mostrados, avatar y `alt`, resaltado de ids pares, `viewDetails`, `remove`, que un botón no dispara el
  otro, y actualización al cambiar el `input`) y **2 nuevos en `user-list.spec.ts`** (la lista delega en
  `app-user-card` y «Detalle» navega a `/users/:id`). Los 8 de la lista anterior siguen pasando sin cambios.
- `npx tsc --noEmit --strict` sobre `tsconfig.app.json` y `tsconfig.spec.json`: sin errores.
- `ng build`: sin avisos (inicial 314,76 kB, igual que el Lab 21).
- `npm audit --omit=dev` (desde `3-Avanzado`): 0 vulnerabilidades. El resto de la revisión de dependencias es la
  del Lab 21 (mismas versiones y mismo `package-lock.json`).

**No verificado:** recorrido manual de la lista en el navegador.
