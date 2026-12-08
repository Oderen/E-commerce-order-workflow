FROM node:22-alpine AS dev

WORKDIR /app

COPY package*.json ./
COPY . .
RUN npm install

################
## PRODUCTION ##
################
FROM node:22-alpine AS prod

WORKDIR /app

COPY --from=dev /app/package*.json ./
COPY --from=dev /app/node_modules ./node_modules
COPY --from=dev /app/dist ./dist

EXPOSE 3000
CMD ["node", "dist/index.js"]
