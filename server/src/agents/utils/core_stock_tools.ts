import { tool } from "@langchain/core/tools";
import { routeToVendor } from "../../dataflows/interface";
// Import vendors to register them
import "../../dataflows/alpha_vantage";
import "../../dataflows/yfinance";

export const getStockDataTool = tool(
    async (args: unknown) => {
        const { symbol, start_date, end_date, marketConfig } = args as { symbol: string; start_date: string; end_date: string; marketConfig: any };
        console.log(`📊 Tool called: getStockData for ${symbol} from ${start_date} to ${end_date} (market: ${marketConfig?.type})`);

        try {
            // Use the routing system similar to Python's route_to_vendor
            const result = await routeToVendor("get_stock_data", symbol, start_date, end_date, marketConfig);
            return result;
        } catch (error) {
            console.error(`❌ Failed to get stock data for ${symbol}:`, error);
            // Throw error instead of returning mock data
            const errorMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Unable to retrieve stock data for ${symbol} from ${start_date} to ${end_date}. All data vendors failed. Error: ${errorMessage}`);
        }
    },
    {
        name: "get_stock_data",
        description: "Retrieve stock price data (OHLCV) for a given ticker symbol. Uses the configured core_stock_apis vendor.",
        schema: {
            type: "object",
            properties: {
                symbol: {
                    type: "string",
                    description: "ticker symbol of the company",
                },
                start_date: {
                    type: "string",
                    description: "Start date in yyyy-mm-dd format",
                },
                end_date: {
                    type: "string",
                    description: "End date in yyyy-mm-dd format",
                },
                marketConfig: {
                    type: "object",
                    description: "Market configuration object containing market type and settings",
                },
            },
            required: ["symbol", "start_date", "end_date", "marketConfig"],
        },
    }
);
