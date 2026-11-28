# Debian-slim (glibc) so n8n-mcp's native deps (better-sqlite3) work reliably.
FROM node:22-slim

WORKDIR /app

# Install deps first for better layer caching.
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

# App source.
COPY server ./server
COPY web ./web

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "server/index.js"]
