// Yahoo Finance fallback implementation
// Provides basic fallback data when Alpha Vantage is unavailable

import { registerVendor } from "@/integrations/interface";

// Simple Yahoo Finance simulation (in real implementation, use yahoo-finance2 or similar)
async function getStockData(symbol: string, startDate: string, endDate: string): Promise<string> {
    console.log(`📡 Fallback: Simulating Yahoo Finance data for ${symbol}`);

    // This is a mock implementation
    // In real implementation, you would use yahoo-finance2 npm package or similar

    const mockData = `股票 ${symbol} 的數據 (${startDate} 到 ${endDate}):

⚠️ 這是模擬數據 - Yahoo Finance API 需要額外的實現

| 日期 | 開盤價 | 最高價 | 最低價 | 收盤價 | 成交量 |
|------|--------|--------|--------|--------|----------|
| ${endDate} | $150.00 | $155.00 | $148.00 | $152.50 | 1,234,567 |
| ${new Date(new Date(endDate).getTime() - 86400000).toISOString().split("T")[0]} | $148.50 | $152.00 | $147.00 | $150.00 | 1,456,789 |

📊 總結:
- 數據點數量: 2 (模擬)
- 最新價格: $152.50
- 價格變化: +$2.50 (+1.67%)
- 平均成交量: 1,345,678

請配置 Alpha Vantage API 以獲取真實數據。`;

    return mockData;
}

// Register Yahoo Finance as fallback
registerVendor("yfinance", "get_stock_data", getStockData);

// Export for direct use if needed
export { getStockData };
