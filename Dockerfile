FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

ARG VITE_USE_MOCK_API=true
ARG VITE_CATALOG_MODE=audius
ARG VITE_AUDIUS_API_BASE_URL=https://api.audius.co/v1
ARG VITE_API_BASE_URL=
ARG VITE_APP_NAME=VOKTRA-Desktop

ENV VITE_USE_MOCK_API=$VITE_USE_MOCK_API \
    VITE_CATALOG_MODE=$VITE_CATALOG_MODE \
    VITE_AUDIUS_API_BASE_URL=$VITE_AUDIUS_API_BASE_URL \
    VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_APP_NAME=$VITE_APP_NAME

COPY . .
RUN npm run build

FROM nginx:1.27-alpine AS runner

RUN sed -i 's|/var/run/nginx.pid|/tmp/nginx.pid|g' /etc/nginx/nginx.conf \
    && sed -i 's|user  nginx;|# user nginx;|g' /etc/nginx/nginx.conf \
    && mkdir -p /etc/nginx/snippets /var/cache/nginx /var/log/nginx /tmp \
    && chown -R nginx:nginx /var/cache/nginx /var/log/nginx /etc/nginx/conf.d /tmp /usr/share/nginx/html

COPY deploy/security-headers.conf /etc/nginx/snippets/voktra-security-headers.conf
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder --chown=nginx:nginx /app/dist /usr/share/nginx/html

USER nginx

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
