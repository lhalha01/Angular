# Gestión de usuarios con Lazy Loading (Lab 26)

Quinto laboratorio hecho del nivel Avanzado: **carga diferida y organización por features**. Se hizo después del Lab 24
(el Lab 25 no tiene enunciado todavía), así que parte de la copia del **Lab 24** (que no se toca) y conserva todo lo
anterior: observables, `UserCard`, Signals, formularios reactivos y «Asignar rol».

- Angular **20.3**, componentes standalone, signals; RxJS 7.8
- Datos: JSONPlaceholder por defecto; con el backend local arrancado se detecta solo (como en el Lab 10.1)

## Instalación y ejecución

El proyecto comparte `node_modules` con el resto de laboratorios normales del nivel (workspace `3-Avanzado`):

```bash
cd 3-Avanzado
npm install

cd "Lab 26/gestionUsuarios"
npm start                 # http://localhost:4200/

# tests unitarios (necesitan Chrome o Chromium)
npx ng test --watch=false --browsers=ChromeHeadless

# compilación de producción
npm run build
```

## El punto de partida ya cargaba cada pantalla bajo demanda

El enunciado parte de una aplicación con *imports* estáticos de todos los componentes (carga ansiosa). La base de este
curso ya declaraba cada pantalla con `loadComponent`, así que **la ganancia de tamaño que promete el enunciado (~50 %) no
existe aquí**: lo que aporta este laboratorio es la **organización por features** y las rutas con `loadChildren`.

## Qué cambia

| Antes (Lab 24) | Ahora (Lab 26) |
| --- | --- |
| `features/{user-list,user-detail,user-form,add-user,user-edit}/` sueltos | Todo en **`features/users/`**: `list/` (con `user-card/`), `detail/`, `form/`, `add/`, `edit/` |
| `components/componente-reactivo/` | **`features/observables/componente-reactivo/`** (y se elimina `components/`, ya vacía) |
| `app.routes.ts` con todas las rutas hijas dentro | `users` y `observables` con **`loadChildren`**; cada feature tiene sus rutas: `users/users.routes.ts` (`USERS_ROUTES`) y `observables/observables.routes.ts` (`OBSERVABLES_ROUTES`) |
| Portada con `loadComponent` | Portada **eager** (`component: Home`), como pide el enunciado: es la ruta inicial y es pequeña |
| Alta en `/add-user` | Alta en **`/users/add`**; `/add-user` **redirige** a ella (compatibilidad) |
| `provideRouter(routes)` | `provideRouter(routes, withPreloading(PreloadAllModules))` |
| Enlaces a `/add-user` (cabecera, portada, lista) | Enlaces a `/users/add` |

Rutas resultantes:

| URL | Pantalla | Carga |
| --- | --- | --- |
| `/` | `Home` | Paquete inicial |
| `/users` | `UserList` | Lazy (chunk `users-routes` + `user-list`) |
| `/users/add` | `AddUser` | Lazy |
| `/users/:id/edit` | `UserEdit` | Lazy |
| `/users/:id` | `UserDetail` | Lazy |
| `/observables` | `ComponenteReactivo` | Lazy (chunk `observables-routes` + `componente-reactivo`) |
| `/add-user` | redirige a `/users/add` | — |

**El orden importa:** en `USERS_ROUTES`, `add` y `:id/edit` van antes que `:id`; si no, «add» se tomaría por un id. Hay un
test que lo comprueba.

## Medidas (`ng build`, producción)

| | Lab 24 (base) | Lab 26 |
| --- | --- | --- |
| Paquete inicial (`Initial total`) | 314,68 kB (91,07 kB comprimido) | 320,34 kB (92,84 kB comprimido) |
| `main` | 5,22 kB | 6,13 kB |
| Chunks de ruta | `home` 1,45 kB y uno por pantalla | `users-routes` 483 B, `observables-routes` 177 B y uno por pantalla; `home` pasa a `main` |

El paquete inicial **crece unos 5,7 kB**: la portada y la lógica de `loadChildren` entran ahí. Casi todo (≈ 275 kB) es el
propio Angular, no código de la aplicación. Las pantallas siguen en chunks aparte.

## Adaptaciones respecto al enunciado

| Enunciado | Aquí | Motivo |
| --- | --- | --- |
| Rutas en español (`/usuarios`, `/usuarios/agregar`, `/usuarios/editar/:id`) | `/users`, `/users/add`, `/users/:id/edit` | La aplicación del curso está en inglés desde el Lab 10.1; la edición ya era `/users/:id/edit`, así que no hace falta el redirect de `/editar-usuario/:id`. |
| Carpetas `lista/`, `detalle/`, `formulario/` y `FormularioUsuario` (alta y edición en un componente) | `list/`, `detail/`, `form/`, `add/`, `edit/` | `UserForm` ya es un formulario único que usan `AddUser` y `UserEdit`; no se renombra nada más. |
| `Home` en `components/home/` | `features/home/` | Es la ubicación de la base; sigue eager. |
| «Bundle inicial ~500 kB → ~245 kB» y mejoras de TTI/FCP | Medidas reales de arriba | La base ya era lazy; no hay reducción. No se han medido TTI ni FCP. |
| Ejercicios opcionales: estrategia de *preloading* selectiva, nombres de chunk con `webpackChunkName`, *guards* lazy | No se hacen | Son opcionales; además `webpackChunkName` no aplica con el compilador esbuild de Angular. |
| `webpack-bundle-analyzer` (paso 14) | No se hace | Requiere instalar un paquete global y el proyecto usa esbuild; el desglose por chunk de `ng build` basta. |

## Verificación

- **166 tests correctos** (`ng test`, Chrome Headless): 153 heredados del Lab 24 (solo cambian las rutas de sus `import`)
  y **13 nuevos** en `app.routes.spec.ts`:
  - configuración: la portada es eager; `users` y `observables` usan `loadChildren`; todas las pantallas de los features
    usan `loadComponent`; `add` va antes que `:id`.
  - navegación real con `RouterTestingHarness`: `/`, `/users`, `/users/add` (no cae en el detalle), `/users/3`,
    `/users/3/edit`, `/observables`, la redirección `/add-user` → `/users/add`, una ruta desconocida → `/`, y los títulos
    de pestaña de las rutas hijas.
- `npx tsc --noEmit --strict` sobre `tsconfig.app.json` y `tsconfig.spec.json`: sin errores.
- `ng build`: correcto, sin avisos.

**No verificado:** el recorrido manual en el navegador y la pestaña *Network* de DevTools (paso 15: que los chunks se
descargan al navegar y que `PreloadAllModules` los precarga tras la portada). La configuración del *preloading* está
aplicada pero no se ha comprobado en ejecución.
