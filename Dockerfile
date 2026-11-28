# Imagen de producción de Fiadito (Railway): un solo servicio.
# La API NestJS sirve /api, /uploads y el frontend React ya compilado (carpeta public).
# Para desarrollo local se sigue usando docker-compose.yml.

# ---- 1) Compilar el frontend (React + Vite) ----
FROM node:22-alpine AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---- 2) API NestJS + frontend compilado ----
FROM node:22-alpine
# Prisma necesita OpenSSL en Alpine.
RUN apk add --no-cache openssl
WORKDIR /app
ENV TZ=America/Lima

COPY backend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY backend/ ./
RUN npx prisma generate && npm run build
COPY --from=web /web/dist ./public

EXPOSE 3000
# Al arrancar: aplica migraciones; si RUN_SEED=true carga los datos de demostración (upsert, no duplica).
CMD ["sh", "-c", "npx prisma migrate deploy && if [ \"$RUN_SEED\" = \"true\" ]; then npx prisma db seed; fi && node dist/main"]
