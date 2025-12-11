/**
 * 本地設定介面 (儲存在 localStorage)
 * 這些是純用戶端的 UI 偏好設定
 */
export interface ILocalSettings {
    theme: "light" | "dark" | "system";
    language: "zh-TW" | "en-US";
}
