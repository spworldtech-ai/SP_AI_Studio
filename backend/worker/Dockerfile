FROM node:22-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg espeak fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY shared ./shared
COPY worker ./worker
COPY scripts/start-worker.js ./scripts/start-worker.js
ENV NODE_ENV=production DATA_DIR=/data PORT=10000
EXPOSE 10000
CMD ["node","scripts/start-worker.js"]
