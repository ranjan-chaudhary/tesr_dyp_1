# Dockerfile (multi-stage) — builds native modules in a builder, produces a slim runtime image

# -----------------------
# Builder stage
# -----------------------
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

# Install build dependencies required to compile native modules (bcrypt, etc.)
# linux-headers sometimes needed for some native builds
RUN apk add --no-cache python3 make g++ linux-headers

# Copy only package files first for better cache
COPY package*.json ./

# Install all dependencies (including dev if any)
# Use --unsafe-perm to avoid permission issues when building native modules as root
RUN npm ci --unsafe-perm

# Copy source and build
COPY . .

# Build TypeScript
RUN npm run build

# -----------------------
# Final (runtime) stage
# -----------------------
FROM node:20-alpine AS runner

WORKDIR /usr/src/app

# Set NODE_ENV to production in runtime image (optional, but common)
ENV NODE_ENV=production

# Copy only the built app and installed node_modules from builder
COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/package*.json ./

# Expose port and start
EXPOSE 4000

CMD ["node", "dist/server.js"]
