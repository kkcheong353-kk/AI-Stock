# 部署指南

## 生產環境部署

### 1. 環境準備

**伺服器需求**:

-   Ubuntu 20.04 或更高版本
-   Node.js v18+
-   MongoDB v5.0+
-   至少 2GB RAM
-   至少 10GB 磁碟空間

### 2. 安裝依賴

```bash
# 更新系統
sudo apt update && sudo apt upgrade -y

# 安裝 Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 安裝 MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-5.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/5.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-5.0.list
sudo apt update
sudo apt install -y mongodb-org

# 啟動 MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod
```

### 3. 部署應用

```bash
# Clone 專案
git clone https://github.com/your-repo/trading-agent.git
cd trading-agent/server

# 安裝依賴
npm install --production

# 建置
npm run build
```

### 4. 配置環境變數

建立 `.env.production`:

```bash
NODE_ENV=production
PORT=3000
MONGODB_URI=mongodb://localhost:27017/trading-agent
JWT_SECRET=your-production-secret-key
# ... 其他配置 ...
```

### 5. 使用 PM2 管理程序

```bash
# 安裝 PM2
npm install -g pm2

# 啟動應用
pm2 start dist/server.js --name trading-agent

# 設定開機自動啟動
pm2 startup
pm2 save
```

### 6. 設定 Nginx 反向代理

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 7. 設定 SSL (Let's Encrypt)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com
```

## Docker 部署

### Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["node", "dist/server.js"]
```

### docker-compose.yml

```yaml
version: "3.8"

services:
    app:
        build: .
        ports:
            - "3000:3000"
        environment:
            - NODE_ENV=production
            - MONGODB_URI=mongodb://mongo:27017/trading-agent
        depends_on:
            - mongo

    mongo:
        image: mongo:5.0
        volumes:
            - mongo-data:/data/db

volumes:
    mongo-data:
```

### 啟動

```bash
docker-compose up -d
```

## 監控與日誌

### PM2 監控

```bash
pm2 monit
pm2 logs trading-agent
```

### 日誌管理

使用 PM2 日誌輪替:

```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

## 備份策略

### MongoDB 備份

```bash
# 建立備份腳本
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
mongodump --db trading-agent --out /backup/mongodb_$DATE
```

### 自動備份 (Cron)

```bash
# 每天凌晨 2 點備份
0 2 * * * /path/to/backup-script.sh
```

## 效能優化

1. **啟用 MongoDB 索引**: 確保所有資料模型的索引已建立
2. **快取配置**: 調整快取策略以減少 API 呼叫
3. **負載平衡**: 使用 Nginx 或 HAProxy 進行負載平衡
4. **CDN**: 使用 CDN 加速靜態資源

## 安全性

1. **防火牆**: 只開放必要的 Port (80, 443)
2. **定期更新**: 定期更新系統和依賴套件
3. **環境變數**: 不要將敏感資訊提交到 Git
4. **HTTPS**: 強制使用 HTTPS

## 相關文檔

-   [快速開始](./getting-started.md)
-   [後端架構概覽](../architecture/overview.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
