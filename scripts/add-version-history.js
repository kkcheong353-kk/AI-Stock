/**
 * 批量為所有文檔加上版本歷史
 *
 * 此腳本會掃描指定目錄下的所有 .md 檔案,
 * 並在檔案末尾加上版本歷史區塊 (如果尚未存在)
 */

const fs = require("fs");
const path = require("path");

// 版本歷史模板
const VERSION_HISTORY_TEMPLATE = `
## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
`;

// 需要掃描的目錄
const DIRECTORIES = ["docs", "server/docs", "client/docs", ".agent"];

// 排除的檔案 (已經有版本歷史)
const EXCLUDE_FILES = [
    ".agent/standards/documentation.md", // 已手動更新
];

/**
 * 檢查檔案是否已包含版本歷史
 */
function hasVersionHistory(content) {
    return /##\s*版本歷史|##\s*Version\s*History/i.test(content);
}

/**
 * 為檔案加上版本歷史
 */
function addVersionHistory(filePath) {
    const content = fs.readFileSync(filePath, "utf-8");

    // 如果已有版本歷史,跳過
    if (hasVersionHistory(content)) {
        console.log(`⏭️  跳過 (已有版本歷史): ${filePath}`);
        return false;
    }

    // 在檔案末尾加上版本歷史
    const updatedContent = content.trimEnd() + "\n" + VERSION_HISTORY_TEMPLATE;

    fs.writeFileSync(filePath, updatedContent, "utf-8");
    console.log(`✅ 已更新: ${filePath}`);
    return true;
}

/**
 * 遞迴掃描目錄
 */
function scanDirectory(dir, baseDir = "") {
    const items = fs.readdirSync(dir);
    let updatedCount = 0;

    for (const item of items) {
        const fullPath = path.join(dir, item);
        const relativePath = path.join(baseDir, item).replace(/\\/g, "/");

        // 跳過排除的檔案
        if (EXCLUDE_FILES.includes(relativePath)) {
            console.log(`⏭️  跳過 (排除清單): ${relativePath}`);
            continue;
        }

        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
            // 遞迴處理子目錄
            updatedCount += scanDirectory(fullPath, relativePath);
        } else if (stat.isFile() && item.endsWith(".md")) {
            // 處理 .md 檔案
            if (addVersionHistory(fullPath)) {
                updatedCount++;
            }
        }
    }

    return updatedCount;
}

/**
 * 主函式
 */
function main() {
    console.log("🚀 開始批量加上版本歷史...\n");

    let totalUpdated = 0;

    for (const dir of DIRECTORIES) {
        if (fs.existsSync(dir)) {
            console.log(`\n📁 掃描目錄: ${dir}`);
            const updated = scanDirectory(dir, dir);
            totalUpdated += updated;
        } else {
            console.log(`⚠️  目錄不存在: ${dir}`);
        }
    }

    console.log(`\n\n✨ 完成! 共更新了 ${totalUpdated} 個檔案`);
}

// 執行
main();
