FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/shared/package.json packages/shared/package.json

RUN npm install

COPY . .

RUN npm run build --workspace @signalx-pro/shared
RUN npm run prisma:generate --workspace @signalx-pro/api
RUN npm run build --workspace @signalx-pro/api

FROM node:20-alpine
WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist

RUN mkdir -p /app/apps/api/uploads

EXPOSE 4000
WORKDIR /app/apps/api
CMD ["sh", "-c", "npx prisma db push && npm run seed && node dist/server.js"]

