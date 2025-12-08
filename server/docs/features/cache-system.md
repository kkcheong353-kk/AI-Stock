# 快取系統

## 概述

Trading Agent 的快取系統採用雙層架構:

1. **檔案系統快取**: 儲存原始 API 回應資料
2. **MongoDB 快取**: 儲存處理後的分析報告

快取系統支援 Phase-based 分離,可根據市場階段 (MarketPhase) 區分不同時段的資料。

## 快取策略

### Phase-based 快取分離

系統可以根據 `CACHE_USE_PHASE_SEPARATION` 配置決定是否使用階段分離:

-   **啟用** (`true`): 使用 `marketPhase` 區分快取 (例如: `pre_market`, `regular`, `after_hours`)
-   **停用** (`false`): 只使用 `phaseTimestamp` 作為版本控制

**範例**:

```
啟用階段分離:
cache/US/AAPL/2024-01-15/pre_market/news.json
cache/US/AAPL/2024-01-15/regular/news.json

停用階段分離:
cache/US/AAPL/2024-01-15/09:45/news.json
cache/US/AAPL/2024-01-15/14:30/news.json
```

## 檔案系統快取

### 快取路徑結構

```
cache/
├── US/
│   ├── AAPL/
│   │   ├── 2024-01-15/
│   │   │   ├── pre_market/          # 盤前階段
│   │   │   │   ├── stock.json
│   │   │   │   ├── news.json
│   │   │   │   └── fundamentals.json
│   │   │   ├── regular/             # 盤中階段
│   │   │   │   ├── stock.json
│   │   │   │   └── ...
│   │   │   └── after_hours/         # 盤後階段
│   │   │       └── ...
├── TW/
│   └── 2330/
│       └── ...
└── HK/
    └── 0700/
        └── ...
```

### 快取實作

```typescript
// server/src/integrations/common/cache.ts

export async function getCachedData<T>(cacheKey: CacheKey, fetchFn: () => Promise<T>, usePhaseForPath: boolean = true): Promise<T> {
    // 建立快取路徑
    const cachePath = buildCachePath(cacheKey, usePhaseForPath);

    // 檢查快取是否存在
    if (fs.existsSync(cachePath)) {
        const cached = JSON.parse(fs.readFileSync(cachePath, "utf-8"));
        console.log(`✅ Cache hit: ${cachePath}`);
        return cached;
    }

    // 快取未命中,呼叫 API
    console.log(`❌ Cache miss: ${cachePath}`);
    const data = await fetchFn();

    // 儲存到快取
    fs.mkdirSync(path.dirname(cachePath), { recursive: true });
    fs.writeFileSync(cachePath, JSON.stringify(data, null, 2));

    return data;
}

function buildCachePath(cacheKey: CacheKey, usePhaseForPath: boolean): string {
    const { marketType, ticker, tradingDateStr, marketPhase, phaseTimestamp, dataType } = cacheKey;

    if (usePhaseForPath && marketPhase) {
        // 使用 marketPhase 作為路徑
        return path.join(CACHE_DIR, marketType, ticker, tradingDateStr, marketPhase, `${dataType}.json`);
    } else {
        // 使用 phaseTimestamp 作為路徑
        return path.join(CACHE_DIR, marketType, ticker, tradingDateStr, phaseTimestamp, `${dataType}.json`);
    }
}
```

### 快取資料類型

系統快取以下類型的資料:

| 資料類型   | 檔案名稱            | 說明             |
| ---------- | ------------------- | ---------------- |
| 股票資料   | `stock.json`        | K 線圖、技術指標 |
| 新聞資料   | `news.json`         | 相關新聞         |
| 基本面資料 | `fundamentals.json` | 財報、營收       |

## MongoDB 快取

### AnalysisReport 快取

分析報告儲存在 MongoDB 中,可重複使用:

```typescript
// server/src/services/analysis/common.ts

export async function getCachedReport(ticker: string, tradingDate: Date, marketType: MarketType, analysisType: string, marketPhase?: MarketPhase, round?: number): Promise<AnalysisReport | null> {
    const query: any = {
        ticker,
        tradingDate,
        marketType,
        analysisType,
    };

    // 根據配置決定是否使用 marketPhase
    const usePhase = await getConfigValue<boolean>("CACHE_USE_PHASE_SEPARATION");
    if (usePhase && marketPhase) {
        query.marketPhase = marketPhase;
    }

    if (round !== undefined) {
        query.round = round;
    }

    return await AnalysisReport.findOne(query).sort({ createdAt: -1 });
}
```

### 快取索引

MongoDB 使用複合索引加速查詢:

```typescript
// server/src/models/AnalysisReport.ts

AnalysisReportSchema.index({
    ticker: 1,
    tradingDate: 1,
    analysisType: 1,
    round: 1,
});

AnalysisReportSchema.index({ marketPhase: 1 });
AnalysisReportSchema.index({ marketType: 1 });
```

## 快取失效策略

### 時間基礎失效

-   **檔案系統快取**: 不自動失效,由日期和階段區分
-   **MongoDB 快取**: 永久保存,除非手動刪除

### 手動清除快取

```bash
# 清除特定股票的快取
rm -rf cache/US/AAPL/

# 清除特定日期的快取
rm -rf cache/US/AAPL/2024-01-15/

# 清除所有快取
rm -rf cache/
```

## 快取配置

### 環境變數

```bash
# 是否使用階段分離快取
CACHE_USE_PHASE_SEPARATION=true
```

### 應用配置

```typescript
// 透過 AppConfig 動態調整
await AppConfig.updateOne(
    {},
    {
        CACHE_USE_PHASE_SEPARATION: true,
    }
);
```

## 快取效能

### 優點

1. **減少 API 呼叫**: 避免重複請求相同資料
2. **提升回應速度**: 直接從快取讀取,無需等待 API
3. **降低成本**: 減少 API 配額消耗
4. **提高可靠性**: API 失敗時可使用快取資料

### 快取命中率

系統會記錄快取命中率:

```typescript
console.log(`✅ Cache hit: ${cachePath}`); // 快取命中
console.log(`❌ Cache miss: ${cachePath}`); // 快取未命中
```

## 快取管理

### 查看快取大小

```bash
# Linux/Mac
du -sh cache/

# Windows
Get-ChildItem -Path cache -Recurse | Measure-Object -Property Length -Sum
```

### 快取清理建議

-   **定期清理**: 每月清理 30 天前的快取
-   **磁碟空間**: 監控快取目錄大小,避免佔用過多空間
-   **開發環境**: 可以隨時清除快取進行測試

## 相關文檔

-   [快取策略設計](../design/cache-strategy.md) - 快取策略詳細設計
-   [資料來源策略](../design/data-source-strategy.md) - 資料來源整合策略
-   [配置系統](./config-system.md) - CACHE_USE_PHASE_SEPARATION 配置
-   [AnalysisReport Model](../architecture/data-models.md#analysisreport-model) - 報告資料模型

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
