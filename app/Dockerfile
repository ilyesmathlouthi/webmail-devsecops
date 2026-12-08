FROM node:20-alpine
WORKDIR /usr/src/app
RUN npm install -g npm@latest
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
EXPOSE 3000
USER node
CMD ["node", "server.js"]