import { HttpErrorResponse } from '@angular/common/http';
import { AppError } from '../models/tarea.model';

/** Texto que el backend (FastAPI) pone en `detail`: una cadena, o una lista de errores de validación. */
function detalle(cuerpo: unknown): string | undefined {
  const detail = (cuerpo as { detail?: unknown } | null)?.detail;
  if (typeof detail === 'string') {
    return detail;
  }
  if (Array.isArray(detail)) {
    const mensajes = detail
      .map((d) => (d as { msg?: unknown } | null)?.msg)
      .filter((m): m is string => typeof m === 'string');
    return mensajes.length > 0 ? mensajes.join('; ') : undefined;
  }
  return undefined;
}

/**
 * Convierte cualquier error en un `AppError` (`{ status, message }`): los componentes nunca ven un
 * `HttpErrorResponse` en bruto ni un `Error` suelto. Si ya es un `AppError`, lo devuelve igual.
 * @param error - Lo que llegó al `catchError`.
 */
export function aAppError(error: unknown): AppError {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return { status: 0, message: 'No se pudo conectar con el servidor' };
    }
    return { status: error.status, message: detalle(error.error) ?? `Error ${error.status} del servidor` };
  }
  if (typeof error === 'object' && error !== null && 'status' in error && 'message' in error) {
    return error as AppError;
  }
  return { status: 500, message: error instanceof Error ? error.message : 'Error desconocido' };
}
