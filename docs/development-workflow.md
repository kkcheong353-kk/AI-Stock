# 開發流程

## Git 工作流程

### 分支策略

-   `main`: 生產環境分支
-   `develop`: 開發分支
-   `feature/*`: 功能分支
-   `bugfix/*`: 錯誤修復分支

### 開發流程

1. 從 `develop` 建立功能分支
2. 開發功能
3. 提交 Commit
4. 建立 Pull Request
5. Code Review
6. 合併到 `develop`
7. 測試通過後合併到 `main`

## Commit 規範

使用 Conventional Commits:

```
feat: 新增功能
fix: 修復錯誤
docs: 文檔更新
style: 程式碼格式調整
refactor: 重構
test: 測試
chore: 其他變更
```

**範例**:

```
feat: 新增股票搜尋自動完成功能
fix: 修復 SSE 連線斷線問題
docs: 更新 API 文檔
```

## Code Review 流程

1. 檢查程式碼品質
2. 檢查測試覆蓋率
3. 檢查文檔是否更新
4. 檢查是否符合編碼規範

## 測試

-   單元測試
-   整合測試
-   E2E 測試

相關文檔: [貢獻指南](./contributing.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
