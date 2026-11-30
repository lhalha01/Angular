/** Roles de un usuario: los mismos que valida el backend propio (`role` de `/users`). */
export const ROLES = ['desarrollador', 'diseñador', 'qa', 'devops', 'manager'] as const;
export type Role = (typeof ROLES)[number];

/** Interfaces atómicas: cada una agrupa un bloque de datos reutilizable. */

/** Identidad de la entidad. */
export interface Entidad {
  id: number;
}

/** Datos personales. */
export interface InformacionPersonal {
  firstName: string;
  lastName: string;
}

/** Datos de contacto. */
export interface DatosContacto {
  email: string;
  phone: string;
  website: string;
}

/** Ubicación del usuario (la API solo aporta la ciudad). */
export interface Ubicacion {
  city: string;
}

/** Datos laborales. */
export interface DatosLaborales {
  company: string;
}

/** Datos editables desde el formulario de alta / edición. */
export interface UserFormData
  extends InformacionPersonal, DatosContacto, Ubicacion, DatosLaborales {}

/** Usuario tal y como lo usa la aplicación (ya normalizado): entidad + datos del formulario + extras. */
export interface UserInterface extends Entidad, UserFormData {
  /** Rol asignado. JSONPlaceholder no lo tiene: queda sin definir hasta que se asigne uno. */
  role?: Role;
  /** URL generada dinámicamente (JSONPlaceholder no proporciona avatar). */
  avatar: string;
  /** Fecha de alta simulada: la API tampoco la proporciona. */
  createdAt: Date;
  /** true si el usuario solo existe en memoria (creado en esta sesión). */
  isLocal: boolean;
}

/** Dirección tal y como llega de la API (solo se usa la ciudad). */
export interface ApiAddress {
  city?: string;
}

/** Empresa tal y como llega de la API (solo se usa el nombre). */
export interface ApiCompany {
  name?: string;
}

/** Forma (parcial) de un usuario en la API de JSONPlaceholder. */
export interface ApiUser extends Entidad {
  name: string;
  email: string;
  phone?: string;
  website?: string;
  address?: ApiAddress;
  company?: ApiCompany;
  role?: string;
}
