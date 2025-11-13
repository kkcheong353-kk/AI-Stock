#!/usr/bin/env node

// 簡單測試獨立虛擬模式功能的腳本

const { spawn } = require("child_process");
const path = require("path");
const http = require("http");

console.log("🧪 測試獨立虛擬模式功能\n");

// 測試案例：只有市場分析為真實模式，其他為虛擬模式
const testEnv = {
    VIRTUAL_MODE_MARKET: "false", // 真實模式
    VIRTUAL_MODE_NEWS: "true", // 虛擬模式
    VIRTUAL_MODE_FUNDAMENTALS: "true", // 虛擬模式
    VIRTUAL_MODE_DECISION: "true", // 虛擬模式
};

console.log("📋 測試案例: 只有市場分析為真實模式，其他為虛擬模式");
console.log("   環境變數:", testEnv);

async function runTest() {
    return new Promise((resolve, reject) => {
        // 設置環境變數
        const env = { ...process.env, ...testEnv };

        console.log("\n🚀 啟動服務器...");

        // 啟動服務器
        const serverProcess = spawn("node", ["dist/server.js"], {
            cwd: path.join(__dirname),
            env: env,
            stdio: ["pipe", "pipe", "pipe"],
        });

        let output = "";
        let errorOutput = "";

        serverProcess.stdout.on("data", (data) => {
            const chunk = data.toString();
            output += chunk;
            console.log("📝 服務器輸出:", chunk.trim());
        });

        serverProcess.stderr.on("data", (data) => {
            const chunk = data.toString();
            errorOutput += chunk;
            console.log("⚠️ 服務器錯誤:", chunk.trim());
        });

        // 等待服務器啟動
        setTimeout(() => {
            console.log("\n📡 發送測試請求...");

            // 發送測試請求
            const options = {
                hostname: "localhost",
                port: 3000,
                path: "/analyze?ticker=AAPL&date=2024-01-15&requestId=test-virtual-modes",
                method: "GET",
                headers: {
                    Accept: "text/event-stream",
                },
            };

            const req = http.request(options, (res) => {
                console.log(`📥 響應狀態: ${res.statusCode}`);

                let responseData = "";
                let eventCount = 0;

                res.on("data", (chunk) => {
                    const chunkStr = chunk.toString();
                    responseData += chunkStr;
                    eventCount++;

                    // 解析 SSE 數據
                    if (chunkStr.includes("data: ")) {
                        try {
                            const jsonStr = chunkStr.replace("data: ", "").trim();
                            const eventData = JSON.parse(jsonStr);
                            console.log(`📊 事件 ${eventCount}: ${eventData.type}`, eventData.data ? "(有數據)" : "(無數據)");
                        } catch (e) {
                            console.log(`📊 事件 ${eventCount}: ${chunkStr.slice(0, 100)}...`);
                        }
                    }
                });

                res.on("end", () => {
                    console.log(`\n✅ 請求完成，收到 ${eventCount} 個事件，響應長度: ${responseData.length} 字符`);

                    // 分析輸出中的虛擬模式日誌
                    const virtualLogs = output.match(/VIRTUAL MODE/g) || [];
                    const realMarketLogs = output.match(/Starting market analysis[^V]/g) || []; // 不匹配 VIRTUAL
                    const realNewsLogs = output.match(/Starting news analysis[^V]/g) || [];
                    const realFundamentalsLogs = output.match(/Starting fundamentals analysis[^V]/g) || [];
                    const realDecisionLogs = output.match(/Starting decision making[^V]/g) || [];

                    console.log("\n📊 分析結果:");
                    console.log(`   虛擬模式日誌: ${virtualLogs.length}`);
                    console.log(`   市場分析（真實）: ${realMarketLogs.length}`);
                    console.log(`   新聞分析（真實）: ${realNewsLogs.length}`);
                    console.log(`   基本面分析（真實）: ${realFundamentalsLogs.length}`);
                    console.log(`   決策分析（真實）: ${realDecisionLogs.length}`);

                    // 關閉服務器
                    console.log("\n🛑 關閉服務器...");
                    serverProcess.kill("SIGTERM");

                    setTimeout(() => {
                        resolve({
                            virtualCount: virtualLogs.length,
                            realMarketCount: realMarketLogs.length,
                            realNewsCount: realNewsLogs.length,
                            realFundamentalsCount: realFundamentalsLogs.length,
                            realDecisionCount: realDecisionLogs.length,
                            success: true,
                        });
                    }, 1000);
                });
            });

            req.on("error", (err) => {
                console.log(`❌ 請求失敗: ${err.message}`);
                serverProcess.kill("SIGTERM");
                resolve({
                    error: err.message,
                    success: false,
                });
            });

            req.setTimeout(60000, () => {
                // 60秒超時
                console.log(`⏰ 請求超時`);
                req.destroy();
                serverProcess.kill("SIGTERM");
                resolve({
                    error: "timeout",
                    success: false,
                });
            });

            req.end();
        }, 3000); // 等待3秒讓服務器啟動

        // 如果服務器啟動失敗
        serverProcess.on("error", (err) => {
            console.log(`❌ 服務器啟動失敗: ${err.message}`);
            resolve({
                error: err.message,
                success: false,
            });
        });

        // 10秒後強制結束測試
        setTimeout(() => {
            console.log("\n⏰ 測試超時，強制結束");
            serverProcess.kill("SIGTERM");
            resolve({
                error: "test timeout",
                success: false,
            });
        }, 70000);
    });
}

async function main() {
    try {
        const result = await runTest();

        console.log("\n📋 最終結果:");
        console.log("=".repeat(50));

        if (result.success) {
            console.log("✅ 測試成功！");
            console.log(`   預期: 市場分析應為真實模式，其他應為虛擬模式`);
            console.log(`   結果: 市場分析=${result.realMarketCount}, 虛擬模式=${result.virtualCount}`);

            if (result.realMarketCount > 0 && result.virtualCount >= 3) {
                console.log("🎉 獨立虛擬模式功能正常工作！");
            } else {
                console.log("⚠️ 虛擬模式行為可能不正確，請檢查日誌");
            }
        } else {
            console.log(`❌ 測試失敗: ${result.error}`);
        }
    } catch (error) {
        console.log(`💥 測試過程中發生錯誤: ${error.message}`);
    }

    console.log("\n🏁 測試完成");
}

main();
