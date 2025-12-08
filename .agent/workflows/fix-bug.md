---
description: 修復錯誤的標準流程
---

# 錯誤修復工作流程

## 概述

此 workflow 用於修復 Trading Agent 專案中的錯誤,確保問題被正確解決且不引入新問題。

---

## 步驟

### 1. 重現錯誤

-   確認錯誤確實存在
-   記錄重現步驟
-   記錄錯誤訊息和堆疊追蹤

### 2. 定位問題程式碼

-   使用錯誤訊息定位問題檔案
-   檢查相關程式碼邏輯
-   識別錯誤原因

### 3. 修復錯誤

-   修改問題程式碼
-   確保修復不會引入新問題
-   考慮邊界情況

### 4. 測試修復

-   驗證錯誤已修復
-   測試相關功能是否正常
-   測試邊界情況

### 5. 更新文檔 (如果需要)

如果修復涉及以下變更,需要更新文檔:

-   API 行為變更
-   資料模型變更
-   重要功能邏輯變更

### 6. 提交變更

使用規範的 commit message:

```bash
fix: [錯誤描述]

- [修復說明]
```

---

## 常見錯誤類型

### 前端錯誤

**症狀**:

-   畫面顯示錯誤
-   Console 出現錯誤訊息
-   功能無法正常運作

**定位方法**:

-   檢查瀏覽器 Console
-   檢查 Network 請求
-   檢查 Vue DevTools

**常見原因**:

-   API 回應格式不符預期
-   狀態管理錯誤
-   組件 Props 傳遞錯誤
-   路由配置錯誤

### 後端錯誤

**症狀**:

-   API 回傳錯誤
-   伺服器 Console 出現錯誤
-   資料庫操作失敗

**定位方法**:

-   檢查伺服器 Console
-   檢查錯誤堆疊追蹤
-   檢查資料庫日誌

**常見原因**:

-   資料驗證失敗
-   資料庫查詢錯誤
-   認證/授權問題
-   外部 API 呼叫失敗

### SSE 連線錯誤

**症狀**:

-   即時更新失效
-   連線斷開
-   事件未收到

**定位方法**:

-   檢查 Network EventStream
-   檢查伺服器 SSE 日誌
-   檢查 Token 是否有效

**常見原因**:

-   Token 過期
-   網路斷線
-   伺服器錯誤
-   事件監聽器未正確設定

---

## 範例

### 修復 SSE 斷線問題

**錯誤描述**: SSE 連線在 Token 過期後沒有自動重連

**重現步驟**:

1. 登入系統
2. 開始分析
3. 等待 15 分鐘 (Token 過期)
4. SSE 連線斷開且不會重連

**定位**:

-   檢查 `useWorkflow.ts`
-   發現 Token 過期時沒有重新取得 Token 並重連

**修復**:

```typescript
// client/src/composables/useWorkflow.ts

// 修復前
eventSource.onerror = () => {
    console.error("SSE error");
};

// 修復後
eventSource.onerror = async () => {
    console.error("SSE error, attempting reconnect...");

    // 檢查是否為 Token 過期
    const authStore = useAuthStore();
    if (!authStore.isAuthenticated) {
        // Token 過期,重新登入
        router.push("/login");
        return;
    }

    // 重新連線
    await reconnect();
};
```

**測試**:

-   ✅ Token 過期後自動重連
-   ✅ 重連成功後繼續接收事件
-   ✅ 如果認證失敗則導向登入頁

**提交**:

```bash
fix: 修復 SSE 連線在 Token 過期後不會重連的問題

- 新增 Token 過期檢查
- 實作自動重連機制
- Token 無效時導向登入頁
```

---

## 文檔更新檢查清單

### 如果修復涉及 API 變更

-   [ ] 更新 `server/docs/api/[相關檔案].md`
-   [ ] 說明 API 行為變更

### 如果修復涉及資料模型變更

-   [ ] 更新 `server/docs/architecture/data-models.md`

### 如果是重要錯誤修復

-   [ ] 在功能文檔中新增「已知問題」或「注意事項」章節
-   [ ] 說明錯誤原因和修復方式

---

## 注意事項

-   確保修復不會引入新問題
-   測試相關功能是否正常
-   考慮邊界情況和錯誤處理
-   如果是重要錯誤,在 commit message 中詳細說明

---

## 相關文檔

-   [一人開發規範](../.agent/standards/solo-dev.md)
-   [新增功能 Workflow](./add-feature.md)
-   [更新文檔 Workflow](./update-docs.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
