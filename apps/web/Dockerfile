FROM node:20-alpine

WORKDIR /app
COPY package.json ./
COPY apps/web ./apps/web

RUN npm install --workspace=apps/web

WORKDIR /app/apps/web
RUN npm run build

EXPOSE 3000
CMD ["npm", "start"]
