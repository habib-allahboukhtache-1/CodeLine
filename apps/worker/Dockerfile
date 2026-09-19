FROM node:20-alpine

# Install Docker CLI for interacting with the Docker daemon from inside the container
RUN apk add --no-cache docker-cli

WORKDIR /app
COPY package.json ./
COPY prisma ./prisma
COPY apps/worker ./apps/worker

RUN npm install --workspace=apps/worker
RUN npx prisma@5 generate

WORKDIR /app/apps/worker
RUN npm run build

CMD ["npm", "start"]
