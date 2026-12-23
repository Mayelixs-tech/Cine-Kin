FROM node:22-alpine

WORKDIR /app
COPY relay/cinetpay-relay.mjs ./relay/cinetpay-relay.mjs

ENV NODE_ENV=production
ENV PORT=8788
EXPOSE 8788

USER node
CMD ["node", "relay/cinetpay-relay.mjs"]
