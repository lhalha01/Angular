# ARCHITECTURE

Aplicación «Gestión de Usuarios» (Angular 20.3, standalone + signals) ampliada con el módulo de **Tareas** del Lab 29. Todo el módulo se carga con *lazy loading* (`tareas-routes`, ~37 kB), así que el paquete inicial apenas crece.

## Capas

```mermaid
flowchart TD
  subgraph UI["Presentación (features/tareas)"]
    L[ListaTareas] --> C[TareaCard]
    L --> P[Paginacion shared]
    F[FormularioTarea]
    D[DetalleTarea]
    U[TareasUsuarioList]
  end
  UD[UserDetail] -->|input usuarioId| U
  subgraph SV["Servicios (services)"]
    TS[TareaService<br/>signals tareas / tareasProcesadas]
    TU[TareaUtilitiesService<br/>funciones puras]
    TV[TareaValidationService<br/>validadores]
    MP[tarea.mapper<br/>ES a EN]
    US[User service]
    NT[Notifier / LoggerService]
  end
  L & F & D & U --> TS
  L & F & D --> US
  F --> TV
  C & D & U --> TU
  TS --> TU
  TS --> MP
  MP -->|HttpClient| API[(API)]
  API --- B1[Backend propio :8000<br/>persistente]
  API --- B2[JSONPlaceholder<br/>solo lectura, estado en memoria]
```

| Capa | Ficheros | Responsabilidad |
|---|---|---|
| Modelo | `models/tarea.model.ts` | `EstadoTarea`, `PrioridadTarea`, `Tarea`, `NuevaTarea`, `EstadisticasTareas`, `AppError`, `FiltrosTareas` |
| Constantes | `constants/app.constants.ts` | Aspecto de estados y prioridades, límites (`TITULO_MIN`, `TAREAS_POR_PAGINA`, ...) |
| Acceso a datos | `services/tarea.service.ts` | CRUD, estado compartido en signals, errores como `AppError` |
| Traducción | `services/tarea.mapper.ts` | Modelo de la app (ES) ↔ contrato del backend (EN) |
| Lógica pura | `services/tarea-utilities.service.ts` | Vencida / urgente / por vencer, orden, estadísticas |
| Validación | `services/tarea-validation.service.ts` | Validadores de fecha, usuario, etiquetas, estado y título duplicado (async) |
| Presentación | `features/tareas/**` | Lista, tarjeta, formulario, detalle, tareas por usuario |
| Compartido | `shared/paginacion` | Paginador reutilizable |

## Estado y flujo de datos

- `TareaService` guarda `tareas` (signal) y expone `tareasProcesadas` (computed, ya ordenada). Los componentes **leen** ese signal y no guardan copias, por eso cualquier cambio (alta, edición, borrado) se refleja solo en la lista, en el detalle de usuario y en las estadísticas.
- **Dos modos** según `environment.persistentApi`:
  - `true` (backend propio): cada consulta va a la API; las escrituras se guardan de verdad.
  - `false` (JSONPlaceholder): la API no guarda nada, así que se carga una vez y las escrituras se aplican en memoria.
- Los filtros se aplican **siempre sobre la lista completa** (`filtrarTareas(tareasProcesadas(), filtros)`), nunca sobre el resultado del filtro anterior.
- La lista usa `toSignal` con `debounceTime(300)` y `distinctUntilChanged`; al cambiar un filtro vuelve a la página 1.

## Rutas

| Ruta | Componente | Notas |
|---|---|---|
| `/tareas` | `ListaTareas` | `?usuario=:id` abre la lista filtrada |
| `/tareas/nuevo` | `FormularioTarea` | Alta |
| `/tareas/formulario/:id` | `FormularioTarea` | Edición; el `id` se lee de `paramMap` (observable) |
| `/tareas/detalle/:id` | `DetalleTarea` | Con tarjeta del usuario y enlace `/users/:id` |
| `/tareas/**` | — | Redirige a `/tareas` |

## Comunicación entre componentes

| Origen → destino | Mecanismo |
|---|---|
| `ListaTareas` → `TareaCard` | `input()` (`tarea`, `nombreUsuario`) y `output()` (`ver`, `editar`, `eliminar`) |
| `ListaTareas` → `Paginacion` | `input()` `pagina`, `totalPaginas`; `output()` `cambiar` |
| `UserDetail` → `TareasUsuarioList` | `input.required()` `usuarioId`; un `effect` recarga al cambiar |
| `TareasUsuarioList` → `ListaTareas` | Enlace con `queryParams` `usuario` |
| Cualquier pantalla → resto | Signal compartido de `TareaService` |

## Backend

El módulo usa la API de `backend/` (FastAPI + SQLite, esquema v6). `todos` incorpora `status` (`pending`, `in-progress`, `completed`, `cancelled`), `completedDate` y la prioridad `urgent`, y mantiene `completed == (status == 'completed')` con una restricción `CHECK`, de modo que los labs anteriores (que solo conocen `completed`) siguen funcionando. Detalle en `backend/README.md`.
