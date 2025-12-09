# Stock Management API Documentation

## Overview

This API allows administrators to manage the stock database, including creating, updating, deleting, and listing stocks.

**Base URL**: `/api/admin/stocks`

**認證**: 需要 Admin 權限

## Endpoints

### 1. List Stocks

Retrieve a paginated list of stocks with filtering options.

-   **Method**: `GET`
-   **URL**: `/`
-   **Query Parameters**:
    -   `page` (number, optional): Page number (default: 1)
    -   `limit` (number, optional): Items per page (default: 20)
    -   `search` (string, optional): Search by symbol or name
    -   `market` (string, optional): Filter by market (US, HK, CN)
    -   `isActive` (boolean, optional): Filter by active status (true/false)

**Response**:

```json
{
    "success": true,
    "data": {
        "stocks": [
            {
                "_id": "651a...",
                "symbol": "AAPL",
                "name": "Apple Inc.",
                "market": "US",
                "isActive": true,
                "updatedAt": "2023-12-01T10:00:00Z"
            }
        ],
        "pagination": {
            "total": 100,
            "page": 1,
            "limit": 20,
            "pages": 5
        }
    }
}
```

### 2. Create Stock

Manually add a new stock to the database.

-   **Method**: `POST`
-   **URL**: `/`
-   **Body**:

```json
{
    "symbol": "TSLA",
    "name": "Tesla Inc.",
    "market": "US",
    "type": "stock",
    "currency": "USD"
}
```

**Response**:

```json
{
    "success": true,
    "message": "Stock created successfully",
    "data": { ...stockObject }
}
```

### 3. Update Stock

Update an existing stock's details.

-   **Method**: `PUT`
-   **URL**: `/:id`
-   **Body**: (Partial object)

```json
{
    "name": "Tesla Motors",
    "isActive": false
}
```

**Response**:

```json
{
    "success": true,
    "message": "Stock updated successfully",
    "data": { ...updatedStockObject }
}
```

### 4. Delete Stock

Permanently remove a stock.

-   **Method**: `DELETE`
-   **URL**: `/:id`

**Response**:

```json
{
    "success": true,
    "message": "Stock deleted successfully"
}
```

## Error Handling

Standard error response format:

```json
{
    "success": false,
    "error": "Error message description"
}
```

## 版本歷史

| 版本 | 日期       | 說明                          | 作者 |
| ---- | ---------- | ----------------------------- | ---- |
| 2.0  | 2025-12-09 | 更新為 /api/admin/stocks 路徑 | -    |
| 1.0  | 2025-12-09 | 初始版本                      | -    |
