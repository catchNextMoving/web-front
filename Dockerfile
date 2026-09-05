# syntax=docker/dockerfile:1.7

FROM node:22-alpine AS build

WORKDIR /app

ARG RELEASE_VERSION=0.0.0-dev
ARG VITE_GRAFANA_URL
ENV VITE_APP_VERSION=$RELEASE_VERSION \
    VITE_GRAFANA_URL=$VITE_GRAFANA_URL

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

RUN --mount=type=secret,id=frontend_prod_env,required=false \
    if [ -s /run/secrets/frontend_prod_env ]; then \
      cp /run/secrets/frontend_prod_env .env.production; \
    fi \
    && npm run build \
    && rm -f .env.production

FROM alpine:3.22 AS artifact

COPY --from=build /app/dist /dist

CMD ["true"]
