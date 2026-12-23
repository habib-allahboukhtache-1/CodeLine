FROM node:20-alpine

WORKDIR /app
COPY package.json ./
COPY apps/api ./apps/api

# Install workspace dependencies
RUN npm install --workspace=apps/api

WORKDIR /app/apps/api
RUN npm run build

EXPOSE 3001
CMD ["npm", "start"]
