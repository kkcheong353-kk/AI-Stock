# Production Dockerfile - 使用已建置的 dist 目錄
FROM mcr.microsoft.com/playwright:v1.40.0-jammy

WORKDIR /app

# 複製 package files
COPY package*.json ./

# 安裝 production dependencies
RUN npm ci --only=production

# 複製已建置的 dist 目錄
COPY dist ./dist

# Expose port
EXPOSE 8080

# Start command
CMD ["node", "dist/server.js"]
