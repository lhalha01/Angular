# Gestión de usuarios con Signals (Lab 23)

Tercer laboratorio del nivel Avanzado: **Signals frente a `BehaviorSubject`**. Parte de la copia del Lab 22 (que no
se toca). Conserva todo lo anterior, incluida la página `/observables` del Lab 21 y el componente `UserCard` del Lab 22.

- Angular **20.3**, componentes standalone, signals; RxJS 7.8
- Datos: JSONPlaceholder por defecto; con el backend local arrancado se detecta solo (como en el Lab 10.1)

## Instalación y ejecución

El proyecto comparte `node_modules` con el resto de laboratorios normales del nivel (workspace `3-Avanzado`):

```bash
cd 3-Avanzado
npm install

cd "Lab 23/gestionUsuarios"
npm start                 # http://localhost:4200/

# tests unitarios (necesitan Chrome o Chromium)
npx ng test --watch=false --browsers=ChromeHeadless

# compilación de producción
npm run build
```

## El punto de partida ya estaba migrado

El enunciado migra una aplicación que usa `BehaviorSubject`, `Subscription`, `OnDestroy` y `async`. La base de este
curso (el Gestor de Usuarios del Lab 10.1) se escribió ya con Signals, así que casi todos los pasos del enunciado
estaban resueltos antes de empezar. Auditoría del código de la aplicación (sin contar los tests):

| Paso del enunciado | En esta aplicación | Estado |
| --- | --- | --- |
| 1.1 `NotificacionService` → signal | `Notifier` (`services/notification.ts`): `signal` privado, `items` de solo lectura, `update` para añadir y quitar | Ya era Signal |
| 1.2 `UsuarioService` → signals + `toObservable` | `User` (`services/user.ts`): signal `users` de solo lectura. `toObservable(users)` se usa en `ComponenteReactivo` (Lab 21) | Ya era Signal |
| 1.3 `PaginacionService` | No existe: la paginación es un `computed` dentro de `UserList` (`filtered` → `totalPages` → `page` → `pageItems`) | No aplica (mejor: estado derivado, sin servicio) |
| 2.1 `NotificacionesComponent` con el signal | `Toast` lee `notifications.items()` | Ya era Signal |
| 2.2 `Home` con `computed` | **`Home` ahora muestra el total de usuarios con `computed`** | **Hecho aquí** |
| 2.3 `effect()` en la lista | **`UserList` actualiza el título de la pestaña con `effect`** | **Hecho aquí** |
| 2.4 `PaginacionComponent` | No existe como componente; la paginación está en la plantilla de la lista | No aplica |
| 3.1 `ComponenteReactivo` sigue con Observables | `ComponenteReactivo` (Lab 21), con `toObservable` | Ya estaba |

## Qué cambia

- **`features/home/home.ts`:** `totalUsers = computed(() => userService.users().length)`. En `ngOnInit` dispara la carga
  con `getUsers()` (el servicio la guarda en su signal) y la portada muestra «N usuarios registrados» (singular con 1)
  en cuanto llega. Si la carga falla, no muestra el total y la portada sigue funcionando.
- **`features/user-list/user-list.ts`:** un `effect` pone el título de la pestaña («Usuarios (7)», o «Usuarios» mientras
  carga) y se vuelve a ejecutar solo cuando cambia el filtro, se borra un usuario o termina la carga. Con `onCleanup`
  devuelve el título anterior antes de cada reejecución y al salir de la lista.

### Por qué `effect` solo para el título

`computed` calcula valores que se muestran; `effect` es para **efectos secundarios fuera de la plantilla** (tocar el
título del documento, `localStorage`, logs…). El enunciado usa `effect` para recalcular la página visible porque su
paginación vive en un servicio; aquí eso lo resuelve un `computed`, que además no puede olvidarse de ejecutarse ni
dejar estado desincronizado. El título de la pestaña es un efecto secundario real y pequeño, y por eso es el sitio donde
`effect` encaja. Si prefieres no tener este cambio visible, basta con quitar el constructor de `UserList`.

## Suscripciones manuales que quedan

| Dónde | Por qué se dejan |
| --- | --- |
| `ComponenteReactivo` (`takeUntil(destroy$)`) | Es la página educativa de Observables (Lab 21): aquí se enseñan a propósito. |
| `getUsers().subscribe(...)`, `getUser(id).subscribe(...)`, `addUser/updateUser/remove().subscribe(...)` en lista, detalle, alta, edición y portada | Son peticiones HTTP puntuales: completan solas y no quedan suscripciones vivas, así que no hay nada que limpiar. El resultado ya se guarda en signals. |

## Adaptaciones respecto al enunciado

| Enunciado | Aquí | Motivo |
| --- | --- | --- |
| Migrar `BehaviorSubject` → `signal` en servicios y componentes | Ya hecho en la base; se audita y se documenta | No hay nada que migrar; se evita inventar código viejo para migrarlo. |
| «Esta práctica se realiza en Angular 21» | Angular 20.3 | Versión fijada por el curso y por Node 20; `signal`, `computed`, `effect` y `toObservable` son los mismos. |
| `PaginacionService` y `PaginacionComponent` con `effect` | `computed` dentro de `UserList` | Ver arriba. |
| Modal propio con texto estático de advertencia | No se toca (la base usa `confirm` y avisa de las tareas que se borrarán) | Es un cambio de diseño, no de Signals. |
| Home con `totalUsuarios` | `totalUsers` y el texto «N usuarios registrados» | La portada de la base no mostraba contador; se añade para ejercitar `computed`. |

## Verificación

- **107 tests correctos** (`ng test`, Chrome Headless): 98 heredados del Lab 22, **5 nuevos en `home.spec.ts`** (sin total
  mientras carga, total tras cargar, singular, el `computed` se actualiza al borrar un usuario, y fallo de la carga) y
  **4 nuevos en `user-list.spec.ts`** (título con el número de usuarios, se actualiza al filtrar, se actualiza al borrar y se
  restaura al destruir el componente).
- `npx tsc --noEmit --strict` sobre `tsconfig.app.json` y `tsconfig.spec.json`: sin errores.
- `ng build`: sin avisos (inicial 314,73 kB; la portada pasa a ocupar 1,45 kB).
- Dependencias: mismas versiones y mismo `package-lock.json` que el Lab 21 (véase su README para la revisión de
  integridad y de `npm audit`).

**No verificado:** recorrido manual en el navegador (portada con el total y título de la pestaña al filtrar).
