# Sistema de Acompanhamento de Estágio Supervisionado
# Imagem em dois estágios: o primeiro monta o React, o segundo roda o servidor Express (que também entrega o front).

# ---------- 1) build do front ----------
FROM node:24-alpine AS front
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---------- 2) servidor ----------
FROM node:24-alpine
ENV NODE_ENV=production \
    PORT=3333 \
    HOST=0.0.0.0 \
    DB_PATH=/dados/estagio.db \
    UPLOADS_DIR=/dados/uploads

# O servidor procura o front em ../../client/dist a partir de server/src
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev
COPY server/ ./
COPY --from=front /app/client/dist /app/client/dist

# /dados guarda o banco e os arquivos enviados (é o volume do compose)
RUN mkdir -p /dados && chown -R node:node /dados
USER node
VOLUME /dados
EXPOSE 3333

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:3333/ || exit 1

# O seed só popula se o banco estiver vazio, então é seguro rodar a cada início
CMD ["sh", "-c", "node src/db/seed.js && node src/index.js"]
