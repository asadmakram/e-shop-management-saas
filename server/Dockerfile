FROM node:20-slim

WORKDIR /app

COPY package.json package-lock.json pnpm-workspace.yaml ./
COPY server/package.json ./server/
COPY web/package.json ./web/
COPY packages/shared/package.json ./packages/shared/
COPY server/prisma ./server/prisma

RUN apt-get update -y \
  && apt-get install -y openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

RUN npm install && npx prisma generate --schema=server/prisma/schema.prisma

COPY . .

WORKDIR /app/server

EXPOSE 4000
CMD ["npm", "run", "dev", "--workspace", "@eshop/server"]
