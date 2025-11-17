# Dockerfile for Cloud Run deployment
FROM node:18-slim

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY src ./src
COPY functions ./functions

# Expose port
EXPOSE 8080

# Set environment variable for port
ENV PORT=8080

# Run the scheduler agent
CMD ["node", "functions/scheduler-agent.js"]
