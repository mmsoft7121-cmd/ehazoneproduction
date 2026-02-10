FROM node:18-bullseye

WORKDIR /usr/src/app

# Install build deps
COPY package.json package-lock.json* ./
RUN npm install

# Copy source
COPY . .

# Ensure entrypoint is executable
RUN chmod +x ./entrypoint.sh

# Build TypeScript
RUN npm run build || true

EXPOSE 4000

CMD ["/bin/sh","/usr/src/app/entrypoint.sh"]
