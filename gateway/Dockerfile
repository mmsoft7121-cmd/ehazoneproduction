FROM node:18-bullseye
WORKDIR /usr/src/gateway
COPY package.json package-lock.json* ./
RUN npm ci --production=false || true
COPY . .
EXPOSE 0
CMD ["node","index.js"]
