# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Production stage
FROM node:22-alpine

WORKDIR /app

# Install dependencies for server runtime
COPY package*.json ./
RUN npm ci --only=production

# Copy built files from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/dist-local ./dist-local
COPY server ./server
COPY supabase ./supabase
COPY .env.example ./.env.example

# Expose port
EXPOSE 54380 5173

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:54380', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})" || exit 1

# Start command
CMD ["node", "server/start.mjs"]
