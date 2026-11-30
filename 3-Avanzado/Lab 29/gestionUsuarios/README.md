# Lab 29 - Práctica final: CRUD de Tareas

Aplicación «Gestión de Usuarios» (copia del Lab 30, Angular 20.3) ampliada con un módulo de **tareas** en `features/tareas`, cargado con *lazy loading*, que se integra con los usuarios. Es un proyecto **autónomo** (su propio `node_modules` y lockfile; el workspace de `3-Avanzado` no lo incluye).

- Arquitectura: [ARCHITECTURE.md](ARCHITECTURE.md)
- Reglas, modelo y validaciones: [TASKS_FEATURE.md](TASKS_FEATURE.md)
- Enunciado: [../Lab 29.md](../Lab%2029.md)

## Qué hay de nuevo

| Pantalla | Ruta | Contenido |
|---|---|---|
| Lista | `/tareas` | Búsqueda con *debounce*, filtros (estado, prioridad, usuario), paginación, ver / editar / eliminar |
| Alta / edición | `/tareas/nuevo`, `/tareas/formulario/:id` | Formulario reactivo con validaciones (incluida una asíncrona) y vista previa |
| Detalle | `/tareas/detalle/:id` | Datos de la tarea y tarjeta del usuario (enlace a `/users/:id`) |
| Detalle de usuario | `/users/:id` | Bloque «Tareas asignadas» con estadísticas y enlace «Ver las N tareas» |

Además: enlace «Tareas» en la navegación y footer responsivo en tres tramos.

## Backend

El módulo usa la API de `backend/` (esquema v6). Para este lab se **amplió el backend de forma aditiva**: `todos` tiene ahora `status` (`pending`, `in-progress`, `completed`, `cancelled`), `completedDate` y la prioridad `urgent`; `completed` sigue existiendo y se mantiene sincronizado con `status`, de modo que los labs anteriores no se ven afectados. Detalle en `backend/README.md`.

## Cómo ejecutarlo

```powershell
# 1. Backend (desde backend/)
.\.venv\Scripts\python.exe run.py

# 2. Aplicación (desde esta carpeta)
npm install
npm run start:local      # usa el backend local (http://localhost:8000)
npm start                # usa JSONPlaceholder: las tareas se leen de la API y los cambios se guardan solo en memoria
```

## Adaptaciones respecto al enunciado

| Enunciado | Aquí | Motivo |
|---|---|---|
| `usuarioAsignadoId?` opcional | **Obligatorio** | El backend exige `userId` en cada tarea |
| Fecha de vencimiento (fases) / Ejercicio 5 | **Opcional**; sin fecha la tarea va al final y la UI muestra «Sin fecha» | Decisión del Ejercicio 5 (documentada en el código) |
| Orden de la lista | Vencimiento ascendente (sin fecha al final) → prioridad descendente → creación descendente → id | Pide poner las tareas sin fecha al final |
| Estados y prioridad `urgente` | Se añadieron al backend (v6) | La API original solo conocía `completed` y 3 prioridades |
| `@Input()` | `input()` / `input.required()` / `output()` | API de signals de Angular 20 |
| Modal de confirmación | `window.confirm` | Mínimo suficiente; no añade un componente |
| `notificacionService.error` | `Notifier.show(texto, 'error')` | Es el servicio que ya tiene la app |
| «Ver perfil» | Enlace a `/users/:id` | Es la ruta del detalle de usuario de la app |
| Angular 21 | Angular 20.3 | Versión del curso |
| Capturas de pantalla en el README | **No incluidas** | No se pueden generar desde este entorno (véase más abajo) |

## Ejercicios finales

| Ejercicio | Resultado |
|---|---|
| 1 Fecha pasada en verde | El validador vive en el **control** de la fecha (no en el grupo), así que el campo se marca en rojo y muestra «La fecha de vencimiento no puede ser anterior a hoy (dd/mm/aaaa)». Al editar, no se exige cambiar una fecha ya existente |
| 2 y 3 Filtros (Canceladas → Todos, prioridad, usuario) | **El bug no existe por diseño**: los filtros se calculan siempre desde la lista completa (`filtrarTareas(tareasProcesadas(), filtros)`) y `coincideFiltro` trata `''` como «todos» para los tres filtros. Se añadieron pruebas que lo protegen |
| 4 Footer | Rejilla CSS: 1 columna (< 768 px), 2 columnas (768–1024 px), 3 columnas (> 1024 px) |
| 5 Fecha obligatoria u opcional | Opcional (véase la tabla anterior) |

## Verificación

Verificado con ejecuciones reales:

| Comprobación | Resultado |
|---|---|
| `tsc --noEmit --strict` (`tsconfig.app.json` y `tsconfig.spec.json`) | Sin errores |
| `ng test --watch=false --browsers=ChromeHeadless` | 300 de 300 (168 heredados del Lab 30 + 132 nuevos, incluida la adaptación de `user-detail.spec.ts`) |
| `ng build` | Limpio; paquete inicial 322,35 kB (Lab 30: 320,34 kB); `tareas-routes` en un *chunk* aparte de 36,6 kB |
| Backend v6 | `pytest`: 279 de 279. Con el servidor reiniciado se comprobó a mano: 200 tareas con `status`, 90 completadas con `completedDate`, filtro `status=`, alta con `urgent` + `cancelled`, `PUT` de un cliente antiguo con `completed: true` (pasa a `completed`) y `PATCH {"status": null}` → 422 |
| Footer en 3 anchos (Chrome headless: 375, 900 y 1300 px) | 1, 2 y 3 columnas respectivamente, sin desbordes |

No verificado:
- Recorrido manual de las pantallas en un navegador (alta, edición, borrado, filtros, estadísticas en el detalle de usuario): solo está cubierto por las pruebas con `HttpTestingController`.
- Modo JSONPlaceholder (`npm start`) en el navegador: está cubierto por pruebas del servicio, no probado a mano.
- Capturas de pantalla y vídeo demo (opcionales/entregables del enunciado): no se han generado.
- Linting: el proyecto no define `ng lint`.

## Notas

- La paginación muestra un botón por página; con las 200 tareas del backend son 34 botones (pendiente de mejorar con una ventana de páginas).
