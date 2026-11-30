# Módulo de Tareas

Guía funcional y técnica del módulo `features/tareas`.

## Qué permite hacer

| Pantalla | Ruta | Funciones |
|---|---|---|
| Lista | `/tareas` | Búsqueda (título, descripción, etiquetas), filtros por estado, prioridad y usuario, paginación (6 por página), ver / editar / eliminar |
| Alta | `/tareas/nuevo` | Formulario reactivo con validaciones y vista previa en tiempo real |
| Edición | `/tareas/formulario/:id` | El mismo formulario relleno con la tarea |
| Detalle | `/tareas/detalle/:id` | Datos completos, avisos de vencida / urgente y tarjeta del usuario asignado |
| Usuario | `/users/:id` | Bloque «Tareas asignadas» con estadísticas y enlace «Ver las N tareas» (`/tareas?usuario=:id`) |

## Modelo

| Campo | Tipo | Notas |
|---|---|---|
| `id` | `number` | Lo asigna el servidor |
| `titulo` | `string` | 3–100 caracteres; único por usuario (sin distinguir mayúsculas) |
| `descripcion?` | `string` | Hasta 500 caracteres |
| `estado` | `EstadoTarea` | `pendiente`, `en-progreso`, `completada`, `cancelada` |
| `prioridad` | `PrioridadTarea` | `baja`, `media`, `alta`, `urgente` |
| `fechaCreacion` | `Date` | Del servidor |
| `fechaVencimiento?` | `Date` | **Opcional**; si se indica no puede ser anterior a hoy |
| `fechaCompletada?` | `Date` | Obligatoria con el estado `completada` (se propone hoy) |
| `usuarioAsignadoId` | `number` | **Obligatorio** (el backend exige `userId`) |
| `etiquetas?` | `string[]` | Máx. 20, de máx. 20 caracteres cada una |

Correspondencia con el backend (`services/tarea.mapper.ts`): `titulo↔title`, `descripcion↔description`, `fechaVencimiento↔endDate`, `fechaCompletada↔completedDate`, `etiquetas↔tags`, `usuarioAsignadoId↔userId`, `estado↔status` (`pending`, `in-progress`, `completed`, `cancelled`) y `prioridad↔priority` (`low`, `medium`, `high`, `urgent`).

## Reglas

**Orden de la lista**: fecha de vencimiento ascendente (las tareas sin fecha van al final) → prioridad descendente → creación descendente → id.

**Estados derivados** (`TareaUtilitiesService`):

| Concepto | Regla |
|---|---|
| Activa | No está completada ni cancelada |
| Vencida | Activa, con fecha de vencimiento anterior a hoy (vencer hoy no es estar vencida; sin fecha nunca vence) |
| Urgente | Activa y con prioridad `urgente` |
| Por vencer | Activa, con fecha, que vence hoy o en los próximos 2 días |
| Tasa de completitud | `round(completadas / total × 100)`; 0 si no hay tareas |

**Validaciones del formulario** (`TareaValidationService`):

| Campo | Validación | Dónde actúa |
|---|---|---|
| Título | obligatorio, 3–100, **async** no duplicado por usuario (300 ms) | Control |
| Descripción | máx. 500 | Control |
| Fecha de vencimiento | no anterior a hoy (se tolera la fecha original al editar) | **Control** (Ejercicio 1) |
| Usuario | obligatorio, id positivo | Control |
| Etiquetas | máx. 20, 20 caracteres cada una | Control |
| Fecha de finalización | obligatoria si el estado es `completada` | Formulario |

Si se pulsa «Guardar» mientras el validador asíncrono sigue pendiente, el envío espera a que termine.

## Servicio (`TareaService`)

| Método | Descripción |
|---|---|
| `obtenerTareas()` | Lista completa; actualiza el signal `tareas` |
| `obtenerTarea(id)` | Una tarea o `undefined` si no existe (404) |
| `obtenerTareasPorUsuario(id)` | Tareas de un usuario; reemplaza las suyas en el signal |
| `agregarTarea(nueva)` | `POST`; devuelve la tarea creada |
| `actualizarTarea(id, cambios)` | `PATCH` (el formulario no envía todos los campos) |
| `eliminarTarea(id)` | `DELETE` |

Los errores llegan como `AppError { status, message }` (`services/app-error.ts`): los componentes nunca ven un `HttpErrorResponse`. Cada operación se registra con `LoggerService`.

## Pruebas

Las especificaciones están junto al código (`*.spec.ts`): mapper, utilidades, validaciones, servicio (ambos modos), filtros, lista, formulario, detalle y tareas por usuario. Cubren de forma explícita los ejercicios finales:

| Ejercicio | Prueba |
|---|---|
| 1 Fecha pasada | `formulario-tarea.component.spec.ts`: el control queda `ng-invalid` y se explica el motivo; el error vive en el control, no en el grupo |
| 2 y 3 Filtros | `lista-tareas.component.spec.ts` y `filtros-tareas.spec.ts`: Canceladas → Todos, prioridad y usuario sin resultados → Todos |
| 5 Fecha opcional | Alta sin fecha (`endDate: null`) y orden con tareas sin fecha |
