#!/usr/bin/env node

// 測試路由系統的腳本

// 加載環境變數
require("dotenv").config();

const { routeToVendor } = require("../dist/dataflows/interface");
// 導入供應商以註冊它們
require("../dist/dataflows/alpha_vantage");
require("../dist/dataflows/yfinance");

async function testRouting() {
    console.log("🧪 測試數據供應商路由系統\n");

    try {
        console.log("📊 測試 get_stock_data 路由...");
        const result = await routeToVendor("get_stock_data", "AAPL", "2024-01-01", "2024-01-05");
        console.log("✅ 路由成功！");
        console.log("📄 結果預覽:");
        //console.log(result.substring(0, 200) + '...\n');
        console.log(result);
    } catch (error) {
        console.log("❌ 路由失敗:", error.message);
        console.log("💡 請確保設置了 ALPHA_VANTAGE_API_KEY 環境變數\n");
    }
}

testRouting();
