# ============================================
# Etapa 1: BUILD - compilar la aplicación Angular
# ============================================
FROM node:20-alpine AS builder

WORKDIR /app

# Primero solo los manifiestos: mientras no cambien, Docker reutiliza la capa de dependencias.
COPY package.json package-lock.json ./

# `npm ci` instala EXACTAMENTE lo que dice package-lock.json. Hay que instalar también las
# devDependencies (@angular/build, @angular/cli, typescript): sin ellas no se puede compilar.
RUN npm ci

# Código fuente (lo que .dockerignore no excluye) y compilación de producción.
COPY . .
RUN npm run build

# ============================================
# Etapa 2: RUNTIME - servir los ficheros estáticos con Nginx
# ============================================
FROM nginx:alpine

LABEL maintainer="Angular Course Team"
LABEL description="Gestión de usuarios - Angular 20 (Lab 27)"

# Configuración propia: fallback de la SPA a index.html, /health y caché de los ficheros con hash.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Solo el resultado de la compilación: la imagen final no lleva Node ni node_modules.
COPY --from=builder /app/dist/gestionUsuarios/browser /usr/share/nginx/html

EXPOSE 80

# 127.0.0.1 y no "localhost": en Alpine localhost puede resolverse a ::1 y nginx no escucha en IPv6.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
