# Stage 1: Build the Client
FROM node:18-alpine AS client-build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

# Stage 2: Setup the Server
FROM node:18-alpine
WORKDIR /app

# Install build dependencies for sqlite3
RUN apk add --no-cache python3 make g++

# Copy Server Dependencies
COPY nakama/package*.json ./
RUN npm install --production

# Copy Server Code
COPY nakama/ ./

# Copy Client Build from Stage 1 to Server's public folder
COPY --from=client-build /app/client/dist ./public

# Expose Port
EXPOSE 5000

# Start Server
CMD ["node", "index.js"]
