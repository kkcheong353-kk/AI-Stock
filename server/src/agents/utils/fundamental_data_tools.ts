import { tool } from "@langchain/core/tools";

export const getFundamentalsTool = tool(
    async (args: unknown) => {
        const { ticker } = args as { ticker: string };
        console.log(`📊 Tool called: getFundamentals for ${ticker}`);
        // 在實際實現中，這裡會調用真實的基本面數據 API
        return `${ticker} 基本面數據：收入增長 15%，利潤率 20%，市盈率 25。`;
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
            },
            required: ["ticker"],
        },
    }
);

export const getBalanceSheetTool = tool(
    async (args: unknown) => {
        const { ticker } = args as { ticker: string };
        console.log(`📊 Tool called: getBalanceSheet for ${ticker}`);
        // 在實際實現中，這裡會調用真實的資產負債表 API
        return `${ticker} 資產負債表：總資產 1000M，總負債 400M，股東權益 600M。`;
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
        // 在實際實現中，這裡會調用真實的現金流量表 API
        return `${ticker} 現金流量表：營運現金流 200M，投資現金流 -50M，融資現金流 -30M。`;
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
        // 在實際實現中，這裡會調用真實的損益表 API
        return `${ticker} 損益表：收入 800M，營業利潤 160M，淨利潤 120M。`;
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
