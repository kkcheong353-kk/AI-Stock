import { tool } from "@langchain/core/tools";
import { routeToVendor } from "@/integrations";
import { MarketContext } from "@/types";

export const getFundamentalsTool = tool(
    async (args: unknown) => {
        const { ticker, market } = args as { ticker: string; market?: MarketContext };
        console.log(`📊 Tool called: getFundamentals for ${ticker} (market: ${market?.marketType})`);

        try {
            // Use the routing system similar to Python's route_to_vendor
            const result = await routeToVendor("get_fundamentals", ticker, market);
            return result;
        } catch (error) {
            console.error(`❌ Failed to get fundamentals for ${ticker}:`, error);
            // Throw error instead of returning mock data
            const errorMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Unable to retrieve fundamentals for ${ticker}. All data vendors failed. Error: ${errorMessage}`);
        }
    },
    {
        name: "get_fundamentals",
        description: "Retrieve comprehensive company analysis including financial documents and company profile.",
        schema: {
            type: "object",
            properties: {
                ticker: {
                    type: "string",
                    description: "ticker symbol of the company",
                },
                market: {
                    type: "object",
                    description: "Market configuration object containing market type and settings",
                },
            },
            required: ["ticker"],
        },
    }
);

export const getBalanceSheetTool = tool(
    async (args: unknown) => {
        const { ticker, market } = args as { ticker: string; market?: MarketContext };
        console.log(`📊 Tool called: getBalanceSheet for ${ticker} (market: ${market?.marketType})`);

        try {
            // Use the routing system similar to Python's route_to_vendor
            const result = await routeToVendor("get_balance_sheet", ticker, market);
            return result;
        } catch (error) {
            console.error(`❌ Failed to get balance sheet for ${ticker}:`, error);
            // Throw error instead of returning mock data
            const errorMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Unable to retrieve balance sheet for ${ticker}. All data vendors failed. Error: ${errorMessage}`);
        }
    },
    {
        name: "get_balance_sheet",
        description: "Retrieve balance sheet information for a company.",
        schema: {
            type: "object",
            properties: {
                ticker: {
                    type: "string",
                    description: "ticker symbol of the company",
                },
                market: {
                    type: "object",
                    description: "Market configuration object containing market type and settings",
                },
            },
            required: ["ticker"],
        },
    }
);

export const getCashflowTool = tool(
    async (args: unknown) => {
        const { ticker, market } = args as { ticker: string; market?: MarketContext };
        console.log(`📊 Tool called: getCashflow for ${ticker} (market: ${market?.marketType})`);

        try {
            // Use the routing system similar to Python's route_to_vendor
            const result = await routeToVendor("get_cashflow", ticker, market);
            return result;
        } catch (error) {
            console.error(`❌ Failed to get cashflow for ${ticker}:`, error);
            // Throw error instead of returning mock data
            const errorMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Unable to retrieve cashflow for ${ticker}. All data vendors failed. Error: ${errorMessage}`);
        }
    },
    {
        name: "get_cashflow",
        description: "Retrieve cash flow statement for a company.",
        schema: {
            type: "object",
            properties: {
                ticker: {
                    type: "string",
                    description: "ticker symbol of the company",
                },
                market: {
                    type: "object",
                    description: "Market configuration object containing market type and settings",
                },
            },
            required: ["ticker"],
        },
    }
);

export const getIncomeStatementTool = tool(
    async (args: unknown) => {
        const { ticker, market } = args as { ticker: string; market?: MarketContext };
        console.log(`📊 Tool called: getIncomeStatement for ${ticker} (market: ${market?.marketType})`);

        try {
            // Use the routing system similar to Python's route_to_vendor
            const result = await routeToVendor("get_income_statement", ticker, market);
            return result;
        } catch (error) {
            console.error(`❌ Failed to get income statement for ${ticker}:`, error);
            // Throw error instead of returning mock data
            const errorMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Unable to retrieve income statement for ${ticker}. All data vendors failed. Error: ${errorMessage}`);
        }
    },
    {
        name: "get_income_statement",
        description: "Retrieve income statement for a company.",
        schema: {
            type: "object",
            properties: {
                ticker: {
                    type: "string",
                    description: "ticker symbol of the company",
                },
                market: {
                    type: "object",
                    description: "Market configuration object containing market type and settings",
                },
            },
            required: ["ticker"],
        },
    }
);
