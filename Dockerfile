FROM node:22-alpine
WORKDIR /app
COPY package.json ./package.json
COPY server.js ./server.js
COPY index.html ./index.html
ENV NODE_ENV=production
EXPOSE 4173
CMD ["npm", "start"]
