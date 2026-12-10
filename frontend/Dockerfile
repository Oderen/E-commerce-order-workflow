FROM node:22-alpine AS dev

WORKDIR /app

COPY package*.json ./
COPY . .
RUN npm install

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]

################
## PRODUCTION ##
################
FROM node:22-alpine AS build

WORKDIR /app

COPY --from=dev /app ./
RUN npm run build

FROM nginx:alpine AS prod

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
