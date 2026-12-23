FROM node:22-alpine
WORKDIR /app
COPY . .
ARG SERVICE
ENV SERVICE=$SERVICE
RUN mkdir /data && chown node /data
USER node
CMD node $SERVICE.js
