# Plan de elevación del nivel Avanzado de Angular

## Objetivo

Elevar el nivel Avanzado de «curso con prácticas funcionales» a un itinerario profesional, con una secuencia estable, arquitectura verificable, calidad continua, pruebas reales y despliegue reproducible.

## Estado base

El nivel ya incluye RxJS, Signals, componentes anidados, Reactive Forms, lazy loading, interfaces, despliegue con Podman y una práctica final de CRUD integrada con usuarios.

La línea base verificable es:

- Angular 20.3.35 y CLI 20.3.42.
- Backend FastAPI/SQLite con esquema v6.
- Lab 29 autónomo con 300 pruebas Karma verificadas.
- Build del Lab 29 limpio y paquete inicial cercano a 322 kB.
- Docker/Podman implementados en el Lab 27 y probados principalmente con Podman.
- Falta reforzar lint, pruebas de navegador, integración extremo a extremo, CI y evidencia de rendimiento.

## Principios

1. Mantener Angular 20 hasta completar la renovación didáctica.
2. Conservar el modelo acumulativo: cada lab parte del anterior.
3. Priorizar aprendizaje observable y verificable.
4. Eliminar prácticas redundantes o sustituirlas por contenido más avanzado.
5. Usar el backend local como fuente persistente principal.
6. No añadir dependencias de infraestructura que no estén cubiertas por pruebas.
7. Registrar las desviaciones y decisiones en cada laboratorio.

## Reorganización propuesta

| Orden | Laboratorio | Tema reforzado | Resultado esperable |
|---|---|---|---|
| 21 | RxJS | Cancelación, transformadores, concurrencia y errores HTTP | Uso correcto de RxJS sin suscripciones fugadas |
| 22 | Componentes avanzados | `input`, `output`, `model`, proyección de contenido y comunicación | API de componentes reutilizables |
| 23 | Signals y estado | Signals, derivados, recursos y separación entre estado/efecto | Estado predecible y sin mezclas innecesarias con RxJS |
| 24 | Reactive Forms | Tipado, validaciones, formularios dinámicos y accesibilidad | Formularios seguros y mantenibles |
| 25 | Arquitectura por features | Core, shared, feature boundaries y datos | Reemplaza el enunciado vacío y introduce reglas verificables |
| 26 | Lazy loading | `loadComponent`, `loadChildren`, routing y preloading | Organización por rutas y medición real de chunks |
| 27 | Contenedores | Docker/Podman, nginx, Compose y backend | Aplicación completa desplegable localmente |
| 28 | Testing y calidad | Unitarias, integración HTTP, Playwright y cobertura | Estrategia de pruebas por riesgo |
| 29 | Proyecto integrador | Aplicación end-to-end con arquitectura, seguridad y rendimiento | Entregable profesional autónomo |
| 30 | TypeScript avanzado | Tipos, genéricos, interfaces, discriminated unions y type guards | APIs tipadas sin `any` ni modelos duplicados |

El Lab 30 quedaría al final, como cierre de tipado, y no como laboratorio sin relación con la práctica final.

## Fases del plan

### Fase 1 — Corregir la estructura docente

1. Crear una tabla maestra con numeración, dependencia y prerrequisitos.
2. Eliminar el uso de «Lab 25 vacío» y «Lab 28 duplicado» como decisiones implícitas.
3. Añadir enunciados completos para los nuevos Labs 25 y 28.
4. Incorporar un objetivo, una rúbrica y criterios de aceptación a cada laboratorio.
5. Corregir las referencias a Angular 21 en los enunciados y dejar Angular 20 fijado explícitamente.
6. Documentar en cada README:
   - qué cambia;
   - qué hereda;
   - qué no cambia;
   - qué se verificó;
   - qué quedó fuera;
   - qué desviación existe respecto al enunciado.

**Entregable:** índice actualizado, enunciados completos y coherentes, sin laboratorios ocultos o números implícitos.

### Fase 2 — Elevar la arquitectura

Crear una arquitectura consistente con límites verificables:

```text
src/app/
├── core/
│   ├── auth/
│   ├── http/
│   ├── guards/
│   └── logging/
├── shared/
│   ├── ui/
│   ├── models/
│   ├── pipes/
│   ├── directives/
│   └── validators/
└── features/
    ├── users/
    ├── observables/
    └── tasks/
```

Aplicar:

- servicios HTTP separados de componentes;
- DTO y mapper en los límites de API;
- fachadas o state services para estado compartido;
- `OnPush` en componentes;
- control flow moderno;
- imports por barrels;
- reglas de ESLint por capas;
- script de validación de dependencias entre features.

No debe existir `any` en el código de aplicación y se debe verificar con TypeScript estricto y ESLint.

**Entregable:** diagrama de arquitectura, script de límites y auditoría de dependencias sin ciclos.

### Fase 3 — Profundizar RxJS y Signals

El Lab 21 debe incorporar:

- `switchMap`, `mergeMap`, `concatMap` y `exhaustMap` con casos HTTP;
- cancelación con `takeUntilDestroyed` y señales;
- `retry` con temporización y límites;
- `forkJoin`, `combineLatest`, `catchError` y `shareReplay`;
- comparación explícita entre Observable y Signal;
- integración con `resource` o `httpResource` solo si se conserva Angular 20 y la API es estable.

El Lab 23 debe incorporar:

- `linkedSignal` cuando sea adecuado;
- `computed` sin efectos secundarios;
- `effect` solo para efectos externos;
- conversión entre Signals y Observables;
- estado derivado frente a estado duplicado;
- pruebas de sincronización y destrucción.

**Entregable:** matriz «cuándo usar Observable, cuándo Signal y cuándo ambos».

### Fase 4 — Formularios profesionales

El Lab 24 debe ampliarse con:

- formularios tipados y no anulables;
- `FormArray` dinámico;
- validaciones síncronas y asíncronas;
- validación cruzada;
- estado `pending`, `dirty`, `touched` y `invalid`;
- envío idempotente;
- normalización de datos al editar;
- protección ante cambios sin guardar;
- mensajes accesibles con `aria-*`;
- tests de cada validador y flujo de envío.

**Entregable:** formulario reutilizable de alta/edición sin lógica duplicada.

### Fase 5 — Routing y carga diferida real

El Lab 26 debe medir, no solo configurar:

- `loadChildren` por feature;
- estrategia eager, lazy y preloading;
- estrategia selectiva frente a `PreloadAllModules`;
- guards funcionales por autenticación y permisos;
- resolvers;
- rutas anidadas y redirects;
- route reuse o restore de estado si aporta valor;
- análisis automático de chunks antes/después;
- recorrido real en pestaña Network.

Debe guardar métricas reproducibles:

- paquete inicial;
- tamaño transferido;
- número de chunks;
- tamaño por ruta;
- tiempo de navegación;
- comparación contra el lab anterior.

**Entregable:** informe de bundle con datos reales y capturas numeradas.

### Fase 6 — Contenedores y operación completa

Actualizar el Lab 27 para que despliegue el sistema completo:

- frontend Angular;
- backend FastAPI;
- base SQLite persistida mediante volumen;
- red interna de Compose;
- configuración por variables de entorno;
- healthchecks del frontend y backend;
- nginx con fallback SPA;
- cabeceras de seguridad;
- caché para assets versionados;
- proxy inverso opcional para evitar problemas CORS;
- pruebas con Docker y Podman;
- ejecución de Compose y rollback básico.

**Entregable:** un único comando de arranque documentado y probado en Windows.

### Fase 7 — Añadir testing profesional

Crear el nuevo Lab 28 con la pirámide de pruebas:

- TypeScript strict y lint;
- unitarias de pipes, validadores y funciones puras;
- componentes con mocks realistas;
- servicios con `HttpTestingController`;
- pruebas de routing y lazy loading;
- Playwright para flujos críticos;
- ejecución en Chrome Headless;
- cobertura con umbrales mínimos;
- regresión visual opcional.

Umbrales iniciales recomendados:

| Métrica | Objetivo inicial |
|---|---:|
| Líneas | 85 % |
| Ramas | 80 % |
| Funciones | 85 % |
| Tests críticos manuales | 100 % automatizados |

**Entregable:** suite estable, sin tests dependientes de tiempos reales innecesarios y sin errores flotantes.

### Fase 8 — Transformar el Lab 29 en proyecto integrador

El Lab 29 debe ser la aplicación final de referencia y cubrir:

- autenticación simulada o real;
- autorización por rol;
- paginación cliente/servidor;
- filtros compartibles por URL;
- estados de carga, vacío y error;
- operaciones concurrentes;
- actualización optimista donde sea seguro;
- rollback ante fallos;
- invalidación y recarga de datos;
- accesibilidad por teclado;
- diseño adaptable;
- observabilidad básica con correlación de errores;
- soporte de modo claro/oscuro opcional;
- internacionalización opcional.

**Entregable:** README ejecutivo, arquitectura, decisiones, demo, métricas y manual de operación.

### Fase 9 — Tipado avanzado

El Lab 30 debe cubrir ejemplos útiles en lugar de interfaces aisladas:

- genéricos para respuestas API;
- tipos discriminados por estado;
- `unknown` en límites externos;
- type guards y funciones de mapeo;
- inferencia y `satisfies`;
- utility types;
- interfaces frente a tipos;
- DTO de entrada frente a modelos de dominio;
- eliminación de `any` y de casts innecesarios;
- contratos compartidos con el backend;
- pruebas de asignación y modelo.

**Entregable:** reglas de modelado documentadas y un modelo de usuario/tarea consistente.

### Fase 10 — Calidad continua

Añadir integración continua con:

- instalación reproducible mediante `npm ci`;
- `npm run lint`;
- `tsc --noEmit --strict`;
- tests unitarios;
- build de producción;
- análisis de bundle;
- auditoría de dependencias;
- build de Docker/Podman;
- Playwright sobre la práctica final;
- generación de artefactos de cobertura y bundle.

Pipeline mínimo:

```text
install -> lint -> typecheck -> unit tests -> build -> browser tests -> container build
```

Debe impedir que se fusionen cambios con:

- tests fallidos;
- lint fallido;
- tipos incorrectos;
- build roto;
- vulnerabilidades altas o críticas;
- diferencias inesperadas de arquitectura.

## Trabajo por tandas

### Tanda A — Fundaciones

- corrección de la numeración;
- tabla maestra;
- índice y README raíz;
- scripts de lint y arquitectura;
- umbrales de calidad;
- nuevos enunciados 25 y 28.

**Duración orientativa:** 2–3 sesiones.

### Tanda B — Código y arquitectura

- refactor por features;
- RxJS vs Signals;
- formularios;
- lazy loading;
- TypeScript avanzado.

**Duración orientativa:** 4–6 sesiones.

### Tanda C — Operación y entrega

- Docker/Compose completo;
- Playwright;
- cobertura;
- pipeline;
- evidencias finales;
- actualización de la bitácora.

**Duración orientativa:** 3–5 sesiones.

## Evidencias obligatorias

Guardar en cada laboratorio la evidencia adecuada:

- capturas numeradas;
- vídeo breve solo para la práctica final;
- salida de lint y tsc;
- número de tests y cobertura;
- salida de build;
- análisis de bundle;
- recorridos Chrome o Playwright;
- logs de Docker/Podman;
- decisiones técnicas y desviaciones.

No presentar una afirmación sin el comando o artefacto que la respalde.

## Criterios de cierre

El nivel avanzado puede considerarse elevado cuando:

- no tiene laboratorios vacíos o duplicados;
- todos los laboratorios tienen objetivo, prerrequisitos y rúbrica;
- existe una arquitectura por features con límites comprobables;
- Signals y RxJS se usan por responsabilidad, no por sustitución arbitraria;
- Reactive Forms cubre formularios dinámicos y validación asíncrona;
- el lazy loading muestra una mejora o, al menos, una medida y justificación real;
- Docker y el backend funcionan juntos;
- Playwright cubre los flujos críticos;
- lint, strict TypeScript y tests se ejecutan automáticamente;
- el Lab 29 puede desplegarse y operarse sin conocimiento implícito;
- el README, la bitácora y los documentos de decisión están sincronizados.

## Métricas finales propuestas

| Métrica | Objetivo |
|---|---:|
| Tests del Lab 29 | ≥ 350 |
| Cobertura de líneas | ≥ 85 % |
| Cobertura de ramas | ≥ 80 % |
| Errores ESLint | 0 |
| Errores strict TypeScript | 0 |
| Vulnerabilidades altas/críticas de producción | 0 |
| Viajes E2E críticos automatizados | 100 % |
| Features con imports cruzados ilegales | 0 |
| Presencia de `any` en código propio | 0 |

## Fuera de alcance inicial

- migración completa a Angular 21 o 22;
- SSR/hidratación salvo que sea una ampliación posterior;
- microfrontends;
- migración a una base de datos externa;
- autenticación corporativa con Entra ID;
- despliegue en Azure;
- observabilidad distribuida avanzada;
- carga masiva y virtualización de listas.

Estos puntos pueden convertirse en una ampliación posterior, después de cerrar el nivel profesional base.
