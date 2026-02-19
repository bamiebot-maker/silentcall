FROM node:18-slim

WORKDIR /app

# Install dependencies for TTS if needed (msedge-tts is pure node, but good to have slim)
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3001

CMD ["node", "index.js"]
