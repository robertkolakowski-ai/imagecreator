# ---- Build-steg: full npm ci, bygger frontend (dist/) og bundler serveren til én ESM-fil ----
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build \
 && npx esbuild server/index.ts --bundle --platform=node --format=esm --target=node22 \
      --packages=external --outfile=dist-server/index.mjs

# ---- Runtime-steg: kun produksjonsavhengigheter, kjører node direkte som non-root ----
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Serveren løser ROOT som katalogen over dist-server/, så dist/ ligger ved siden av.
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/dist-server ./dist-server

USER node
EXPOSE 3000

CMD ["node", "dist-server/index.mjs"]
