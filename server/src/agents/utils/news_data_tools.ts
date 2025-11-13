import { tool } from "@langchain/core/tools";

export const getNewsTool = tool(
    async (args: unknown) => {
        const { query, start_date, end_date } = args as { query: string; start_date: string; end_date: string };
        console.log(`📰 Tool called: getNews for query "${query}" from ${start_date} to ${end_date}`);
        // 在實際實現中，這裡會調用真實的新聞 API
        return `關於 "${query}" 的新聞：公司宣布新產品，市場反應正面。`;
    },
    {
        name: "get_news",
        description: "Retrieve company-specific or targeted news searches.",
        schema: {
            type: "object",
            properties: {
                query: {
                    type: "string",
                    description: "The search query for news",
                },
                start_date: {
                    type: "string",
                    description: "Start date in yyyy-mm-dd format",
                },
                end_date: {
                    type: "string",
                    description: "End date in yyyy-mm-dd format",
                },
            },
            required: ["query", "start_date", "end_date"],
        },
    }
);

export const getGlobalNewsTool = tool(
    async (args: unknown) => {
        const { curr_date, look_back_days, limit } = args as { curr_date: string; look_back_days?: number; limit?: number };
        const lookBack = look_back_days || 7;
        const limitVal = limit || 10;
        console.log(`🌍 Tool called: getGlobalNews for ${curr_date}, look_back: ${lookBack}, limit: ${limitVal}`);
        // 在實際實現中，這裡會調用真實的全球新聞 API
        return `全球新聞（${curr_date}，回顧 ${lookBack} 天）：經濟數據顯示增長放緩，市場關注央行政策。`;
    },
    {
        name: "get_global_news",
        description: "Retrieve broader macroeconomic news.",
        schema: {
            type: "object",
            properties: {
                curr_date: {
                    type: "string",
                    description: "The current trading date you are trading on, YYYY-mm-dd",
                },
                look_back_days: {
                    type: "number",
                    description: "how many days to look back",
                    default: 7,
                },
                limit: {
                    type: "number",
                    description: "maximum number of news items to retrieve",
                    default: 10,
                },
            },
            required: ["curr_date"],
        },
    }
);
