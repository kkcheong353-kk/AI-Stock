import { tool } from "@langchain/core/tools";
import { routeToVendor } from "@/integrations";
import { MarketContext } from "@/types";

export const getNewsTool = tool(
    async (args: unknown) => {
        const { query, start_date, end_date, market } = args as { query: string; start_date: string; end_date: string; market?: MarketContext };
        console.log(`📰 Tool called: getNews for query "${query}" from ${start_date} to ${end_date} (market: ${market?.marketType})`);

        try {
            // Use the routing system similar to Python's route_to_vendor
            const result = await routeToVendor("get_news", query, market, start_date, end_date);
            return result;
        } catch (error) {
            console.error(`❌ Failed to get news for query "${query}":`, error);
            // Throw error instead of returning mock data
            const errorMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Unable to retrieve news for query "${query}" from ${start_date} to ${end_date}. All data vendors failed. Error: ${errorMessage}`);
        }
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
                market: {
                    type: "object",
                    description: "Market configuration object containing market type and settings",
                },
            },
            required: ["query", "start_date", "end_date", "market"],
        },
    }
);

export const getGlobalNewsTool = tool(
    async (args: unknown) => {
        const { curr_date, look_back_days, limit, market } = args as { curr_date: string; look_back_days?: number; limit?: number; market?: MarketContext };
        const lookBack = look_back_days || 7;
        const limitVal = limit || 10;
        console.log(`🌍 Tool called: getGlobalNews for ${curr_date}, look_back: ${lookBack}, limit: ${limitVal}`);

        try {
            // Use the routing system similar to Python's route_to_vendor
            const result = await routeToVendor("get_global_news", curr_date, market, lookBack, limitVal);
            return result;
        } catch (error) {
            console.error(`❌ Failed to get global news for ${curr_date}:`, error);
            // Throw error instead of returning mock data
            const errorMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Unable to retrieve global news for ${curr_date} with look_back ${lookBack}. All data vendors failed. Error: ${errorMessage}`);
        }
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
                market: {
                    type: "object",
                    description: "Market configuration object containing market type and settings",
                },
            },
            required: ["curr_date", "market"],
        },
    }
);

export const getInsiderTransactionsTool = tool(
    async (args: unknown) => {
        const { ticker, curr_date, market } = args as { ticker: string; curr_date: string; market?: MarketContext };
        console.log(`📊 Tool called: getInsiderTransactions for ${ticker} on ${curr_date}`);

        try {
            // Use the routing system similar to Python's route_to_vendor
            const result = await routeToVendor("get_insider_transactions", ticker, market, curr_date);
            return result;
        } catch (error) {
            console.error(`❌ Failed to get insider transactions for ${ticker}:`, error);
            // Throw error instead of returning mock data
            const errorMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Unable to retrieve insider transactions for ${ticker} on ${curr_date}. All data vendors failed. Error: ${errorMessage}`);
        }
    },
    {
        name: "get_insider_transactions",
        description: "Retrieve insider transaction information about a company.",
        schema: {
            type: "object",
            properties: {
                ticker: {
                    type: "string",
                    description: "ticker symbol of the company",
                },
                curr_date: {
                    type: "string",
                    description: "current date you are trading at, yyyy-mm-dd",
                },
                market: {
                    type: "object",
                    description: "Market configuration object containing market type and settings",
                },
            },
            required: ["ticker", "curr_date", "market"],
        },
    }
);
