ARG NODE_IMAGE=node:26.15.0-alpine
FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM ${NODE_IMAGE}
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY *.mjs package.json ./
ENV PORT=3000
EXPOSE 3000
USER node
CMD ["node", "server.mjs"]
