
FROM node:22-alpine

WORKDIR /app

RUN apk add --no-cache ca-certificates curl

RUN mkdir -p /app/certs && \
    curl -fsSL \
    https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem \
    -o /app/certs/rds-ca-bundle.pem

ENV NODE_EXTRA_CA_CERTS=/app/certs/rds-ca-bundle.pem

COPY package*.json ./

RUN npm install --omit=dev

COPY src ./src

CMD ["npm", "run", "start"]
