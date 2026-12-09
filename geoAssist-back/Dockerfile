FROM node:22-alpine
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 5000
# -L = polling, needed for file watching on Docker bind mounts
CMD ["npx", "nodemon", "-L", "src/server.js"]
