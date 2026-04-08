FROM node:20-slim

WORKDIR /app

COPY package.json package-lock.json pnpm-workspace.yaml ./
COPY server/package.json ./server/
COPY web/package.json ./web/
COPY packages/shared/package.json ./packages/shared/

RUN npm install

COPY . .

WORKDIR /app/web

EXPOSE 5173
CMD ["npm", "run", "dev", "--workspace", "@eshop/web"]
