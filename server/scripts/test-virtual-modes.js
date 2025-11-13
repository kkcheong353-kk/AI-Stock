#!/usr/bin/env node

// 測試獨立虛擬模式功能的腳本
// 設置不同的環境變數組合來測試每個分析函數的虛擬模式

const { spawn } = require("child_process");
const path = require("path");

console.log("🧪 測試獨立虛擬模式功能\n");

// 測試案例：不同的虛擬模式組合
const testCases = [
    {
        name: "所有虛擬模式",
        env: {
            VIRTUAL_MODE_MARKET: "true",
            VIRTUAL_MODE_NEWS: "true",
            VIRTUAL_MODE_FUNDAMENTALS: "true",
            VIRTUAL_MODE_DECISION: "true",
        },
    },
    {
        name: "只有市場分析為真實模式",
        env: {
            VIRTUAL_MODE_MARKET: "false",
            VIRTUAL_MODE_NEWS: "true",
            VIRTUAL_MODE_FUNDAMENTALS: "true",
            VIRTUAL_MODE_DECISION: "true",
        },
    },
    {
        name: "只有新聞分析為真實模式",
        env: {
            VIRTUAL_MODE_MARKET: "true",
            VIRTUAL_MODE_NEWS: "false",
            VIRTUAL_MODE_FUNDAMENTALS: "true",
            VIRTUAL_MODE_DECISION: "true",
        },
    },
    {
        name: "只有基本面分析為真實模式",
        env: {
            VIRTUAL_MODE_MARKET: "true",
            VIRTUAL_MODE_NEWS: "true",
            VIRTUAL_MODE_FUNDAMENTALS: "false",
            VIRTUAL_MODE_DECISION: "true",
        },
    },
    {
        name: "只有決策分析為真實模式",
        env: {
            VIRTUAL_MODE_MARKET: "true",
            VIRTUAL_MODE_NEWS: "true",
            VIRTUAL_MODE_FUNDAMENTALS: "true",
            VIRTUAL_MODE_DECISION: "false",
        },
    },
    {
        name: "所有真實模式",
        env: {
            VIRTUAL_MODE_MARKET: "false",
            VIRTUAL_MODE_NEWS: "false",
            VIRTUAL_MODE_FUNDAMENTALS: "false",
            VIRTUAL_MODE_DECISION: "false",
        },
    },
];

async function runTest(testCase) {
    console.log(`\n📋 測試案例: ${testCase.name}`);
    console.log(`   環境變數:`, testCase.env);

    return new Promise((resolve, reject) => {
        // 設置環境變數
        const env = { ...process.env, ...testCase.env };

        // 啟動服務器
        const serverProcess = spawn("node", ["dist/server.js"], {
            cwd: path.join(__dirname, ".."),
            env: env,
            stdio: ["pipe", "pipe", "pipe"],
        });

        let output = "";
        let errorOutput = "";

        serverProcess.stdout.on("data", (data) => {
            output += data.toString();
        });

        serverProcess.stderr.on("data", (data) => {
            errorOutput += data.toString();
        });

        // 等待服務器啟動
        setTimeout(() => {
            // 發送測試請求
            const http = require("http");

            const options = {
                hostname: "localhost",
                port: 3000,
                path: "/analyze?ticker=AAPL&date=2024-01-15&requestId=test-" + Date.now(),
                method: "GET",
                headers: {
                    Accept: "text/event-stream",
                },
            };

            const req = http.request(options, (res) => {
                let responseData = "";

                res.on("data", (chunk) => {
                    responseData += chunk.toString();
                });

                res.on("end", () => {
                    console.log(`   ✅ 請求完成，響應長度: ${responseData.length} 字符`);

                    // 檢查虛擬模式日誌
                    const virtualLogs = output.match(/VIRTUAL MODE/g) || [];
                    const realLogs = output.match(/Starting (market|news|fundamentals|decision) analysis/g) || [];

                    console.log(`   📊 虛擬模式日誌數量: ${virtualLogs.length}`);
                    console.log(`   📊 真實模式日誌數量: ${realLogs.length}`);

                    // 關閉服務器
                    serverProcess.kill("SIGTERM");

                    setTimeout(() => {
                        resolve({
                            testCase: testCase.name,
                            virtualCount: virtualLogs.length,
                            realCount: realLogs.length,
                            success: true,
                        });
                    }, 1000);
                });
            });

            req.on("error", (err) => {
                console.log(`   ❌ 請求失敗: ${err.message}`);
                serverProcess.kill("SIGTERM");
                resolve({
                    testCase: testCase.name,
                    error: err.message,
                    success: false,
                });
            });

            req.setTimeout(30000, () => {
                console.log(`   ⏰ 請求超時`);
                req.destroy();
                serverProcess.kill("SIGTERM");
                resolve({
                    testCase: testCase.name,
                    error: "timeout",
                    success: false,
                });
            });

            req.end();
        }, 2000); // 等待2秒讓服務器啟動

        // 如果服務器啟動失敗
        serverProcess.on("error", (err) => {
            console.log(`   ❌ 服務器啟動失敗: ${err.message}`);
            resolve({
                testCase: testCase.name,
                error: err.message,
                success: false,
            });
        });
    });
}

async function runAllTests() {
    const results = [];

    for (const testCase of testCases) {
        const result = await runTest(testCase);
        results.push(result);

        // 在測試之間稍作等待
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    console.log("\n📊 測試結果總結:");
    console.log("=".repeat(60));

    results.forEach((result) => {
        if (result.success) {
            console.log(`✅ ${result.testCase}`);
            console.log(`   虛擬模式執行: ${result.virtualCount}, 真實模式執行: ${result.realCount}`);
        } else {
            console.log(`❌ ${result.testCase} - 失敗: ${result.error}`);
        }
        console.log("");
    });

    console.log("🎉 測試完成！");
}

runAllTests().catch(console.error);
