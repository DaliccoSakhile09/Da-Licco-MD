FROM node:20-bookworm-slim

RUN apt-get update && apt-get install -y \
    python3 python3-pip ffmpeg curl \
    && pip3 install --break-system-packages -U yt-dlp \
    && yt-dlp --version \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .

CMD ["node", "index.js"]
