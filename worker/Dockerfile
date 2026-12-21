FROM node:22-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg espeak fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY shared ./shared
COPY lib ./lib
COPY bridge ./bridge
COPY worker ./worker
COPY scripts ./scripts
ENV NODE_ENV=production DATA_DIR=/tmp/studio-media PORT=10000
EXPOSE 10000
CMD ["node","scripts/daemon.js"]
