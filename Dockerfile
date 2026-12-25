FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && mkdir /data && chown node /data
COPY dist ./dist
COPY server.cjs ./
ENV HOST=0.0.0.0 DB_FILE=/data/tenora.sqlite
USER node
EXPOSE 3000
CMD ["node","server.cjs"]
