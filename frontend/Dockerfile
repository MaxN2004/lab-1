# Контекст сборки — корень репозитория: образу нужны и frontend/, и nginx/default.conf
# Этап 1: сборка React в node — в итоговый образ node не попадает
FROM node:24-slim AS build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ARG APP_VERSION=dev
ENV VITE_APP_VERSION=$APP_VERSION
RUN npm run build

# Этап 2: nginx раздаёт собранные файлы и проксирует /api в Django
FROM nginx:1.29-alpine AS prod
RUN apk add --no-cache curl
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx/40-config.sh /docker-entrypoint.d/40-config.sh
RUN chmod +x /docker-entrypoint.d/40-config.sh
