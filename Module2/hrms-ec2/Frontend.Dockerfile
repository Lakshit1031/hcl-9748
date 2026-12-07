FROM node:24-bookworm-slim AS build
WORKDIR /project
COPY hrmsFrontend/package*.json ./
RUN npm ci
COPY hrmsFrontend/ ./
RUN npm run build

FROM caddy:2-alpine
COPY --from=build /project/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile
