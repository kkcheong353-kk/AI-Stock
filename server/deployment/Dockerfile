# Production Dockerfile - 使用已建置的 dist 目錄
FROM mcr.microsoft.com/playwright:v1.49.0-jammy

WORKDIR /app

# 複製 package files
COPY package*.json ./

# 安裝 production dependencies (使用新語法)
RUN npm ci --omit=dev

# 複製已建置的 dist 目錄
COPY dist ./dist

# Expose port
EXPOSE 8080

# Start command
CMD ["node", "dist/server.js"]
