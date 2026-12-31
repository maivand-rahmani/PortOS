# PortOS as one image. Built by ops/portos, from the root of the repository.
# NEXT_PUBLIC_PORTFOLIO_ORIGIN is built into the page and its headers, so it is a build argument.
FROM node:22.24.0-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY packages ./packages
RUN npm ci --no-audit --no-fund
COPY . .
ARG NEXT_PUBLIC_PORTFOLIO_ORIGIN=""
ENV NEXT_PUBLIC_PORTFOLIO_ORIGIN=${NEXT_PUBLIC_PORTFOLIO_ORIGIN}
RUN npm run build && rm -rf .next/cache && npm prune --omit=dev --no-audit --no-fund

FROM node:22.24.0-alpine
WORKDIR /app
ARG NEXT_PUBLIC_PORTFOLIO_ORIGIN=""
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_PORTFOLIO_ORIGIN=${NEXT_PUBLIC_PORTFOLIO_ORIGIN}
COPY --from=build /app/package.json /app/next.config.mjs ./
# next.config.mjs reads it when the server starts.
COPY --from=build /app/src/apps/packages.generated.json ./src/apps/
COPY --from=build /app/node_modules ./node_modules
# node_modules links to the workspaces.
COPY --from=build /app/packages ./packages
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
# The docs app reads these files while the site runs.
COPY --from=build /app/docs ./docs
COPY ops/docker/health.mjs /ops/
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 CMD ["node", "/ops/health.mjs"]
CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", "3000"]
