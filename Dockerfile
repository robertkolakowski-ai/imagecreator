FROM node:22-alpine

WORKDIR /app

# Installer alle avhengigheter (inkl. dev) fordi build og tsx-runtime trenger dem.
COPY package.json package-lock.json ./
RUN npm ci

COPY --chown=node:node . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000

# Kjør som non-root bruker i container.
USER node

EXPOSE 3000

CMD ["npm", "start"]
