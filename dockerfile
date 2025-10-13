# -------------------------------------------------------
# 1️⃣ BUILD STAGE — install dependencies & build the app
# -------------------------------------------------------
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Copy dependency files
COPY package*.json ./

# Install dependencies (using clean cache)
RUN npm install

# Copy the rest of the app
COPY . .

# Build the Next.js app
RUN npm run build

# -------------------------------------------------------
# 2️⃣ RUN STAGE — smaller image for running the app
# -------------------------------------------------------
FROM node:18-alpine AS runner

# Set NODE_ENV to production
ENV NODE_ENV=production

# Create app directory
WORKDIR /app

# Copy only necessary files from builder stage
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules ./node_modules

# Expose the port (default Next.js port)
EXPOSE 3000

# Set environment variable for Next.js
ENV PORT=3000

# Start Next.js in production mode
CMD ["npm", "run", "dev"]
