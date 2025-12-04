export interface AAStocksNewsItem {
    title: string;
    link: string;
    summary: string;
    time: string;
    content?: string;
    source: string;
}

// 公司基本資料
export interface AAStocksCompanyInfo {
    [key: string]: string;
}

// 關鍵財務指標
export interface AAStocksKeyMetrics {
    [key: string]: string;
}

// 財務報表項目
export interface AAStocksFinancialItem {
    name: string; // 項目名稱
    values: Record<string, string | number>; // 各期數值 { "2023/12": 1000, "2022/12": 900 }
}

// 財務報表 (損益表、資產負債表、現金流量表)
export interface AAStocksFinancialStatement {
    periods: string[]; // 期間列表 ["2023/12", "2022/12", "2021/12"]
    items: AAStocksFinancialItem[]; // 各項目數據
}

// 綜合基本面數據
export interface AAStocksFundamentals {
    companyInfo: AAStocksCompanyInfo;
    companyOverview: AAStocksCompanyInfo;
    keyMetrics: AAStocksKeyMetrics;
}
