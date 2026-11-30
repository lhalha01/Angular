# Curso de Angular: laboratorios

Repositorio con las prácticas del curso de Angular, organizado por niveles. Cada laboratorio vive en su
carpeta `Lab NN`, con su enunciado (`Lab NN.md`) y, cuando corresponde, el proyecto Angular que lo resuelve.

> **¿Retomas el trabajo o vas a empezar el nivel Avanzado?** Lee antes la [`BITACORA.md`](./BITACORA.md): estado, reglas
> del curso, decisiones tomadas, trampas conocidas y lo que hay que decidir con el usuario.

## Estructura del repositorio

```text
.
├── 1-Basico/          Lab 01 a Lab 09, más las prácticas finales Lab 10 y Lab 10.1
├── 2-Intermedio/      Lab 11 a Lab 19, más las prácticas finales Lab 20 y Lab 20.1
├── 3-Avanzado/        Lab 21 a Lab 27 y Lab 30 (sustituye al 25), más la práctica final Lab 29
└── backend/           APIs locales (FastAPI + SQLite) que sustituyen a las públicas y guardan los cambios
```

| Nivel | Carpeta | Laboratorios | Práctica final | Estado |
| --- | --- | --- | --- | --- |
| Básico | `1-Basico` | Lab 01 a Lab 09 | Lab 10 y Lab 10.1 | Completado |
| Intermedio | `2-Intermedio` | Lab 11 a Lab 19, Lab 20 y Lab 20.1 | — | Completo: Lab 11.1, 11.2, 12.1, 12.2, 13.1, 13.2, 14.1, 14.2, 15.1, 15.2, 16.1, 16.2, 17.1, 17.2, 18.1, 18.2, 19.1, 19.2, Lab 20 y Lab 20.1 hechos |
| Avanzado | `3-Avanzado` | Lab 21 a Lab 27 y Lab 30 | Lab 29 | En curso: Lab 21, 22, 23, 24, 26, 27, 30 y la práctica final Lab 29 hechos; el Lab 30 sustituye al Lab 25 (enunciado retirado) y el Lab 28 (duplicado del 27) se retiró |

## Proyectos del nivel Básico

| Laboratorio | Proyecto | Contenido |
| --- | --- | --- |
| Lab 01 | `1-Basico/Lab 01/helloWorld` | Primera aplicación |
| Lab 02 | `1-Basico/Lab 02/debugApp` | Depuración |
| Lab 03 | `1-Basico/Lab 03/welcomeApp` | Componentes |
| Lab 04 | `1-Basico/Lab 04/routerApp` | Router |
| Lab 05 | `1-Basico/Lab 05/directivesApp` | Directivas |
| Lab 06 | `1-Basico/Lab 06/dataBindingsApp` | Data binding |
| Lab 07 | `1-Basico/Lab 07/pipesApp` | Pipes |
| Lab 08 | `1-Basico/Lab 08/productsApp` | Servicios |
| Lab 09 | `1-Basico/Lab 09/lifecycleApp` | Ciclo de vida |
| Lab 10 | `1-Basico/Lab 10/lab-10-app` | **Práctica final:** Gestor de Tareas |
| Lab 10.1 | `1-Basico/Lab 10.1/userManagerApp` | **Práctica final:** Gestor de Usuarios |

Cada laboratorio parte del código del anterior (cabecera, rutas y componentes acumulados).

## Proyectos del nivel Intermedio

Los **Labs 11 y 12** reúnen cada uno dos laboratorios en un solo enunciado (`Lab 11.md` y `Lab 12.md`, que se
conservan tal cual): el itinerario de **TalentHub** (`.1`) y el de la aplicación de **tareas y usuarios** (`.2`). Se
dividen en dos carpetas, cada una con su propio enunciado extraído de él:

| Laboratorio | Proyecto | Contenido | Estado |
| --- | --- | --- | --- |
| Lab 10 (copia de trabajo) | `2-Intermedio/Lab 10/tareas` | **Intermedio:** copia del Gestor de Tareas que se modifica en los Labs 11 a 19 (comparte `node_modules` con el nivel) |
| Lab 11.1 | `2-Intermedio/Lab 11/Lab 11.1/talenthub` | TalentHub: modelos de dominio, DTOs, mappers y type guards | Hecho |
| Lab 11.2 | `2-Intermedio/Lab 11/Lab 11.2` | Tipado de la aplicación del Lab 10 (auditoría, modelos y type guards) | Hecho (versión adaptada) sobre la copia del Lab 10 en `2-Intermedio/Lab 10/tareas` |
| Lab 12.1 | `2-Intermedio/Lab 12/Lab 12.1/talenthub` | TalentHub: arquitectura por features (`core`, `shared`, `features`), barrels, alias de rutas y comprobación de arquitectura | Hecho |
| Lab 12.2 | `2-Intermedio/Lab 12/Lab 12.2` | Reestructurar la aplicación de tareas y usuarios por features | Hecho (versión adaptada) sobre la copia del Lab 10 de `2-Intermedio/Lab 10/tareas`: features `tareas` y `usuarios`, barrels y alias (véase el README de la app) |
| Lab 13.1 | `2-Intermedio/Lab 13/Lab 13.1/talenthub` | TalentHub: router profesional (rutas lazy por feature, `authGuard`, resolver del perfil, guard de cambios pendientes) | Hecho; usa el backend local (`/users`) |
| Lab 13.2 | `2-Intermedio/Lab 13/Lab 13.2` | Navegación segura de la aplicación de tareas (login, `authGuard`, rutas lazy) | Hecho sobre la copia del Lab 10 de `2-Intermedio/Lab 10/tareas` (véase su README) |
| Lab 14.1 | `2-Intermedio/Lab 14/Lab 14.1/talenthub` | TalentHub: HTTP y capa de datos (`EmpleadoService`, `ProyectoService`, interceptores, reintentos y avisos de error) | Hecho; usa el backend local (`/users` y `/todos`) |
| Lab 14.2 | `2-Intermedio/Lab 14/Lab 14.2` | Interceptores, DTO y mapper en la aplicación de tareas | Hecho sobre la copia del Lab 10 de `2-Intermedio/Lab 10/tareas` (dominio en inglés; véase su README) |
| Lab 15.1 | `2-Intermedio/Lab 15/Lab 15.1/talenthub` | TalentHub: directorio reactivo (búsqueda con `debounceTime` + `switchMap`, filtros combinados y alta con `exhaustMap`) | Hecho; usa el backend local (`/users?q=`) |
| Lab 15.2 | `2-Intermedio/Lab 15/Lab 15.2` | Búsqueda y filtros reactivos en la aplicación de tareas, con prioridad | Hecho sobre la copia del Lab 10 de `2-Intermedio/Lab 10/tareas`; añade el campo `priority` al backend (véase su README) |
| Lab 16.1 | `2-Intermedio/Lab 16/Lab 16.1/talenthub` | TalentHub: formulario de alta con Reactive Forms (validadores, validación cruzada y `FormArray` de habilidades) | Hecho |
| Lab 16.2 | `2-Intermedio/Lab 16/Lab 16.2` | Formulario de tarea con Reactive Forms, fechas y etiquetas | Hecho sobre la copia del Lab 10 de `2-Intermedio/Lab 10/tareas`; añade `description`, `startDate`, `endDate` y `tags` al backend (véase su README) |
| Lab 17.1 | `2-Intermedio/Lab 17/Lab 17.1/talenthub` | TalentHub: estado de empleados con Signals (`EmpleadoStateService`) y `EmpleadosFacade` | Hecho |
| Lab 17.2 | `2-Intermedio/Lab 17/Lab 17.2` | Estado de tareas: `TaskStateService` y `TasksFacade` (sustituye a `TaskActions`) | Hecho sobre la copia del Lab 10 de `2-Intermedio/Lab 10/tareas` (véase su README) |
| Lab 18.1 | `2-Intermedio/Lab 18/Lab 18.1/talenthub` | TalentHub: testing pragmático (cobertura de `EmpleadoService`, `authGuard`, el validador de email único y `DirectorioEmpleados`) | Hecho |
| Lab 18.2 | `2-Intermedio/Lab 18/Lab 18.2` | Testing pragmático en la aplicación de tareas (lista con la fachada simulada y cobertura documentada) | Hecho sobre la copia del Lab 10 de `2-Intermedio/Lab 10/tareas` (véase su README) |
| Lab 19.1 | `2-Intermedio/Lab 19/Lab 19.1/talenthub` | TalentHub: performance y calidad (dashboard con `@defer`, OnPush, `track`, análisis de bundle, lint y Lighthouse en `AUDIT.md`) | Hecho; es la versión final de la serie 11.1-19.1 y, tras adaptar el backend, usa `/users` (empleados) y `/projects` |
| Lab 19.2 | `2-Intermedio/Lab 19/Lab 19.2` | Performance y calidad en la aplicación de tareas (estadísticas diferidas con `@defer`, análisis de bundle, lint y Lighthouse) | Hecho sobre la copia del Lab 10 de `2-Intermedio/Lab 10/tareas` (véase su README) |
| Lab 20 | `2-Intermedio/Lab 20/talenthub` | Práctica final: TalentHub completo (directorio, perfil, alta, proyectos con equipo, dashboard), autónoma, con `README.md` y `DECISION_LOG.md` | Hecho; proyecto independiente con su propio `node_modules` |
| Lab 20.1 | `2-Intermedio/Lab 20.1/talenthub` | Práctica final de refactor: auditoría de una base con 8 deficiencias (`base/`), refactor guiado por métricas (82 hallazgos → 0, lint 42 → 0, cobertura 91 % → 100 %), `AUDIT.md` y `DECISION_LOG.md` | Hecho; proyecto independiente con su propio `node_modules` |

## Proyectos del nivel Avanzado

Los laboratorios 21 a 28 parten de una copia del Gestor de Usuarios del Lab 10.1 (que no se modifica) y cada uno
trabaja sobre la copia del anterior.

| Laboratorio | Proyecto | Contenido | Estado |
| --- | --- | --- | --- |
| Lab 21 | `3-Avanzado/Lab 21/gestionUsuarios` | Programación reactiva: siete ejemplos de RxJS (`debounceTime`, `switchMap`, `scan`, `combineLatest`, `retry`, `forkJoin`...) en `/observables` | Hecho (véase su README) |
| Lab 22 | `3-Avanzado/Lab 22/gestionUsuarios` | Componentes anidados: la fila de la lista pasa a `UserCard` (`input` del usuario, `output` `viewDetails` y `remove`) | Hecho (véase su README) |
| Lab 23 | `3-Avanzado/Lab 23/gestionUsuarios` | Signals: la base ya era Signal (se audita); `Home` con `computed` (total de usuarios) y `effect` en la lista (título de la pestaña) | Hecho (véase su README) |
| Lab 24 | `3-Avanzado/Lab 24/gestionUsuarios` | Reactive Forms: formulario de alta/edición con `FormGroup`, validadores propios (teléfono, web, email único asíncrono); búsqueda de la lista con `valueChanges` + `debounceTime` y desplegable de campo; «Asignar rol» en el detalle (usa el `role` que ya tiene el backend) | Hecho (véase su README) |
| Lab 26 | `3-Avanzado/Lab 26/gestionUsuarios` | Lazy loading: features en `features/users` y `features/observables` con `loadChildren`, portada eager, `/add-user` redirige a `/users/add`, `PreloadAllModules` (base = copia del Lab 24; la base ya era lazy, no reduce el paquete inicial) | Hecho (véase su README) |
| Lab 30 | `3-Avanzado/Lab 30/gestionUsuarios` | Refactor de interfaces con `extends` múltiple: `Entidad`, `InformacionPersonal`, `DatosContacto`, `Ubicacion`, `DatosLaborales`; `UserFormData` y `UserInterface` se componen a partir de ellas (base = copia del Lab 26; sin cambios de comportamiento) | Hecho (véase su README) |
| Lab 29 | `3-Avanzado/Lab 29/gestionUsuarios` | **Práctica final:** CRUD de tareas (`features/tareas`, lazy) integrado con usuarios: lista con filtros y paginación, formulario reactivo con validaciones, detalle, estadísticas en el detalle de usuario; requirió ampliar el backend a v6 (`status`, `completedDate`, prioridad `urgent`) (base = copia del Lab 30; autónomo) | Hecho (véase su README, `ARCHITECTURE.md` y `TASKS_FEATURE.md`) |

## Estructura de dependencias

Hay dos tipos de proyecto, según cómo gestionan `node_modules`:

| Tipo | Proyectos | `node_modules` y `package-lock.json` |
| --- | --- | --- |
| **Compartidos** (npm workspaces) | Laboratorios normales de un nivel | Uno solo por nivel, en la carpeta del nivel |
| **Autónomos** | Prácticas finales: Lab 10, Lab 10.1, Lab 20, Lab 20.1 y Lab 29 | Propios, dentro de la carpeta de cada proyecto |

Los laboratorios normales de un nivel pueden compartir una única instalación para ahorrar espacio en disco.
Las prácticas finales son entregables, por lo que son independientes: se pueden copiar a otro repositorio y
funcionan con su propio `package.json` y `package-lock.json`.

Estado actual por nivel:

| Nivel | Dependencias |
| --- | --- |
| Básico (`1-Basico`) | Workspace propio: `1-Basico/package.json` con `workspaces: ["Lab 0*/*"]`, su lockfile y su `node_modules`, compartidos por Lab 01 a Lab 09. Lab 10 y Lab 10.1 quedan fuera del patrón y son autónomos. |
| Intermedio (`2-Intermedio`) | Workspace propio: `2-Intermedio/package.json` con `workspaces: ["Lab 1[1-9]/Lab 1[1-9].*/*", "Lab 1[1-9]/*"]`, su lockfile y su `node_modules`, compartidos por los Labs 11 a 19 (el primer patrón cubre los laboratorios partidos en `.1` y `.2`, que tienen un nivel más de carpetas). Lab 20 y Lab 20.1 (ya hechos) quedan fuera del patrón y son autónomos. |
| Avanzado (`3-Avanzado`) | Workspace propio: `3-Avanzado/package.json` con `workspaces: ["Lab 2[1-8]/*", "Lab 30/*"]`, su lockfile y su `node_modules`, compartidos por los Labs 21 a 28 y 30. El Lab 29 (práctica final) queda fuera del patrón y es autónomo (su propio `node_modules` y lockfile). |

No hay `package.json` en la raíz del repositorio.

## Backend (opcional en el Básico; obligatorio en el Intermedio)

Las prácticas usan por defecto APIs públicas de mentira (JSONPlaceholder), que no guardan los cambios.
La carpeta [`backend/`](backend/README.md) ofrece APIs locales con **FastAPI y SQLite** que sí los guardan, y
se arranca con un solo comando (`.\start.cmd` en Windows, `./start.sh` en Linux/macOS). Es opcional: nada
del resto del repositorio lo necesita para funcionar. Guía paso a paso: [`backend/GUIA.md`](backend/GUIA.md).

| Práctica | Usa el backend | Cómo |
| --- | --- | --- |
| Lab 10.1 | Sí (recurso `/users`) | `npm run start:local` |
| Lab 10 | Sí (recursos `/todos` y `/users`) | `npm run start:local` |
| Lab 10 del Intermedio (`2-Intermedio/Lab 10/tareas`) | **Siempre** (recursos `/todos` y `/users`) | `npm start`, con el backend arrancado; la API pública solo con `npm run start:public` |
| TalentHub (Lab 19.1 y Lab 20) | **Siempre** (recursos `/users`, que son los empleados, y `/projects`) | `npm start`, con el backend arrancado |

**En el nivel Intermedio se usan siempre las APIs locales del backend.** Si un Lab necesitara un recurso o un campo que el backend no tiene, se plantea antes de crearlo.

## Requisitos

- **Node.js** 20.19 o superior y menor que 22 (requisito del curso).
- **npm** 10 o superior.
- **Chrome o Chromium**, solo para ejecutar los tests unitarios.
- **Python 3.11 o superior**, solo si se quiere usar el backend opcional.
- **Angular 20.3** (CLI 20.3.x), la versión fijada por el curso.

## Cómo ejecutar un proyecto

### Laboratorios compartidos (por ejemplo, Lab 01 a Lab 09)

```bash
# una sola vez por nivel, desde la carpeta del nivel
cd 1-Basico
npm install               # o npm ci, para instalar exactamente lo fijado en el lockfile

# arrancar un laboratorio
cd "Lab 05/directivesApp"
npm start                 # http://localhost:4200/
```

### Prácticas finales (autónomas)

```bash
cd "1-Basico/Lab 10/lab-10-app"   # o "1-Basico/Lab 10.1/userManagerApp"
npm install                       # o npm ci, para instalar exactamente lo fijado en el lockfile
npm start                         # http://localhost:4200/
```

Tests de un proyecto (necesitan Chrome o Chromium):

```bash
npx ng test --watch=false --browsers=ChromeHeadless
```

Si el puerto 4200 está ocupado, se puede elegir otro: `npx ng serve --port 4201`.

## Cómo crear un laboratorio nuevo

### Laboratorio en un nivel con workspace (por ejemplo, el nivel Básico)

```bash
cd "1-Basico/Lab 05"
npx -p @angular/cli@20 ng new miApp --routing --style=scss --ssr=false --zoneless=false \
    --skip-git --skip-install --ai-config=none --package-manager=npm
# desde la carpeta del nivel:
cd .. && npm install
```

Si el nivel aún no tiene workspace, hay que decidir antes si lo tendrá: en ese caso se
crea un `package.json` en la carpeta del nivel con el campo `workspaces` (se puede partir del de
`1-Basico/package.json`) y el patrón de sus labs normales, de forma que las prácticas finales queden fuera.

### Práctica final autónoma

```bash
cd "2-Intermedio/Lab 20"
npx -p @angular/cli@20 ng new miApp --routing --style=scss --ssr=false --zoneless=false \
    --skip-git --ai-config=none --package-manager=npm
```

Sin `--skip-install`: la práctica instala sus propias dependencias y genera su `package-lock.json`.
Hay que confirmar que su carpeta **no** coincide con ningún patrón de `workspaces`.

## Calidad y seguridad de dependencias

Las prácticas finales documentan en su propio `README.md` la revisión de integridad
(`npm audit signatures`), la de vulnerabilidades (`npm audit`) y las versiones utilizadas.
Resumen a fecha de 2026-11-11:

| Práctica | Firmas verificadas | Vulnerabilidades en producción | Vulnerabilidades totales |
| --- | --- | --- | --- |
| Lab 10 | 941 | 0 | 21 moderadas (herramientas de desarrollo) |
| Lab 10.1 | 541 | 0 | 16 moderadas (herramientas de desarrollo) |

Todas las entradas de los `package-lock.json` llevan hash de integridad y proceden del registro de npm.

**Backend (Python):** `requirements.txt` fija todas las versiones; `pip check` no encuentra conflictos y
`pip-audit` no encuentra vulnerabilidades conocidas. Detalle en [`backend/README.md`](backend/README.md).

## Notas

- `node_modules/`, `dist/` y `.angular/` no se versionan (véase `.gitignore`).
- Del backend sí se versiona la base de datos de ejemplo `backend/data/app.db`, para que quien clone tenga datos;
  cambia cuando se usa el backend (véase "La base de datos en git" en [`backend/README.md`](backend/README.md)).
- Angular 21 admite Node 20.19 y sería la siguiente migración posible; Angular 22 exige Node 22.22 o
  superior, incompatible con el requisito del curso.
