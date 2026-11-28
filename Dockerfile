# Build & Runtime stage for Cloudflare Pages Functions + Local D1 (workerd requires glibc)
FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends curl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN npm install -g npm@11.7.0

COPY package.json ./
RUN npm install --no-audit --no-fund

COPY . .

ARG VITE_DEMO_MODE=true
ENV VITE_DEMO_MODE=$VITE_DEMO_MODE

RUN sed -i 's/\r$//' scripts/start-cloudflare-local.sh \
  && chmod +x scripts/start-cloudflare-local.sh \
  && npm run build

EXPOSE 3000

CMD ["sh", "scripts/start-cloudflare-local.sh"]
