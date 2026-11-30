# Lab 30 - Refactor de interfaces (herencia múltiple con `extends`)

Aplicación «Gestión de Usuarios» (copia del Lab 26, Angular 20.3) con el modelo de usuario descompuesto en interfaces atómicas reutilizables. Solo cambia `src/app/interfaces/user.ts` (más una spec nueva); el resto del código no se toca.

> El enunciado (`Lab 30.md`) parte del modelo de JSONPlaceholder en bruto (`Usuario` con `address`, `company`, ...). La app del curso usa un modelo ya normalizado (`UserInterface`, plano), así que el refactor se aplica a ese modelo.

## Interfaces

| Enunciado | Aquí | Contenido |
|---|---|---|
| `Entidad` | `Entidad` | `id` |
| `InformacionPersonal` (`name`, `username`) | `InformacionPersonal` | `firstName`, `lastName` |
| `DatosContacto` | `DatosContacto` | `email`, `phone`, `website` |
| `Direccion` | `Ubicacion` | `city` (la API solo aporta la ciudad) |
| `Empresa` | `DatosLaborales` | `company` |
| `NuevoUsuario extends InformacionPersonal, DatosContacto` | `UserFormData extends InformacionPersonal, DatosContacto, Ubicacion, DatosLaborales` | datos del formulario de alta/edición |
| `Usuario extends Entidad, InformacionPersonal, DatosContacto` | `UserInterface extends Entidad, UserFormData` | + `role?`, `avatar`, `createdAt`, `isLocal` |
| (forma de la API) | `ApiUser extends Entidad` con `ApiAddress` y `ApiCompany` | forma parcial de JSONPlaceholder |

Los nombres siguen los de la app (`UserInterface`, `UserFormData`, `ApiUser`) para no tocar los 20 ficheros que los importan.

## Adaptaciones respecto al enunciado

| Enunciado | Aquí | Motivo |
|---|---|---|
| `Geolocalizacion`, `address.geo`, `username` | No incluidos | La app no los usa; se añadirían campos sin función |
| `RespuestaPaginada<T>` y `RespuestaApiUsuarios` | No incluidos | La app no consume respuestas paginadas (solo lee `X-Total-Count`); quedarían sin usar |
| Interfaces de `Usuario` con `address`/`company` anidados | Campos planos `city`, `company` | El servicio ya normaliza la API |
| Angular 21 | Angular 20.3 | Versión del curso |

## Verificación

Verificado:
- `tsc --strict` (app y spec) sin errores.
- 168 de 168 tests (166 heredados del Lab 26 + 2 nuevos de `interfaces/user.spec.ts`, que comprueban que `UserInterface` es asignable a cada interfaz atómica y que `UserFormData` no exige los campos extra).
- `ng build` limpio; paquete inicial 320,34 kB, igual que el Lab 26 (las interfaces no existen en tiempo de ejecución).

Comandos: `npx tsc --noEmit --strict -p tsconfig.app.json` y `-p tsconfig.spec.json`, `npx ng test --watch=false --browsers=ChromeHeadless`, `npx ng build`.

No verificado: manualmente en el navegador (el comportamiento visible no cambia).
