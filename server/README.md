# Trading Agents - Node.js Server

## 數據路由系統

這個 Node.js 服務器實現了一個靈活的數據供應商路由系統，類似於 Python 版本的 `route_to_vendor` 函數。

### 主要功能

- **統一接口**：通過 `routeToVendor` 函數統一訪問不同的數據供應商
- **供應商管理**：支持動態註冊和管理多個數據供應商
- **備用機制**：當主要供應商失敗時自動切換到備用供應商
- **環境配置**：使用環境變數安全管理 API 金鑰

### 支持的供應商

#### Alpha Vantage
- **免費 API**：使用 `TIME_SERIES_DAILY` endpoint（免費版）
- **數據格式**：返回 CSV 格式的歷史股票數據
- **日期過濾**：支持按日期範圍過濾數據
- **配置**：需要設置 `ALPHA_VANTAGE_API_KEY` 環境變數

#### Yahoo Finance（備用）
- **備用供應商**：當 Alpha Vantage 不可用時使用
- **模擬實現**：目前返回模擬數據

### 使用方法

```javascript
import { routeToVendor } from './src/dataflows/interface.js';

// 獲取股票數據
const data = await routeToVendor('alpha_vantage', 'getStock', {
  symbol: 'AAPL',
  startDate: '2024-01-01',
  endDate: '2024-01-05'
});

console.log(data); // CSV 格式的股票數據
```

### 環境設置

1. 複製環境變數模板：
   ```bash
   cp .env.example .env
   ```

2. 編輯 `.env` 文件，添加你的 API 金鑰：
   ```
   ALPHA_VANTAGE_API_KEY=你的API金鑰
   ```

### 測試

運行測試腳本驗證路由系統：
```bash
node scripts/test-routing.js
```

### 架構

```
src/
├── dataflows/
│   ├── interface.ts          # 路由接口和供應商管理
│   ├── alpha_vantage.ts      # Alpha Vantage 供應商註冊
│   ├── alpha_vantage_stock.ts # Alpha Vantage 股票數據實現
│   ├── alpha_vantage_common.ts # Alpha Vantage 通用工具
│   └── yfinance.ts           # Yahoo Finance 備用供應商
├── agents/
│   └── utils/
│       └── core_stock_tools.ts # 工具集成
└── server.ts                 # 主服務器文件
```

### 與 Python 版本的兼容性

這個實現與 Python 版本的 `route_to_vendor` 函數保持一致的接口和數據格式，確保了跨語言的兼容性。