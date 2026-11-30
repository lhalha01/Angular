# Gestión de usuarios con Reactive Forms (Lab 24)

Cuarto laboratorio del nivel Avanzado: **migración a Reactive Forms**. Parte de la copia del Lab 23 (que no se toca) y
conserva todo lo anterior (página `/observables`, `UserCard`, Signals).

- Angular **20.3**, componentes standalone, signals; RxJS 7.8
- Datos: JSONPlaceholder por defecto; con el backend local arrancado se detecta solo (como en el Lab 10.1)

## Instalación y ejecución

El proyecto comparte `node_modules` con el resto de laboratorios normales del nivel (workspace `3-Avanzado`):

```bash
cd 3-Avanzado
npm install

cd "Lab 24/gestionUsuarios"
npm start                 # http://localhost:4200/

# tests unitarios (necesitan Chrome o Chromium)
npx ng test --watch=false --browsers=ChromeHeadless

# compilación de producción
npm run build
```

## Qué cambia

| Pieza | Antes (Lab 23) | Ahora (Lab 24) |
| --- | --- | --- |
| `features/user-form` (alta **y** edición) | `FormsModule`, `[(ngModel)]`, `#f="ngForm"`, atributos `required`/`minlength`/`pattern` | `ReactiveFormsModule`: `FormGroup` tipado (`FormBuilder.nonNullable`), `formControlName`, validadores en la clase, `markAllAsTouched()`, `form.pending` |
| `services/custom-validators.service.ts` | No existía | `CustomValidators`: `telefonoValido()`, `urlValida()` (síncronos) y `emailUnico()` (asíncrono) |
| `features/user-list` (búsqueda) | `[ngModel]` + signal `term` | `FormGroup` `{ search, field }` con `valueChanges` → `debounceTime(300)` + `distinctUntilChanged` y desplegable «Nombre y email / Solo nombre / Solo email» + botón «Limpiar» |
| `pipes/filter-users-pipe.ts` | Filtra por nombre y email | Tercer parámetro opcional `field` (`'all'` por defecto, `'name'`, `'email'`) |
| `components/componente-reactivo` | Avatar sin `title` | Avatar con `[title]` con el nombre (accesibilidad) |
| `features/user-detail` | Editar y Eliminar | Muestra el **rol** y añade **Asignar rol**: modal con un `FormControl` obligatorio (`select` con los 5 roles) |
| `services/user.ts` | Sin rol | `assignRole(id, role)` (PATCH `{ role }`); `role` opcional en `UserInterface`; `ROLES` y `Role` en `interfaces/user.ts` |

### Formulario de usuario

- Un único `UserForm` sirve para crear y editar (como pedía el enunciado con «reutilizar `AgregarUsuario`»): recibe
  `initial` y `submitLabel`, y las rutas `/add-user` y `/users/:id/edit` ya existían desde el Lab 10.1.
- `ngOnInit` hace `form.reset(initial())`: el formulario trabaja sobre su propia copia y el usuario original no cambia
  hasta enviar.
- Los errores se enseñan cuando el campo se toca; al enviar con errores, `markAllAsTouched()` los muestra todos a la vez.
- **Validador asíncrono `emailUnico`:** consulta si otro usuario ya usa ese email (sobre los usuarios que carga
  `User.getUsers()`, que se guardan en memoria). Espera 500 ms antes de consultar (Angular cancela la validación anterior
  al cambiar el valor, así que actúa de *debounce*), muestra «Comprobando disponibilidad…», desactiva el botón mientras
  `form.pending` y no bloquea el formulario si la consulta falla. En una edición, el email del propio usuario no cuenta
  como repetido.
- El nombre y los apellidos se recortan (`trim`) antes de emitir, como antes.

### Asignar rol

- **El backend ya tiene el campo:** `role` es un dato de `/users` desde el esquema 5 (TalentHub), con cinco valores
  (`desarrollador`, `diseñador`, `qa`, `devops`, `manager`), valor por defecto `desarrollador` y validación (un rol
  inválido da HTTP 422). No ha hecho falta tocar el backend.
- El botón abre un modal con un `FormControl` obligatorio (un `select` con esos cinco roles, no texto libre como en el
  enunciado, porque el backend solo admite esos). Parte del rol actual, valida al tocar/enviar y, al confirmar, hace
  `PATCH /users/:id` con `{ role }`; el detalle se actualiza y se avisa con un toast. Si la API falla, el modal sigue abierto.
- Con JSONPlaceholder (sin backend) el PATCH es simulado: el rol solo vive en memoria mientras no se recargue la página.
  Esa API tampoco trae rol, así que se muestra «—» hasta asignarlo.
- Editar un usuario no pierde su rol (el formulario no lo envía y el backend edita con PATCH).

### Lista

- La búsqueda se aplica 300 ms después de dejar de teclear y solo si el valor cambió de verdad; el resultado se expone con
  `toSignal`, así que el resto de la lista (`filtered`, páginas, título de la pestaña) sigue siendo `computed`/`effect` y no
  hay suscripciones que limpiar. Cambiar el texto **o** el campo vuelve a la primera página.

## Adaptaciones respecto al enunciado

| Enunciado | Aquí | Motivo |
| --- | --- | --- |
| Nombres `AgregarUsuario`, `ListaUsuarios`, `UsuarioService`… | `UserForm`/`AddUser`/`UserEdit`, `UserList`, `User`… | Los de la aplicación del curso (Lab 10.1). |
| Campos `name`, `username`, `phone`, `website` | `firstName`, `lastName`, `email`, `phone`, `city`, `company`, `website` | Son los del formulario y del backend de este curso; no hay `username`. |
| `telefonoValido` con `^[0-9\-\+\(\)\s]+(x\|ext\.?\s*\d+)?$` | Mismos formatos que la base: `^[0-9+().\-xX ]{6,25}$` | El del enunciado rechaza los teléfonos con puntos de la API (`210.067.6132`). |
| `urlValida` con `new URL()` | Misma expresión regular que la base | Conserva el comportamiento ya probado (dominio con TLD, con o sin `http(s)://`). |
| `emailUnico` contra una lista fija (`admin@app.com`…) | Contra los usuarios cargados | Una lista inventada no sirve en una aplicación real; así el validador detecta duplicados de verdad. |
| `usuarioUnico()` | No se implementa | No hay `username`. |
| `actualizarUsuario()` en el servicio, ruta `/editar-usuario/:id` | Ya existían: `User.updateUser()` y `/users/:id/edit` | Heredados del Lab 10.1; no hay nada que añadir. |
| Botones «Asignar Rol», «Editar», «Eliminar» en el detalle | Los tres | «Asignar rol» usa el campo `role` que ya tiene el backend. |
| Modal con `rol` (texto), `comentario` y `vigencia` (desde/hasta, con validador de rango) | Solo el rol, como `select` | `comentario` y `vigencia` no existen en el backend; añadirlos requiere cambiar la API (se consulta antes). |
| Filtro con `takeUntilDestroyed(destroyRef)` y suscripción manual | `toSignal(valueChanges.pipe(...))` | Misma limpieza automática, sin `subscribe` y sin estado mutable (`usuariosFiltrados`). |
| Modal propio y `[disabled]="form.invalid"` | Se mantiene `confirm` y el botón solo se desactiva en `pending` | Con el botón activo el usuario ve los errores al enviar; el modal de borrado no es objeto de este laboratorio. |

## Verificación

- **153 tests correctos** (`ng test`, Chrome Headless): 107 heredados del Lab 23 (los de la búsqueda de la lista se
  adaptaron al *debounce* con `fakeAsync` y `tick(300)`) y **46 nuevos**:
  - `user-detail.spec.ts` y `user.spec.ts` (rol): modal cerrado/abierto, los cinco roles, error sin elegir rol, PATCH solo
    con `{ role }`, cierre y toast al terminar, fallo de la API, cancelar, reabrir con el rol actual; lectura del rol del
    backend (ignora valores no válidos), usuario local sin llamada a la API y que editar no pierde el rol.
  - `custom-validators.service.spec.ts`: teléfonos válidos/vacíos/inválidos, URLs, y `emailUnico` (espera, error,
    normalización a minúsculas, valor vacío y fallo de la consulta).
  - `user-form.spec.ts`: alta (errores al tocar, al enviar vacío, `trim` al emitir, estado pendiente con botón desactivado,
    email repetido) y edición (valores iniciales, su propio email permitido, email de otro usuario rechazado).
  - `user-list.spec.ts`: *debounce* (299 ms no filtra, 300 sí), solo cuenta el último valor, campo «Solo email»/«Solo nombre»,
    cambio de campo vuelve a la página 1 y «Limpiar».
  - `pipes.spec.ts`: el parámetro `field`.
- `npx tsc --noEmit --strict` sobre `tsconfig.app.json` y `tsconfig.spec.json`: sin errores.
- `ng build`: correcto, sin avisos.
- `npm audit --omit=dev`: 0 vulnerabilidades (mismas dependencias que el Lab 21).
- Contra el backend en marcha (`localhost:8000`): `GET /users/1` devuelve `role`; `PATCH {"role":"qa"}` lo guarda y
  `{"role":"admin"}` responde 422 (se restauró el valor original).

**No verificado:** recorrido manual en el navegador (formulario de alta y edición, desplegable de la
lista, *debounce* y el modal de asignar rol con el backend local).
