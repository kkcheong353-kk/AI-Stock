import { tool } from "@langchain/core/tools";
import { routeToVendor } from "@/integrations";
import { MarketContext } from "@/types";

export const getIndicatorsTool = tool(
    async (args: unknown) => {
        const { symbol, indicator, curr_date, look_back_days, market } = args as { symbol: string; indicator: string; curr_date: string; look_back_days?: number; market?: MarketContext };
        const lookBack = look_back_days || 30;
        console.log(`📊 Tool called: getIndicators for ${symbol}, indicator: ${indicator}, date: ${curr_date}, look_back: ${lookBack} (market: ${market?.marketType})`);

        try {
            // Route to appropriate vendor implementation
            const result = await routeToVendor("get_indicators", symbol, market, indicator, curr_date, lookBack);
            return result;
        } catch (error) {
            console.error(`❌ getIndicators tool failed:`, error);
            // Return a fallback message instead of throwing to avoid breaking the analysis
            //return `無法獲取指標 ${indicator} 的數據：${(error as Error).message}。請嘗試其他指標或稍後重試。`;
            throw Error(`無法獲取指標 ${indicator} 的數據：${(error as Error).message}。請嘗試其他指標或稍後重試。`);
        }
    },
    {
        name: "get_indicators",
        description: "Retrieve technical indicators for a given ticker symbol. Uses the configured technical_indicators vendor.",
        schema: {
            type: "object",
            properties: {
                symbol: {
                    type: "string",
                    description: "ticker symbol of the company",
                },
                indicator: {
                    type: "string",
                    description: "technical indicator to get the analysis and report of",
                },
                curr_date: {
                    type: "string",
                    description: "The current trading date you are trading on, YYYY-mm-dd",
                },
                look_back_days: {
                    type: "number",
                    description: "how many days to look back",
                    default: 30,
                },
                market: {
                    type: "object",
                    description: "Market configuration object containing market type and settings",
                },
            },
            required: ["symbol", "indicator", "curr_date"],
        },
    }
);
