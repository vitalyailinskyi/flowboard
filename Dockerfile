# Stage 1: install everything, build the web app, cut out a standalone API
FROM node:24-slim AS build
RUN corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter web build
# A self-contained copy of the API with production dependencies only
RUN pnpm deploy --filter api --prod /out

# Stage 2: only what the server needs at runtime
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out .
COPY --from=build /app/apps/web/dist ./web
ENV WEB_DIST=/app/web
EXPOSE 4000
CMD ["node", "--import", "tsx", "src/index.ts"]
