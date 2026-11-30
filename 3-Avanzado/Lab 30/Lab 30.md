# Creación de la interfaz

Vamos a refactorizar nuestra modelo de entidad en varios modelos de entidad.

<!-- embedme ../../../.labs/Revamping/Interfaces/inicio_lab/gestion-usuarios-app/src/app/models/usuario.model.ts -->

```ts
export interface Usuario {
  id: number;
  name: string;
  username: string;
  email: string;
  address: {
    street: string;
    suite: string;
    city: string;
    zipcode: string;
    geo: {
      lat: string;
      lng: string;
    };
  };
  phone: string;
  website: string;
  company: {
    name: string;
    catchPhrase: string;
    bs: string;
  };
  avatar?: string; // Campo adicional para avatar generado
}

export interface NuevoUsuario {
  name: string;
  username: string;
  email: string;
  phone: string;
  website: string;
}

export interface RespuestaApiUsuarios {
  data: Usuario[];
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}
```

para ello vamos a cambiar el código. Typescript no soporta herencia múltiple, solo se puede extender de una sola clase mediante el uso de la palbra reservada `extends`. Pero si se pueden implementar múltiples interfaces mediante la palabra reservada `implements`.

<!-- embedme ../../../.labs/Revamping/Interfaces/solucion_lab/gestion-usuarios-app/src/app/models/usuario.model.ts -->

```ts
// Interfaces atómicas base
export interface Geolocalizacion {
  lat: string;
  lng: string;
}

export interface Direccion {
  street: string;
  suite: string;
  city: string;
  zipcode: string;
  geo: Geolocalizacion;
}

export interface Empresa {
  name: string;
  catchPhrase: string;
  bs: string;
}

// Interfaz base para contacto
export interface DatosContacto {
  email: string;
  phone: string;
  website: string;
}

// Interfaz base para información personal
export interface InformacionPersonal {
  name: string;
  username: string;
}

// Interfaz base para entidades con ID
export interface Entidad {
  id: number;
}

// Usuario completo con herencia múltiple
export interface Usuario extends Entidad, InformacionPersonal, DatosContacto {
  address: Direccion;
  company: Empresa;
  avatar?: string; // Campo adicional para avatar generado
}

// Interfaz para crear usuarios (sin id, hereda de las bases)
export interface NuevoUsuario extends InformacionPersonal, DatosContacto {}

// Interfaz genérica para respuestas paginadas
export interface RespuestaPaginada<T> {
  data: T[];
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

// Alias específico para usuarios (mantiene compatibilidad)
export type RespuestaApiUsuarios = RespuestaPaginada<Usuario>;

```
