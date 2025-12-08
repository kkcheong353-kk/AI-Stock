# 部署指南

## 整體部署架構

```
Frontend (Vite Build) → Nginx → Backend (Node.js) → MongoDB
```

## 前端部署

### 建置

```bash
cd client
npm run build
```

### 部署到 Nginx

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    root /var/www/trading-agent/client/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:3000;
    }
}
```

## 後端部署

詳細說明請參考: [後端部署指南](../server/docs/guides/deployment.md)

## Docker Compose 部署

```yaml
version: "3.8"

services:
    frontend:
        build: ./client
        ports:
            - "80:80"

    backend:
        build: ./server
        ports:
            - "3000:3000"
        depends_on:
            - mongo

    mongo:
        image: mongo:5.0
        volumes:
            - mongo-data:/data/db

volumes:
    mongo-data:
```

相關文檔: [後端部署指南](../server/docs/guides/deployment.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
