FROM node:22-alpine

WORKDIR /app

# Installer alle avhengigheter (inkl. dev) fordi build og tsx-runtime trenger dem.
COPY package.json package-lock.json ./
RUN npm ci

COPY --chown=node:node . .
# Offentlige verdier som Vite bygger inn i nettsiden (tomme = ingen innlogging).
ARG VITE_SUPABASE_URL=
ARG VITE_SUPABASE_PUBLISHABLE_KEY=
ARG VITE_AUTH_EMAIL=
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000

# Kjør som non-root bruker i container.
USER node

EXPOSE 3000

CMD ["npm", "start"]
