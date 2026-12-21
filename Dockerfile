FROM node:24-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN chown node:node /app
USER node

FROM base AS build
COPY --chown=node:node package*.json ./
COPY --chown=node:node prisma ./prisma
RUN npm ci && ./node_modules/.bin/prisma generate
COPY --chown=node:node vite.config.js ./
COPY --chown=node:node client ./client
RUN npm run build && npm prune --omit=dev

FROM base AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --chown=node:node package.json api.mjs accounts.mjs chat.mjs jobs.mjs portfolio.mjs repository.mjs app.js index.html ./
EXPOSE 3000
HEALTHCHECK --interval=20s --timeout=6s --start-period=40s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:'+process.env.PORT+'/readyz',{signal:AbortSignal.timeout(4500)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["sh","-c","./node_modules/.bin/prisma migrate deploy && exec node api.mjs"]
