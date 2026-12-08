FROM node:22-alpine

WORKDIR /app

# Install only production dependencies to keep image small
COPY package.json ./
RUN npm install --omit=dev

# Copy application source and static frontend
COPY src ./src
COPY public ./public

ENV NODE_ENV=production
ENV PORT=5000
ENV APP_VERSION=1.0.0

EXPOSE 5000

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/api/health || exit 1

CMD ["node", "src/server.js"]
