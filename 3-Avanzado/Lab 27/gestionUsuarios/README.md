# Lab 27 - Despliegue con Docker / Podman

Aplicación «Gestión de Usuarios» (copia del Lab 26, Angular 20.3) empaquetada en una imagen multi-stage: Node compila y nginx sirve los estáticos. El código de la app no cambia; solo se añaden los ficheros de contenedor.

> El enunciado del Lab 28 era el mismo documento que el del Lab 27 (sin la sección «Recursos adicionales») y se retiró del repositorio; este lab cubre ambos.

## Ficheros añadidos

| Fichero | Función |
|---|---|
| `Dockerfile` | Stage `builder` (`node:20-alpine`, `npm ci` + `npm run build`) y stage final `nginx:alpine` con `dist/gestionUsuarios/browser` |
| `nginx.conf` | gzip, `/health` (200 `ok`), caché 1 año para assets con hash, `index.html` sin caché, fallback SPA (`try_files ... /index.html`) |
| `docker-compose.yml` | Servicio `gestion-usuarios-app`, puerto `127.0.0.1:8080:80`, healthcheck sobre `/health` |
| `.dockerignore` | Excluye `node_modules`, `dist`, `.angular`, etc. |
| `package-lock.json` | Lock autónomo del proyecto (necesario para `npm ci` dentro del contexto de build) |

## Uso

```bash
# Docker                                   # Podman
docker build -t gestion-usuarios-app .     podman build -t gestion-usuarios-app .
docker run -d -p 127.0.0.1:8080:80 --name gestion-usuarios gestion-usuarios-app
docker compose up -d --build               podman compose up -d --build
```

App en <http://localhost:8080>; salud en <http://localhost:8080/health>.

El contenedor solo sirve la parte estática. El navegador detecta el backend local en `http://localhost:8000` (CORS permitido para cualquier puerto de `localhost`) y, si no responde, usa JSONPlaceholder.

## Adaptaciones respecto al enunciado

| Enunciado | Aquí | Motivo |
|---|---|---|
| `npm ci --only=production` | `npm ci` completo | El build necesita `@angular/build`, `@angular/cli` y `typescript` (devDependencies) |
| `dist/gestion-usuarios-app/browser` | `dist/gestionUsuarios/browser` | Nombre real del proyecto en `angular.json` |
| Sin config de nginx, pero HEALTHCHECK a `/health` | `nginx.conf` con `/health` y fallback SPA | Sin ello `/health` y recargar `/users` darían 404 |
| `version: '3.8'`, puerto 80 | Sin `version`, puerto 8080 | `version` está obsoleto; 80 suele estar ocupado |
| Angular 21 | Angular 20.3 | Versión del curso |
| «Opción 2» de Dockerfile | No duplicada | Es idéntica a la opción 1 |

## Verificación

Verificado:
- `tsc --strict` (app y spec) sin errores, 166 de 166 tests, `ng build` limpio.
- Con Podman 5.8.10 (máquina WSL2): `podman build -t gestion-usuarios-app .` correcto (imagen final de 70,9 MB, `npm ci` y `ng build` dentro del contenedor) y `podman run -d -p 127.0.0.1:8080:80` arranca nginx sin errores y responde en `http://localhost:8080` desde Windows.
- `nginx.conf` en ejecución: `/health` responde 200 `ok`; `/`, `/users`, `/users/add` y rutas inexistentes devuelven `index.html` (fallback SPA); `index.html` con `no-cache`; el `main-*.js` con hash con `max-age=31536000, immutable` y gzip.

No verificado:
- `podman compose up` / `docker compose` (no se ha ejecutado `docker-compose.yml`).
- Docker (solo se ha probado con Podman).
- La app cargada en un navegador desde el contenedor.

## Notas de Podman en Windows

- **HEALTHCHECK ignorado:** Podman construye por defecto en formato OCI y avisa de que el `HEALTHCHECK` del Dockerfile se ignora. Para conservarlo: `podman build --format docker -t gestion-usuarios-app .`.
- **Publicar en `127.0.0.1`:** con `-p 8080:80` (equivale a `0.0.0.0:8080`) `http://localhost:8080` no respondía desde Windows en la prueba: `wslrelay` escuchaba solo en `::1` y cerraba la conexión, aunque el contenedor estaba sano (dentro de la VM `curl` daba `ok`). Ni `wsl --shutdown` ni `podman machine set --user-mode-networking` lo arreglaron; sí funcionó enlazar el puerto a `127.0.0.1` (`-p 127.0.0.1:8080:80`), y además no lo expone a la red local. La máquina Podman se dejó con `--user-mode-networking` por esas pruebas.
- **CORS:** servida por la IP de la VM (`172.18.x.x`), el backend de `localhost:8000` no permite ese origen; por `localhost:8080` sí (comprobado con `curl` y cabecera `Origin`).
