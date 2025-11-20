import { tool } from "@langchain/core/tools";
import { routeToVendor } from "../../dataflows/interface";
// Import vendors to register them
import "../../dataflows/alpha_vantage";
import "../../dataflows/yfinance";

export const getFundamentalsTool = tool(
    async (args: unknown) => {
        const { ticker, marketConfig } = args as { ticker: string; marketConfig: any };
        console.log(`📊 Tool called: getFundamentals for ${ticker} (market: ${marketConfig?.type})`);

        try {
            // Use the routing system similar to Python's route_to_vendor
            const result = await routeToVendor("get_fundamentals", ticker, marketConfig);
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
                marketConfig: {
                    type: "object",
                    description: "Market configuration object containing market type and settings",
                },
            },
            required: ["ticker", "marketConfig"],
        },
    }
);

export const getBalanceSheetTool = tool(
    async (args: unknown) => {
        const { ticker } = args as { ticker: string };
        console.log(`📊 Tool called: getBalanceSheet for ${ticker}`);

        try {
            // Use the routing system similar to Python's route_to_vendor
            const result = await routeToVendor("get_balance_sheet", ticker);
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
            },
            required: ["ticker"],
        },
    }
);

export const getCashflowTool = tool(
    async (args: unknown) => {
        const { ticker } = args as { ticker: string };
        console.log(`📊 Tool called: getCashflow for ${ticker}`);

        try {
            // Use the routing system similar to Python's route_to_vendor
            const result = await routeToVendor("get_cashflow", ticker);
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
            },
            required: ["ticker"],
        },
    }
);

export const getIncomeStatementTool = tool(
    async (args: unknown) => {
        const { ticker } = args as { ticker: string };
        console.log(`📊 Tool called: getIncomeStatement for ${ticker}`);

        try {
            // Use the routing system similar to Python's route_to_vendor
            const result = await routeToVendor("get_income_statement", ticker);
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
            },
            required: ["ticker"],
        },
    }
);
