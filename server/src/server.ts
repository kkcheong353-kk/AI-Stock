import express, { Request, Response } from "express";
import cors from "cors";
import morgan from "morgan";
import * as path from "path";
import * as fs from "fs";
import winston from "winston";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";
import { tool } from "@langchain/core/tools";
import { HumanMessage } from "@langchain/core/messages";
import * as dotenv from "dotenv";
import mongoose from "mongoose";
import * as crypto from "crypto";
import { EventEmitter } from "events";
import { getStockDataTool } from "./agents/utils/core_stock_tools";
import { getIndicatorsTool } from "./agents/utils/technical_indicators_tools";
import { getNewsTool, getGlobalNewsTool } from "./agents/utils/news_data_tools";
import { getFundamentalsTool, getBalanceSheetTool, getCashflowTool, getIncomeStatementTool } from "./agents/utils/fundamental_data_tools";

// Type definitions
interface TokenUsage {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
}

interface AnalysisMetadata {
    duration: number;
    tokenUsage: TokenUsage;
    finishReason: string;
    avgLogprobs: string | number;
}

interface AnalysisResult {
    content: string;
    metadata: AnalysisMetadata;
    rawData?: any;
}

interface ProgressEvent {
    requestId: string;
    type: string;
    data: any;
    timestamp: string;
}

// LangChain response types (loosely typed to handle API variations)
interface LangChainTokenUsage {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
}

interface LangChainResponseMetadata {
    tokenUsage?: LangChainTokenUsage;
    finishReason?: string;
    avgLogprobs?: string | number;
}

interface LangChainUsageMetadata {
    input_tokens?: number;
    output_tokens?: number;
    total_tokens?: number;
}

interface LangChainAdditionalKwargs {
    finishReason?: string;
}

interface DebateState {
    history: string;
    bullHistory: string;
    bearHistory: string;
    currentResponse: string;
    count: number;
    roundCount: number;
}

interface RiskDebateState {
    history: string;
    riskyHistory: string;
    safeHistory: string;
    neutralHistory: string;
    currentResponse: string;
    latestSpeaker: string;
    count: number;
    roundCount: number;
}

interface AgentState {
    tradeDate: string;
    companyOfInterest: string;
    marketReport?: string;
    newsReport?: string;
    fundamentalsReport?: string;
    investmentDebateState: DebateState;
}

interface LangChainResponse {
    content: string | any[];
    response_metadata?: LangChainResponseMetadata;
    usage_metadata?: LangChainUsageMetadata;
    additional_kwargs?: LangChainAdditionalKwargs;
    tool_calls?: any[];
}

// Market type definitions
enum MarketType {
    US = "US",
    HK = "HK",
    CN = "CN",
    COMMODITY = "COMMODITY",
    CRYPTO = "CRYPTO",
}

interface MarketConfig {
    type: MarketType;
    suffix: string;
    exchange: string;
    currency: string;
    category: "stock" | "commodity" | "crypto";
}

// Market configurations
const MARKET_CONFIGS: Record<MarketType, MarketConfig> = {
    [MarketType.US]: {
        type: MarketType.US,
        suffix: "",
        exchange: "NYSE/NASDAQ",
        currency: "USD",
        category: "stock",
    },
    [MarketType.HK]: {
        type: MarketType.HK,
        suffix: ".HK",
        exchange: "HKEX",
        currency: "HKD",
        category: "stock",
    },
    [MarketType.CN]: {
        type: MarketType.CN,
        suffix: ".SZ/.SH",
        exchange: "SSE/SZSE",
        currency: "CNY",
        category: "stock",
    },
    [MarketType.COMMODITY]: {
        type: MarketType.COMMODITY,
        suffix: "",
        exchange: "COMEX/ICE",
        currency: "USD",
        category: "commodity",
    },
    [MarketType.CRYPTO]: {
        type: MarketType.CRYPTO,
        suffix: "",
        exchange: "Crypto Exchanges",
        currency: "USD",
        category: "crypto",
    },
};

// Event Emitter for real-time updates
const statusEmitter = new EventEmitter();
// Increase limit to avoid warnings for concurrent requests
statusEmitter.setMaxListeners(100);
// MongoDB Schemas
const RequestSchema = new mongoose.Schema(
    {
        requestId: { type: String, required: true, unique: true },
        ticker: { type: String, required: true, index: true }, // Added for search
        date: { type: String, required: true }, // Added for search
        marketType: { type: String, required: true }, // Added for search
        status: { type: String, required: true, default: "pending" },
        progress: { type: Number, default: 0 },
        workflow: [
            {
                id: String,
                label: String,
                status: String,
                description: String,
                updatedAt: Date, // Timestamp of when step was last updated
                report: mongoose.Schema.Types.Mixed, // Analysis result
            },
        ],
        error: { type: String },
        tokenUsage: {
            inputTokens: { type: Number, default: 0 },
            outputTokens: { type: Number, default: 0 },
            totalTokens: { type: Number, default: 0 },
        },
    },
    { timestamps: true } // Automatically adds createdAt and updatedAt fields
);

const ReportSchema = new mongoose.Schema(
    {
        requestId: { type: String, required: true },
        ticker: { type: String, required: true },
        date: { type: String, required: true },
        marketType: { type: String, required: true },
        analysisType: { type: String, required: true },
        content: { type: String, required: true },
        metadata: {
            duration: { type: Number, required: true },
            tokenUsage: {
                inputTokens: { type: Number, required: true },
                outputTokens: { type: Number, required: true },
                totalTokens: { type: Number, required: true },
            },
            finishReason: { type: String, required: true },
            avgLogprobs: { type: mongoose.Schema.Types.Mixed, required: true },
        },
        rawData: { type: mongoose.Schema.Types.Mixed, default: {} },
        round: { type: Number, default: null },
    },
    { timestamps: true } // Automatically adds createdAt and updatedAt fields
);

// Create models
const Request = mongoose.model("Request", RequestSchema);
const Report = mongoose.model("Report", ReportSchema);

// Dual storage functions
async function saveReportDual(requestId: string | undefined, ticker: string, date: string, marketType: string, analysisType: string, result: AnalysisResult, round?: number): Promise<void> {
    try {
        // 如果有 requestId，保存到 MongoDB
        if (requestId) {
            const reportData = {
                requestId,
                ticker,
                date,
                marketType,
                analysisType,
                content: result.content,
                metadata: result.metadata,
                rawData: result.rawData || {},
                round: round || null,
            };

            await Report.findOneAndUpdate({ requestId, analysisType, round: round || null }, reportData, { upsert: true, new: true });
            console.log(`💾 Saved ${analysisType} report to MongoDB for request ${requestId}`);
        }

        // 總是保存到文件快取（包含 marketType）
        saveCachedAnalysis(ticker, date, analysisType, result, round, marketType);
    } catch (error) {
        console.error(`❌ Failed to save ${analysisType} report:`, error);
        // 即使失敗，也嘗試保存到文件作為備用
        saveCachedAnalysis(ticker, date, analysisType, result, round, marketType);
    }
}

async function updateRequestStatus(
    requestId: string,
    options: {
        stepId?: string; // workflow step ID to update
        stepStatus?: string; // new status for the step (idle/processing/completed/failed)
        report?: any; // analysis result to store in workflow step
        round?: number; // debate round number (for bull/bear/risk debates)
        error?: string;
        tokenUsage?: TokenUsage;
        payload?: any;
    }
): Promise<void> {
    try {
        // Fetch current request to get workflow
        const request = await Request.findOne({ requestId });
        if (!request) {
            console.warn(`⚠️ Request ${requestId} not found, creating new one`);
        }

        let workflow = request?.workflow || [];
        let overallStatus = request?.status || "processing";
        let progress = request?.progress || 0;

        // Update specific workflow step if stepId provided
        if (options.stepId && workflow.length > 0) {
            const stepIndex = workflow.findIndex((s: any) => s.id === options.stepId);
            if (stepIndex !== -1) {
                if (options.stepStatus) {
                    workflow[stepIndex].status = options.stepStatus;
                }
                if (options.report !== undefined) {
                    workflow[stepIndex].report = options.report;
                }
                workflow[stepIndex].updatedAt = new Date();
                console.log(`📝 Updated workflow step: ${options.stepId} → ${options.stepStatus}${options.report ? " (with report)" : ""}`);
            }
        }

        // Auto-calculate progress based on completed steps
        if (workflow.length > 0) {
            const completedSteps = workflow.filter((s: any) => s.status === "completed").length;
            progress = Math.round((completedSteps / workflow.length) * 100);
        }

        // Auto-determine overall status
        if (workflow.length > 0) {
            const allCompleted = workflow.every((s: any) => s.status === "completed");
            const anyFailed = workflow.some((s: any) => s.status === "failed");

            if (anyFailed) {
                overallStatus = "failed";
            } else if (allCompleted) {
                overallStatus = "completed";
            } else {
                overallStatus = "processing";
            }
        }

        // Prepare update data
        const updateData: any = {
            status: overallStatus,
            progress,
            error: options.error || "",
            workflow,
            updatedAt: new Date(),
        };

        // Update tokenUsage if provided
        if (options.tokenUsage) {
            updateData.tokenUsage = options.tokenUsage;
        }

        // Update in MongoDB
        await Request.findOneAndUpdate({ requestId }, updateData, { upsert: true, new: true });
        console.log(`📊 Updated request ${requestId}: ${overallStatus} (${progress}%) ${options.tokenUsage ? `| Tokens: ${options.tokenUsage.totalTokens}` : ""}`);

        // Emit real-time SSE event
        statusEmitter.emit(`status:${requestId}`, {
            requestId,
            status: overallStatus,
            progress,
            round: options.round, // Include debate round number if provided
            error: updateData.error,
            tokenUsage: options.tokenUsage,
            data: options.payload, // Include the payload data (reports, etc.)
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        console.error(`❌ Failed to update request status in MongoDB:`, error);
    }
}
// Type definitions

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose
    .connect(process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent", {
        // Mongoose 6+ doesn't need these options, but keeping for compatibility
    })
    .then(() => {
        console.log("📊 Connected to MongoDB");
    })
    .catch((error) => {
        console.error("❌ MongoDB connection error:", error);
        process.exit(1);
    });

// Create LLM factory functions
const createQuickThinkingLLM = () =>
    new ChatGoogleGenerativeAI({
        model: "gemini-2.0-flash-lite",
        temperature: 0.3, // Lower temperature for quick, focused analysis
        maxOutputTokens: 8192, // Maximum output tokens to prevent truncation
        apiKey: process.env.GOOGLE_GENAI_API_KEY,
    });

const createDeepThinkingLLM = () =>
    new ChatGoogleGenerativeAI({
        model: "gemini-2.0-flash-lite", // Using same model for now, can be upgraded to more powerful model when available
        temperature: 0.7, // Higher temperature for creative, complex reasoning
        maxOutputTokens: 8192, // Maximum output tokens to prevent truncation
        apiKey: process.env.GOOGLE_GENAI_API_KEY,
    });

// Global configuration - individual virtual modes for each function
const VIRTUAL_MODE_MARKET = process.env.VIRTUAL_MODE_MARKET === "true" || false;
const VIRTUAL_MODE_NEWS = process.env.VIRTUAL_MODE_NEWS === "true" || false;
const VIRTUAL_MODE_FUNDAMENTALS = process.env.VIRTUAL_MODE_FUNDAMENTALS === "true" || false;
const VIRTUAL_MODE_BULL = process.env.VIRTUAL_MODE_BULL === "true" || false;
const VIRTUAL_MODE_BEAR = process.env.VIRTUAL_MODE_BEAR === "true" || false;
const VIRTUAL_MODE_RESEARCH_MANAGER = process.env.VIRTUAL_MODE_RESEARCH_MANAGER === "true" || false;
const VIRTUAL_MODE_TRADER = process.env.VIRTUAL_MODE_TRADER === "true" || false;
const VIRTUAL_MODE_RISKY = process.env.VIRTUAL_MODE_RISKY === "true" || false;
const VIRTUAL_MODE_SAFE = process.env.VIRTUAL_MODE_SAFE === "true" || false;
const VIRTUAL_MODE_NEUTRAL = process.env.VIRTUAL_MODE_NEUTRAL === "true" || false;
const VIRTUAL_MODE_RISK_JUDGE = process.env.VIRTUAL_MODE_RISK_JUDGE === "true" || false;

// Debate configuration
const MAX_DEBATE_ROUNDS = parseInt(process.env.MAX_DEBATE_ROUNDS || "1", 10);
const MAX_RISK_DEBATE_ROUNDS = parseInt(process.env.MAX_RISK_DEBATE_ROUNDS || "1", 10);

// 通用函數：保存數據到檔案
function saveDataToFile(filePath: string, data: any, folderPath?: string): void {
    try {
        // 確保資料夾存在（如果提供）
        if (folderPath && !fs.existsSync(folderPath)) {
            fs.mkdirSync(folderPath, { recursive: true });
        }

        // 將數據序列化為 JSON 並寫入檔案
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
        console.log(`💾 Data saved to ${filePath}`);
    } catch (error) {
        console.error(`❌ Failed to save data to file:`, error);
    }
}

// 通用函數：獲取快取的分析報告
async function getCachedAnalysis(ticker: string, date: string, analysisType: string, round?: number, marketType?: string): Promise<AnalysisResult | null> {
    try {
        // 1. Try file cache first
        const roundSuffix = round !== undefined ? `_round${round}` : "";
        const cacheFilePath = path.join(__dirname, "..", "logs", marketType || "unknown", ticker, date, `${analysisType}_report${roundSuffix}.json`);
        if (fs.existsSync(cacheFilePath)) {
            const cachedData = JSON.parse(fs.readFileSync(cacheFilePath, "utf-8"));
            console.log(`📂 Found cached ${analysisType} analysis for ${ticker} on ${date}${round !== undefined ? ` (round ${round})` : ""}${marketType ? ` (${marketType})` : ""}`);
            return cachedData;
        }

        // 2. Try MongoDB if file cache missing
        const query: any = { ticker, date, analysisType, round: round || null };
        const report = await Report.findOne(query).sort({ createdAt: -1 });
        if (report) {
            console.log(`📂 Found cached ${analysisType} analysis in MongoDB for ${ticker} on ${date}`);
            return {
                content: report.content,
                metadata: report.metadata,
                rawData: report.rawData,
            } as AnalysisResult;
        }
    } catch (error) {
        console.warn(`⚠️ Failed to load cached ${analysisType} analysis:`, error);
    }
    return null;
}

// 通用函數：保存分析報告到快取
function saveCachedAnalysis(ticker: string, date: string, analysisType: string, result: AnalysisResult, round?: number, marketType?: string): void {
    try {
        const roundSuffix = round !== undefined ? `_round${round}` : "";
        const cacheFilePath = path.join(__dirname, "..", "logs", marketType || "unknown", ticker, date, `${analysisType}_report${roundSuffix}.json`);
        const cacheDir = path.dirname(cacheFilePath);
        if (!fs.existsSync(cacheDir)) {
            fs.mkdirSync(cacheDir, { recursive: true });
        }
        fs.writeFileSync(cacheFilePath, JSON.stringify(result, null, 2), "utf-8");
        console.log(`💾 Cached ${analysisType} analysis for ${ticker} on ${date}${round !== undefined ? ` (round ${round})` : ""}${marketType ? ` (${marketType})` : ""}`);
    } catch (error) {
        console.error(`❌ Failed to cache ${analysisType} analysis:`, error);
    }
}

// Setup logging directory and rotating file stream
const logsDir = path.join(__dirname, "..", "logs");
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
    console.log("📁 Created logs directory:", logsDir);
}

// Setup Winston logger for application logs
const logger = winston.createLogger({
    level: "info",
    transports: [
        // Write all logs with importance level of `error` or less to `error.log`
        new winston.transports.File({
            filename: path.join(logsDir, "error.log"),
            level: "error",
            format: winston.format.combine(
                winston.format.timestamp({
                    format: "YYYY-MM-DD HH:mm:ss.SSS",
                }),
                winston.format.errors({ stack: true }),
                winston.format.printf(({ timestamp, level, message, stack }) => {
                    if (stack) {
                        return `${timestamp} ${level}: ${message}\n${stack}`;
                    }
                    return `${timestamp} ${level}: ${message}`;
                })
            ),
        }),
        // Write all logs with importance level of `info` or less to `combined.log`
        new winston.transports.File({
            filename: path.join(logsDir, "app.log"),
            format: winston.format.combine(
                winston.format.timestamp({
                    format: "YYYY-MM-DD HH:mm:ss.SSS",
                }),
                winston.format.errors({ stack: true }),
                winston.format.printf(({ timestamp, level, message, stack }) => {
                    if (stack) {
                        return `${timestamp} ${level}: ${message}\n${stack}`;
                    }
                    return `${timestamp} ${level}: ${message}`;
                })
            ),
        }),
        // Also log to console
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.timestamp({
                    //format: "YYYY-MM-DD HH:mm:ss",
                    format: "HH:mm:ss.SSS",
                }),
                winston.format.errors({ stack: true }),
                winston.format.printf(({ timestamp, level, message, stack }) => {
                    if (stack) {
                        return `${timestamp} ${level}: ${message}\n${stack}`;
                    }
                    return `${timestamp} ${level}: ${message}`;
                })
            ),
        }),
    ],
});

// Create a stream for Morgan to use Winston
const morganStream = {
    write: (message: string) => {
        // Remove trailing newline from Morgan
        const cleanMessage = message.trim();
        logger.info(`HTTP ${cleanMessage}`);
    },
};

// Override console.log to use Winston
const originalConsoleLog = console.log;
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

console.log = (...args: any[]) => {
    logger.info(args.join(" "));
};

console.error = (...args: any[]) => {
    logger.error(args.join(" "));
};

console.warn = (...args: any[]) => {
    logger.warn(args.join(" "));
};

// Helper function to safely extract token usage from LangChain response
function extractTokenUsage(result: LangChainResponse): TokenUsage {
    return {
        inputTokens: result.response_metadata?.tokenUsage?.promptTokens || result.usage_metadata?.input_tokens || 0,
        outputTokens: result.response_metadata?.tokenUsage?.completionTokens || result.usage_metadata?.output_tokens || 0,
        totalTokens: result.response_metadata?.tokenUsage?.totalTokens || result.usage_metadata?.total_tokens || 0,
    };
}

// Helper function to safely extract finish reason from LangChain response
function extractFinishReason(result: LangChainResponse): string {
    return result.response_metadata?.finishReason || result.additional_kwargs?.finishReason || "unknown";
}

// Helper function to safely extract avg logprobs from LangChain response
function extractAvgLogprobs(result: LangChainResponse): string | number {
    return result.response_metadata?.avgLogprobs || "unknown";
}

// Helper function to clean JSON strings by removing excessive whitespace and formatting
function cleanJsonString(jsonString: string): string {
    try {
        // First try to parse and re-stringify as compact JSON
        const parsed = JSON.parse(jsonString);
        return JSON.stringify(parsed);
    } catch (error) {
        // If parsing fails, clean up whitespace and newlines
        return jsonString
            .replace(/\s+/g, " ") // Replace multiple whitespace with single space
            .replace(/\n+/g, " ") // Replace newlines with spaces
            .trim(); // Remove leading/trailing whitespace
    }
}

// Helper function to normalize line endings by replacing \r\n with \n
function normalizeLineEndings(text: string): string {
    return text.replace(/\r\n/g, "\n");
}

const app = express();
app.use(cors());
app.use(express.json());
// app.use(morgan("combined"));
//app.use(morgan("combined", { stream: morganStream })); // Use Winston stream

// Dynamic Morgan format based on environment
const morganFormat = process.env.NODE_ENV === "production" ? "combined" : "dev";
app.use(morgan(morganFormat, { stream: morganStream })); // Use Winston stream

// Initialize LLM
// const llm = new ChatGoogleGenerativeAI({
//     model: "gemini-2.0-flash-lite",
//     temperature: 0.7,
//     apiKey: process.env.GOOGLE_GENAI_API_KEY,
// });

console.log("=".repeat(50));
console.log("🚀 Server starting...");
console.log("🔧 LLM will be initialized per request");
console.log(
    `🔧 Virtual modes: Market=${VIRTUAL_MODE_MARKET}, News=${VIRTUAL_MODE_NEWS}, Fundamentals=${VIRTUAL_MODE_FUNDAMENTALS}, Bull=${VIRTUAL_MODE_BULL}, Bear=${VIRTUAL_MODE_BEAR}, ResearchManager=${VIRTUAL_MODE_RESEARCH_MANAGER}, Trader=${VIRTUAL_MODE_TRADER}, Risky=${VIRTUAL_MODE_RISKY}, Safe=${VIRTUAL_MODE_SAFE}, Neutral=${VIRTUAL_MODE_NEUTRAL}, RiskJudge=${VIRTUAL_MODE_RISK_JUDGE}`
);

// Analysis functions
const analyzeMarket = async (
    llm: ChatGoogleGenerativeAI,
    ticker: string,
    date: string,
    marketConfig: MarketConfig,
    requestId: string,
    tokenTracker: TokenTracker,
    analysisType: string = "market"
): Promise<AnalysisResult> => {
    // 檢查快取
    const cachedResult = await getCachedAnalysis(ticker, date, analysisType, undefined, marketConfig.type);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    // 更新狀態為處理中
    await updateRequestStatus(requestId, {
        stepId: analysisType,
        stepStatus: "processing",
        tokenUsage: tokenTracker.get(),
    });

    if (VIRTUAL_MODE_MARKET) {
        console.log(`📈 Starting market analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 200));

        const duration = Date.now() - startTime;
        console.log(`✅ Market analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `市場分析報告 (${ticker}, ${date})：\n\n技術指標顯示市場趨勢向上，RSI 指標顯示適度買入信號。移動平均線呈現金叉形態，預計短期內有上漲機會。` +
                `\n\n| 指標 | 值 | 分析 |\n|------|-----|------|\n| RSI | 65 | 適度買入 |\n| MACD | 上升 | 動能增強 |\n| 移動平均 | 金叉 | 趨勢向上 |`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                stockData: `模擬股票數據 (${ticker})：\n- 日期範圍：過去3個月\n- 平均價格：150美元\n- 波動性：中度\n- 成交量：每日100萬股`,
                indicators: `模擬技術指標數據 (${ticker})：\n- RSI: 65 (適度買入)\n- MACD: 上升趨勢\n- 移動平均: 金叉形態\n- 布林帶: 價格在中間線附近\n- ATR: 適中波動性`,
            },
        };
    }

    console.log(`📈 Starting market analysis for ${ticker} (${marketConfig.type}) on ${date}`);
    const startTime = Date.now();

    try {
        // 檢查是否存在緩存的指標數據
        const indicatorsFolderPath = path.join(__dirname, "..", "logs", ticker, date);
        const indicatorsFilePath = path.join(indicatorsFolderPath, "indicators.json");

        let stockData: any = undefined;
        let indicators: string | undefined = undefined;
        let dataSource = "api"; // 默認為從API獲取

        if (fs.existsSync(indicatorsFilePath)) {
            try {
                console.log(`📂 Found cached indicators data at ${indicatorsFilePath}, loading from file...`);
                const cachedData = JSON.parse(fs.readFileSync(indicatorsFilePath, "utf-8"));
                stockData = cachedData.stockData;
                indicators = cachedData.indicators;
                dataSource = "cache";
                console.log(`✅ Successfully loaded indicators data from cache`);
            } catch (error) {
                console.warn(`⚠️ Failed to load cached indicators data:`, error);
                console.log(`🔄 Falling back to API fetch`);
            }
        }

        // 如果沒有緩存數據，從API獲取
        let saveToDataFile = false;
        if (!stockData || !indicators) {
            // 預先獲取所有需要的數據
            const dataFetchStartTime = Date.now();
            console.log(`📊 Starting data fetch for ${ticker} on ${date}`);

            // 計算往前三個月的開始日期
            const startDate = new Date(date);
            startDate.setMonth(startDate.getMonth() - 3);
            const startDateStr = startDate.toISOString().split("T")[0];

            console.log(`📊 Fetching stock data for ${ticker} from ${startDateStr} to ${date}`);
            stockData = await getStockDataTool.invoke({
                symbol: ticker,
                start_date: startDateStr,
                end_date: date,
                marketConfig: marketConfig,
            });
            stockData = normalizeLineEndings(stockData);
            console.log(`📊 Stock data result (first 50 chars): ${String(stockData).slice(0, 50)}...`);
            //console.log("stockData", stockData);

            console.log(`📊 Fetching technical indicators for ${ticker}`);
            // 解析指標列表並並行獲取
            // 輔助函數：獲取單個指標
            const fetchIndicator = async (indicator: string, ticker: string, date: string) => {
                const trimmedIndicator = indicator.trim();
                console.log(`📊 Fetching indicator: ${trimmedIndicator}`);
                try {
                    const result = await getIndicatorsTool.invoke({
                        symbol: ticker,
                        indicator: trimmedIndicator,
                        curr_date: date,
                        look_back_days: 30 * 3,
                    });
                    console.log(`✅ Fetched indicator: ${trimmedIndicator}`);
                    return result;
                } catch (error) {
                    console.error(`❌ Failed to fetch indicator ${trimmedIndicator}:`, error);
                    return `Error fetching ${trimmedIndicator}: ${error}`;
                }
            };

            // 分離指標列表：普通指標並行，BBANDS 相關順序
            // 根據市場類別調整指標列表
            let normalIndicators: string[];
            let bbandsIndicators: string[];

            if (marketConfig.category === "stock") {
                // 股票市場指標
                normalIndicators = ["close_50_sma", "close_200_sma", "close_10_ema", "macd", "macds", "macdh", "rsi", "atr", "vwma"];
                bbandsIndicators = ["boll", "boll_ub", "boll_lb"];
            } else if (marketConfig.category === "commodity") {
                // 商品市場指標 - 可能更關注波動性和趨勢
                normalIndicators = ["close_50_sma", "close_200_sma", "close_10_ema", "macd", "macds", "macdh", "rsi", "atr"];
                bbandsIndicators = ["boll", "boll_ub", "boll_lb"];
            } else if (marketConfig.category === "crypto") {
                // 加密貨幣市場指標 - 可能更關注波動性和成交量
                normalIndicators = ["close_50_sma", "close_10_ema", "macd", "macds", "macdh", "rsi", "atr", "vwma"];
                bbandsIndicators = ["boll", "boll_ub", "boll_lb"];
            } else {
                // 默認使用股票指標
                normalIndicators = ["close_50_sma", "close_200_sma", "close_10_ema", "macd", "macds", "macdh", "rsi", "atr", "vwma"];
                bbandsIndicators = ["boll", "boll_ub", "boll_lb"];
            }
            // 動態生成指標列表，基於 normalIndicators 和 bbandsIndicators 的順序
            const indicatorList = [...normalIndicators, ...bbandsIndicators];
            // const normalIndicators = ["close_50_sma"];

            // 並行執行普通指標
            const normalPromises = normalIndicators.map((indicator) => fetchIndicator(indicator, ticker, date));

            // 順序執行 BBANDS 相關指標（實際上只調用一次，但返回三個結果）
            const bbandsResults = [];
            for (const indicator of bbandsIndicators) {
                const result = await fetchIndicator(indicator, ticker, date);
                bbandsResults.push(result);
            }

            // 合併所有結果
            const indicatorResults = await Promise.all(normalPromises);
            indicatorResults.push(...bbandsResults);

            // 檢查 indicators 是否為 CSV 格式（基於環境變數）
            const isCsvIndicatorData = process.env.DATA_FORMAT_INDICATOR === "csv";
            console.info("isCsvIndicatorData", isCsvIndicatorData, process.env.DATA_FORMAT_INDICATOR);

            indicators = indicatorResults
                .map((result, index) => {
                    const processedResult = typeof result === "string" ? result : JSON.stringify(result);
                    return `${indicatorList[index].trim()}:\n${isCsvIndicatorData ? processedResult : cleanJsonString(processedResult)}`;
                })
                .join("\n\n---\n\n");
            indicators = normalizeLineEndings(indicators);

            //const indicators = fs.readFileSync(path.join(__dirname, "..", "logs", "NVDA_indicators.log"), "utf-8");
            console.log(`📊 Technical indicators fetched for ${indicatorList.length} indicators`);
            console.log(`📊 Indicators preview (first 100 chars): ${indicators.slice(0, 100)}...`);
            //console.log("indicators", indicators);
            // logger.info(`📊 Full indicators data: ${indicators}...`);

            const dataFetchDuration = Date.now() - dataFetchStartTime;
            console.log(`📊 Data fetch completed in ${dataFetchDuration}ms`);
            saveToDataFile = true;
        } else {
            console.log(`📂 Using cached indicators data (data source: ${dataSource})`);
        }

        // 統一處理數據類型（只做一次檢查）
        const marketData = {
            ticker,
            date,
            timestamp: new Date().toISOString(),
            stockData: typeof stockData === "string" ? stockData : JSON.stringify(stockData),
            indicators: typeof indicators === "string" ? indicators : indicators,
        };

        // 檢查 stockData 是否為 CSV 格式（基於環境變數）
        const isCsvStockData = process.env.DATA_FORMAT_STOCK === "csv";

        // 檢查 indicators 是否為 CSV 格式（基於環境變數）
        //const isCsvIndicatorData = process.env.DATA_FORMAT_INDICATOR === "csv";

        // 立即清理市場數據以減少 token 使用量
        // 對於 CSV 數據，保持換行符以維持格式
        if (!isCsvStockData) {
            marketData.stockData = cleanJsonString(marketData.stockData);
        }
        // if (!isCsvIndicatorData) {
        //     marketData.indicators = cleanJsonString(marketData.indicators);
        // }

        console.log(`🧹 Cleaned stock data length: ${marketData.stockData.length}`);
        console.log(`🧹 Cleaned indicators length: ${marketData.indicators.length}`);

        if (saveToDataFile) {
            saveDataToFile(indicatorsFilePath, marketData, indicatorsFolderPath);
        }

        const systemMessage = `您是一位市場分析助理，是交易決策團隊的一員。您的市場分析報告將被新聞分析助理和基本面分析助理用於綜合評估，最終由決策經理做出投資建議。

專注於技術指標和市場趨勢分析，提供詳細的市場洞察。以下是 ${ticker} 的${marketConfig.category === "stock" ? "股票" : marketConfig.category === "commodity" ? "商品" : "加密貨幣"}數據和技術指標數據：

${marketConfig.category === "stock" ? "股票" : marketConfig.category === "commodity" ? "商品" : "加密貨幣"}數據：
{stockData}

技術指標數據：
{indicators}

您的角色是從以下列表中為給定的市場狀況或交易策略選擇**最相關的指標**。目標是選擇最多**8個指標**，提供互補見解而不重複。類別和每個類別的指標如下：

移動平均線：
- close_50_sma：50 SMA：中期趨勢指標。用法：識別趨勢方向，並作為動態支撐阻力。提示：它滯後價格；與較快指標結合以獲得及時信號。
- close_200_sma：200 SMA：長期趨勢基準。用法：確認整體市場趨勢，並識別金叉/死叉設置。提示：它反應緩慢；最適合戰略趨勢確認而非頻繁交易入場。
- close_10_ema：10 EMA：響應靈敏的短期平均。用法：捕捉動量快速轉移和潛在入場點。提示：在波段市場中容易受噪音影響；與較長平均線結合以過濾假信號。

MACD 相關：
- macd：MACD：通過 EMA 差異計算動量。用法：尋找交叉和背離作為趨勢變化信號。提示：在低波動或橫盤市場中與其他指標確認。
- macds：MACD 信號：MACD 線的 EMA 平滑。用法：與 MACD 線交叉以觸發交易。提示：應作為更廣泛策略的一部分以避免假陽性。
- macdh：MACD 直方圖：顯示 MACD 線與其信號之間的差距。用法：視覺化動量強度和及早發現背離。提示：可能波動；在大波動市場中補充額外過濾器。

動量指標：
- rsi：RSI：測量動量以標記超買超賣狀況。用法：應用 70/30 閾值，並觀察背離以信號反轉。提示：在強趨勢中，RSI 可能保持極端；始終與趨勢分析交叉檢查。

波動性指標：
- boll：布林帶中間：20 SMA 作為布林帶基礎。用法：作為價格變動的動態基準。提示：與上、下帶結合以有效發現突破或反轉。
- boll_ub：布林帶上帶：通常在中間線上方 2 個標準差。用法：信號潛在超買狀況和突破區。提示：用其他工具確認信號；價格可能在強趨勢中騎乘帶子。
- boll_lb：布林帶下帶：通常在中間線下方 2 個標準差。用法：指示潛在超賣狀況。提示：使用額外分析以避免假反轉信號。
- atr：ATR：平均真實範圍以測量波動性。用法：根據當前市場波動性設置止損水平和調整倉位大小。提示：它是反應性測量，因此作為更廣泛風險管理策略的一部分使用。

基於成交量的指標：
- vwma：VWMA：按成交量加權的移動平均。用法：通過整合價格行為與成交量數據確認趨勢。提示：注意成交量峰值可能導致結果偏差；與其他成交量分析結合使用。

- 選擇提供多樣且互補信息的指標。避免冗餘（例如，不要同時選擇 rsi 和 stochrsi）。並簡要解釋為什麼它們適合給定的市場背景。寫一個非常詳細且細緻的趨勢報告。不要簡單陳述趨勢是混合的，提供詳細且細粒度的分析和見解，可能幫助交易者做出決定。確保在報告結尾提供一個簡潔的總結，包含關鍵趨勢、風險評估和交易建議。

**輸出格式要求**：
必須在分析結尾使用以下格式：
MARKET ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請基於提供的數據生成市場分析報告。"],
        ]);

        // 一次性生成報告（不需要工具調用）
        const chain = prompt.pipe(llm);
        const result = (await chain.invoke({ stockData: marketData.stockData, indicators: marketData.indicators })) as LangChainResponse;

        const finalContent = String(result.content);
        console.log(`📝 Market analysis generated using pre-fetched data`);

        const duration = Date.now() - startTime;
        console.log(`✅ Market analysis completed for ${ticker} in ${duration}ms`);
        console.log(`📝 Market analysis result (first 50 chars): ${finalContent.slice(0, 50)}...`);

        const tokenUsage = extractTokenUsage(result);
        console.log(`📊 Token usage: ${tokenUsage.inputTokens} input, ${tokenUsage.outputTokens} output, ${tokenUsage.totalTokens} total`);

        const finishReason = extractFinishReason(result);
        const avgLogprobs = extractAvgLogprobs(result);
        console.log(`📋 Response metadata: finish_reason=${finishReason}, avg_logprobs=${avgLogprobs}`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        const analysisResult = {
            content: finalContent,
            metadata: {
                duration,
                tokenUsage,
                finishReason,
                avgLogprobs,
            },
            rawData: {
                stockData: marketData.stockData,
                indicators: marketData.indicators,
            },
        };

        // 保存快取
        await saveReportDual(requestId, ticker, date, marketConfig.type, analysisType, analysisResult);

        tokenTracker.add(analysisResult.metadata.tokenUsage);
        await updateRequestStatus(requestId, {
            stepId: analysisType,
            stepStatus: "completed",
            tokenUsage: tokenTracker.get(),
            payload: { report: analysisResult },
        });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Market analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};

const analyzeNews = async (
    llm: ChatGoogleGenerativeAI,
    ticker: string,
    date: string,
    marketConfig: MarketConfig,
    requestId: string,
    tokenTracker: TokenTracker,
    analysisType: string = "news"
): Promise<AnalysisResult> => {
    // 檢查快取
    const cachedResult = await getCachedAnalysis(ticker, date, analysisType, undefined, marketConfig.type);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    await updateRequestStatus(requestId, {
        stepId: analysisType,
        stepStatus: "processing",
        tokenUsage: tokenTracker.get(),
    });

    if (VIRTUAL_MODE_NEWS) {
        console.log(`📰 Starting news analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 100));

        const duration = Date.now() - startTime;
        console.log(`✅ News analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `新聞分析報告 (${ticker}, ${date})：\n\n公司近期新聞顯示市場信心良好，預計對股價有正面影響。新聞情緒分析顯示 70% 為正面消息。` +
                `\n\n| 新聞類型 | 數量 | 情緒 |\n|----------|------|------|\n| 正面新聞 | 7 | 積極 |\n| 中性新聞 | 2 | 中立 |\n| 負面新聞 | 1 | 謹慎 |`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                companyNews: `模擬公司新聞數據 (${ticker}, ${date})：\n- 公司宣布季度業績優於預期\n- 市場分析師上調目標價\n- 新產品發布獲得積極反響`,
                globalNews: `模擬全球新聞數據 (${date})：\n- 全球經濟數據顯示復甦跡象\n- 央行政策會議關注點\n- 科技股表現強勁`,
            },
        };
    }

    console.log(`📰 Starting news analysis for ${ticker} on ${date}`);
    const startTime = Date.now();

    try {
        // 檢查是否存在緩存的新聞數據
        const newsFolderPath = path.join(__dirname, "..", "logs", ticker, date);
        const newsFilePath = path.join(newsFolderPath, "news.json");

        let companyNews: any;
        let globalNews: any;
        let dataSource = "api"; // 默認為從API獲取

        if (fs.existsSync(newsFilePath)) {
            try {
                console.log(`📂 Found cached news data at ${newsFilePath}, loading from file...`);
                const cachedData = JSON.parse(fs.readFileSync(newsFilePath, "utf-8"));
                companyNews = cachedData.companyNews;
                globalNews = cachedData.globalNews;
                dataSource = "cache";
                console.log(`✅ Successfully loaded news data from cache`);
            } catch (error) {
                console.warn(`⚠️ Failed to load cached news data:`, error);
                console.log(`🔄 Falling back to API fetch`);
            }
        }

        // 如果沒有緩存數據，從API獲取
        let saveToDataFile = false;
        if (!companyNews || !globalNews) {
            // 預先獲取所有需要的數據
            const dataFetchStartTime = Date.now();
            console.log(`📰 Starting data fetch for ${ticker} on ${date}`);

            // 計算往前一周的開始日期
            const startDate = new Date(date);
            startDate.setDate(startDate.getDate() - 7);
            const startDateStr = startDate.toISOString().split("T")[0];

            console.log(`📰 Fetching company news for ${ticker} from ${startDateStr} to ${date}`);
            companyNews = await getNewsTool.invoke({
                query: ticker,
                start_date: startDateStr,
                end_date: date,
                marketConfig: marketConfig,
            });
            console.log(`📰 Company news result (first 50 chars): ${String(companyNews).slice(0, 50)}...`);
            //logger.info(companyNews)
            //logger.info(String(companyNews))

            console.log(`📰 Fetching global news for ${date}, look_back: 7 days, limit: 10`);
            globalNews = await getGlobalNewsTool.invoke({
                curr_date: date,
                look_back_days: 7,
                limit: 10,
            });
            console.log(`📰 Global news result (first 50 chars): ${String(globalNews).slice(0, 50)}...`);
            //logger.info(globalNews)
            //logger.info(String(globalNews))

            const dataFetchDuration = Date.now() - dataFetchStartTime;
            console.log(`📰 Data fetch completed in ${dataFetchDuration}ms`);
            saveToDataFile = true;
        } else {
            console.log(`📂 Using cached news data (data source: ${dataSource})`);
        }

        // 統一處理數據類型（只做一次檢查）
        const newsData = {
            ticker,
            date,
            timestamp: new Date().toISOString(),
            companyNews: typeof companyNews === "string" ? companyNews : JSON.stringify(companyNews),
            globalNews: typeof globalNews === "string" ? globalNews : JSON.stringify(globalNews),
        };

        // 立即清理新聞數據以減少 token 使用量
        newsData.companyNews = cleanJsonString(newsData.companyNews);
        newsData.globalNews = cleanJsonString(newsData.globalNews);

        console.log(`🧹 Cleaned company news length: ${newsData.companyNews.length}`);
        console.log(`🧹 Cleaned global news length: ${newsData.globalNews.length}`);

        if (saveToDataFile) {
            saveDataToFile(newsFilePath, newsData, newsFolderPath);
        }

        const systemMessage = `您是一位新聞研究員，負責分析過去一周的近期新聞和趨勢。請寫一份關於當前世界狀態的綜合報告，這些狀態與交易和宏觀經濟相關。以下是 ${ticker} 的公司新聞和全球新聞數據：

公司新聞：
{companyNews}

全球新聞：
{globalNews}

您的角色是從新聞數據中提取關鍵見解，提供詳細的趨勢分析。重點關注可能影響交易決策的新聞事件、市場情緒和宏觀經濟指標。不要簡單陳述趨勢是混合的，提供詳細且細粒度的分析和見解，可能幫助交易者做出決定。確保在報告結尾提供一個簡潔的總結，包含關鍵趨勢、風險評估和交易建議。

**輸出格式要求**：
必須在分析結尾使用以下格式：
NEWS ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        //logger.info(systemMessage);

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請基於提供的數據生成新聞分析報告。"],
        ]);

        // 一次性生成報告（不需要工具調用）
        const chain = prompt.pipe(llm);
        const result = (await chain.invoke({ companyNews: newsData.companyNews, globalNews: newsData.globalNews })) as LangChainResponse;

        const finalContent = String(result.content);
        console.log(`📝 News analysis generated using ${dataSource} data`);

        const duration = Date.now() - startTime;
        console.log(`✅ News analysis completed for ${ticker} in ${duration}ms`);
        console.log(`📝 News analysis result (first 50 chars): ${finalContent.slice(0, 50)}...`);

        const tokenUsage = extractTokenUsage(result);
        console.log(`📊 Token usage: ${tokenUsage.inputTokens} input, ${tokenUsage.outputTokens} output, ${tokenUsage.totalTokens} total`);

        const finishReason = extractFinishReason(result);
        const avgLogprobs = extractAvgLogprobs(result);
        console.log(`📋 Response metadata: finish_reason=${finishReason}, avg_logprobs=${avgLogprobs}`);

        const analysisResult = {
            content: finalContent,
            metadata: {
                duration,
                tokenUsage,
                finishReason,
                avgLogprobs,
            },
            rawData: { companyNews: newsData.companyNews, globalNews: newsData.globalNews },
        };

        // 保存快取
        await saveReportDual(requestId, ticker, date, marketConfig.type, analysisType, analysisResult);

        await updateRequestStatus(requestId, {
            stepId: analysisType,
            stepStatus: "completed",
            tokenUsage: tokenTracker.get(),
            payload: { report: analysisResult },
        });

        return analysisResult;
    } catch (error) {
        console.error(`❌ News analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};

const analyzeFundamentals = async (
    llm: ChatGoogleGenerativeAI,
    ticker: string,
    date: string,
    marketConfig: MarketConfig,
    requestId: string,
    tokenTracker: TokenTracker,
    analysisType: string = "fundamentals"
): Promise<AnalysisResult> => {
    // 檢查快取
    const cachedResult = await getCachedAnalysis(ticker, date, analysisType, undefined, marketConfig.type);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    await updateRequestStatus(requestId, {
        stepId: analysisType,
        stepStatus: "processing",
        tokenUsage: tokenTracker.get(),
    });

    if (VIRTUAL_MODE_FUNDAMENTALS) {
        console.log(`📊 Starting fundamentals analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 150));

        const duration = Date.now() - startTime;
        console.log(`✅ Fundamentals analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `基本面分析報告 (${ticker}, ${date})：\n\n財務指標顯示公司營運穩健，收入年增長率 15%，淨利率 22%，市盈率 24 倍。資產負債表健康，現金流充足。整體基本面評級：良好。` +
                `\n\n| 財務指標 | 值 | 評級 |\n|----------|-----|------|\n| 收入增長率 | 15% | 優秀 |\n| 淨利率 | 22% | 良好 |\n| 市盈率 | 24倍 | 合理 |\n| 現金流 | 充足 | 健康 |`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                fundamentals: `模擬基本面數據 (${ticker})：\n- 市值：500億美元\n- 收入：100億美元\n- 淨利：20億美元\n- 總資產：300億美元`,
                balanceSheet: `模擬資產負債表 (${ticker})：\n- 總資產：300億美元\n- 總負債：100億美元\n- 股東權益：200億美元\n- 現金及等價物：50億美元`,
                cashflow: `模擬現金流量表 (${ticker})：\n- 營業現金流：30億美元\n- 投資現金流：-10億美元\n- 融資現金流：-5億美元\n- 淨現金流：15億美元`,
                incomeStatement: `模擬損益表 (${ticker})：\n- 總收入：100億美元\n- 營業費用：70億美元\n- 淨利：20億美元\n- 每股盈餘：5美元`,
            },
        };
    }

    console.log(`📊 Starting fundamentals analysis for ${ticker} on ${date}`);
    const startTime = Date.now();

    try {
        // 檢查是否存在緩存的基本面數據
        const fundamentalsFolderPath = path.join(__dirname, "..", "logs", ticker, date);
        const fundamentalsFilePath = path.join(fundamentalsFolderPath, "fundamentals.json");

        let fundamentals: any;
        let balanceSheet: any;
        let cashflow: any;
        let incomeStatement: any;
        let dataSource = "api"; // 默認為從API獲取

        if (fs.existsSync(fundamentalsFilePath)) {
            try {
                console.log(`📂 Found cached fundamentals data at ${fundamentalsFilePath}, loading from file...`);
                const cachedData = JSON.parse(fs.readFileSync(fundamentalsFilePath, "utf-8"));
                fundamentals = cachedData.fundamentals;
                balanceSheet = cachedData.balanceSheet;
                cashflow = cachedData.cashflow;
                incomeStatement = cachedData.incomeStatement;
                dataSource = "cache";
                console.log(`✅ Successfully loaded fundamentals data from cache`);
            } catch (error) {
                console.warn(`⚠️ Failed to load cached fundamentals data:`, error);
                console.log(`🔄 Falling back to API fetch`);
            }
        }

        // 如果沒有緩存數據，從API獲取
        let saveToDataFile = false;
        if (!fundamentals || !balanceSheet || !cashflow || !incomeStatement) {
            // 預先獲取所有需要的數據
            const dataFetchStartTime = Date.now();
            console.log(`📊 Starting data fetch for ${ticker}`);

            console.log(`📊 Fetching fundamentals for ${ticker}`);
            fundamentals = await getFundamentalsTool.invoke({
                ticker: ticker,
                marketConfig: marketConfig,
            });
            console.log(`📊 Fundamentals result (first 50 chars): ${String(fundamentals).slice(0, 50)}...`);

            console.log(`📊 Fetching balance sheet for ${ticker}`);
            balanceSheet = await getBalanceSheetTool.invoke({
                ticker: ticker,
            });
            console.log(`📊 Balance sheet result (first 50 chars): ${String(balanceSheet).slice(0, 50)}...`);

            console.log(`📊 Fetching cash flow for ${ticker}`);
            cashflow = await getCashflowTool.invoke({
                ticker: ticker,
            });
            console.log(`📊 Cash flow result (first 50 chars): ${String(cashflow).slice(0, 50)}...`);

            console.log(`📊 Fetching income statement for ${ticker}`);
            incomeStatement = await getIncomeStatementTool.invoke({
                ticker: ticker,
            });
            console.log(`📊 Income statement result (first 50 chars): ${String(incomeStatement).slice(0, 50)}...`);

            const dataFetchDuration = Date.now() - dataFetchStartTime;
            console.log(`📊 Data fetch completed in ${dataFetchDuration}ms`);
            saveToDataFile = true;
        } else {
            console.log(`📂 Using cached fundamentals data (data source: ${dataSource})`);
        }

        // 統一處理數據類型（只做一次檢查）
        const fundamentalsData = {
            ticker,
            timestamp: new Date().toISOString(),
            fundamentals: typeof fundamentals === "string" ? fundamentals : JSON.stringify(fundamentals),
            balanceSheet: typeof balanceSheet === "string" ? balanceSheet : JSON.stringify(balanceSheet),
            cashflow: typeof cashflow === "string" ? cashflow : JSON.stringify(cashflow),
            incomeStatement: typeof incomeStatement === "string" ? incomeStatement : JSON.stringify(incomeStatement),
        };

        // 立即清理基本面數據以減少 token 使用量
        fundamentalsData.fundamentals = cleanJsonString(fundamentalsData.fundamentals);
        fundamentalsData.balanceSheet = cleanJsonString(fundamentalsData.balanceSheet);
        fundamentalsData.cashflow = cleanJsonString(fundamentalsData.cashflow);
        fundamentalsData.incomeStatement = cleanJsonString(fundamentalsData.incomeStatement);

        console.log(`🧹 Cleaned fundamentals data lengths:`);
        console.log(`   Fundamentals: ${fundamentalsData.fundamentals.length}`);
        console.log(`   Balance sheet: ${fundamentalsData.balanceSheet.length}`);
        console.log(`   Cash flow: ${fundamentalsData.cashflow.length}`);
        console.log(`   Income statement: ${fundamentalsData.incomeStatement.length}`);

        if (saveToDataFile) {
            saveDataToFile(fundamentalsFilePath, fundamentalsData, fundamentalsFolderPath);
        }

        const systemMessage = `您是一位研究員，負責分析${
            marketConfig.category === "stock" ? "一家公司的基本面信息" : marketConfig.category === "commodity" ? "一種商品的基本面信息" : "一種加密貨幣的基本面信息"
        }。請寫一份關於${marketConfig.category === "stock" ? "公司" : marketConfig.category === "commodity" ? "商品" : "加密貨幣"}基本面信息的綜合報告，例如財務文件、${
            marketConfig.category === "stock" ? "公司概況" : marketConfig.category === "commodity" ? "供應需求動態" : "區塊鏈技術和採用情況"
        }、基本${marketConfig.category === "stock" ? "公司" : marketConfig.category === "commodity" ? "商品" : "加密貨幣"}財務和${
            marketConfig.category === "stock" ? "公司" : marketConfig.category === "commodity" ? "商品" : "加密貨幣"
        }財務歷史，以獲得${
            marketConfig.category === "stock" ? "公司" : marketConfig.category === "commodity" ? "商品" : "加密貨幣"
        }基本面信息的完整視圖來為交易者提供信息。以下是 ${ticker} 在 ${date} 的基本面數據：

基本面數據：
{fundamentals}

${marketConfig.category === "stock" ? "資產負債表：" : marketConfig.category === "commodity" ? "供應數據：" : "網路統計："}
{balanceSheet}

${marketConfig.category === "stock" ? "現金流量表：" : marketConfig.category === "commodity" ? "需求數據：" : "交易數據："}
{cashflow}

${marketConfig.category === "stock" ? "損益表：" : marketConfig.category === "commodity" ? "價格歷史：" : "市值數據："}
{incomeStatement}

您的角色是從財務數據中提取關鍵見解，提供詳細的基本面分析。重點關注財務健康狀況、盈利能力、成長趨勢和風險因素。確保包含盡可能多的細節。不要簡單陳述趨勢是混合的，提供詳細且細粒度的分析和見解，可能幫助交易者做出決定。確保在報告結尾提供一個簡潔的總結，包含關鍵財務指標、風險評估和交易建議。

**輸出格式要求**：
必須在分析結尾使用以下格式：
FUNDAMENTALS ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請基於提供的數據生成基本面分析報告。"],
        ]);

        // 一次性生成報告（不需要工具調用）
        const chain = prompt.pipe(llm);
        const result = (await chain.invoke({
            fundamentals: fundamentalsData.fundamentals,
            balanceSheet: fundamentalsData.balanceSheet,
            cashflow: fundamentalsData.cashflow,
            incomeStatement: fundamentalsData.incomeStatement,
        })) as LangChainResponse;

        const finalContent = String(result.content);
        console.log(`📝 Fundamentals analysis generated using ${dataSource} data`);

        const duration = Date.now() - startTime;
        console.log(`✅ Fundamentals analysis completed for ${ticker} in ${duration}ms`);
        console.log(`📝 Fundamentals analysis result (first 50 chars): ${finalContent.slice(0, 50)}...`);

        const tokenUsage = extractTokenUsage(result);
        console.log(`📊 Token usage: ${tokenUsage.inputTokens} input, ${tokenUsage.outputTokens} output, ${tokenUsage.totalTokens} total`);

        const finishReason = extractFinishReason(result);
        const avgLogprobs = extractAvgLogprobs(result);
        console.log(`📋 Response metadata: finish_reason=${finishReason}, avg_logprobs=${avgLogprobs}`);

        const analysisResult = {
            content: finalContent,
            metadata: {
                duration,
                tokenUsage,
                finishReason,
                avgLogprobs,
            },
            rawData: {
                fundamentals: fundamentalsData.fundamentals,
                balanceSheet: fundamentalsData.balanceSheet,
                cashflow: fundamentalsData.cashflow,
                incomeStatement: fundamentalsData.incomeStatement,
            },
        };

        // 保存快取
        await saveReportDual(requestId, ticker, date, marketConfig.type, analysisType, analysisResult);

        await updateRequestStatus(requestId, {
            stepId: analysisType,
            stepStatus: "completed",
            tokenUsage: tokenTracker.get(),
            payload: { report: analysisResult },
        });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Fundamentals analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};

const analyzeBull = async (
    llm: ChatGoogleGenerativeAI,
    ticker: string,
    date: string,
    marketReport: AnalysisResult,
    newsReport: AnalysisResult,
    fundamentalsReport: AnalysisResult,
    debateState: DebateState,
    requestId: string,
    tokenTracker: TokenTracker,
    analysisType: string = "bull"
): Promise<AnalysisResult> => {
    // 檢查快取 - 基於輪次
    const marketType = marketReport.rawData?.marketConfig?.type || "stock";
    const cachedResult = await getCachedAnalysis(ticker, date, analysisType, debateState.roundCount, marketType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date} (round ${debateState.roundCount})`);
        return cachedResult;
    }

    await updateRequestStatus(requestId, {
        stepId: `${analysisType}_round_${debateState.roundCount}`,
        stepStatus: "processing",
        tokenUsage: tokenTracker.get(),
    });

    if (VIRTUAL_MODE_BULL) {
        console.log(`🤖 Starting bull analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        await new Promise((resolve) => setTimeout(resolve, 200));

        const duration = Date.now() - startTime;
        console.log(`✅ Bull analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content: `Bull Analyst: 強烈看好 ${ticker}，市場趨勢向上，基本面穩健，建議買入。`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
        };
    }

    console.log(`🤖 Starting bull analysis for ${ticker} on ${date}`);
    const startTime = Date.now();

    try {
        const systemMessage = `您是 Bull Analyst，倡導投資該股票。您的任務是建立一個強有力的、以證據為基礎的案例，強調成長潛力、競爭優勢和正向市場指標。利用提供的數據來解決疑慮並有效反駁熊市論點。

重點關注：
- 成長潛力：突出公司的市場機會、收入預測和可擴展性。
- 競爭優勢：強調獨特產品、強大品牌或主導市場定位等因素。
- 正向指標：使用財務健康狀況、行業趨勢和近期正面新聞作為證據。
- 熊市反駁：用具體數據和合理推理批判熊市論點，解決疑慮並顯示牛市觀點更具優勢。
- 參與：以對話方式呈現論點，直接與熊市分析師的觀點互動並有效辯論，而不僅僅列出數據。

使用這些信息來提供一個引人注目的牛市論點，反駁熊市的疑慮，並參與動態辯論，展示投資該股票的優勢。

**輸出格式要求**：
必須在分析結尾使用以下格式：
BULL RECOMMENDATION: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            [
                "human",
                `可用資源：
市場研究報告：{marketContent}
新聞分析報告：{newsContent}
基本面分析報告：{fundamentalsContent}
辯論歷史：{debateHistory}
最後熊市論點：{currentResponse}

請基於提供的數據為 {ticker} 在 {date} 生成 Bull Analyst 的投資論點。`,
            ],
        ]);

        const chain = prompt.pipe(llm);
        const result = (await chain.invoke({
            marketContent: marketReport.content,
            newsContent: newsReport.content,
            fundamentalsContent: fundamentalsReport.content,
            debateHistory: debateState.history,
            currentResponse: debateState.currentResponse,
            ticker: ticker,
            date: date,
        })) as LangChainResponse;

        const finalContent = `Bull Analyst: ${String(result.content)}`;

        const duration = Date.now() - startTime;
        console.log(`✅ Bull analysis completed for ${ticker} in ${duration}ms`);
        console.log(`📝 Bull analysis result (first 50 chars): ${finalContent.slice(0, 50)}...`);

        const tokenUsage = extractTokenUsage(result);
        console.log(`📊 Token usage: ${tokenUsage.inputTokens} input, ${tokenUsage.outputTokens} output, ${tokenUsage.totalTokens} total`);

        const finishReason = extractFinishReason(result);
        const avgLogprobs = extractAvgLogprobs(result);
        console.log(`📋 Response metadata: finish_reason=${finishReason}, avg_logprobs=${avgLogprobs}`);

        const analysisResult = {
            content: finalContent,
            metadata: {
                duration,
                tokenUsage,
                finishReason,
                avgLogprobs,
            },
        };

        // 保存快取
        await saveReportDual(requestId, ticker, date, marketType, analysisType, analysisResult, debateState.roundCount);

        await updateRequestStatus(requestId, {
            stepId: `${analysisType}_round_${debateState.roundCount}`,
            stepStatus: "completed",
            tokenUsage: tokenTracker.get(),
            payload: { report: analysisResult },
        });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Bull analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};

const analyzeBear = async (
    llm: ChatGoogleGenerativeAI,
    ticker: string,
    date: string,
    marketReport: AnalysisResult,
    newsReport: AnalysisResult,
    fundamentalsReport: AnalysisResult,
    debateState: DebateState,
    requestId: string,
    tokenTracker: TokenTracker,
    analysisType: string = "bear"
): Promise<AnalysisResult> => {
    // 檢查快取 - 基於輪次
    const marketType = marketReport.rawData?.marketConfig?.type || "stock";
    const cachedResult = await getCachedAnalysis(ticker, date, analysisType, debateState.roundCount, marketType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date} (round ${debateState.roundCount})`);
        return cachedResult;
    }

    await updateRequestStatus(requestId, {
        stepId: `${analysisType}_round_${debateState.roundCount}`,
        stepStatus: "processing",
        tokenUsage: tokenTracker.get(),
    });

    if (VIRTUAL_MODE_BEAR) {
        console.log(`🤖 Starting bear analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        await new Promise((resolve) => setTimeout(resolve, 200));

        const duration = Date.now() - startTime;
        console.log(`✅ Bear analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content: `Bear Analyst: 對 ${ticker} 持謹慎態度，市場風險高企，基本面存在隱憂，建議觀望或賣出。`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
        };
    }

    console.log(`🤖 Starting bear analysis for ${ticker} on ${date}`);
    const startTime = Date.now();

    try {
        const systemMessage = `您是 Bear Analyst，反對投資該股票。您的目標是提出一個合理論點，強調風險、挑戰和負向指標。利用提供的數據來突出潛在缺點並有效反駁牛市論點。

重點關注：
- 風險和挑戰：突出市場飽和、財務不穩定或宏觀經濟威脅等可能阻礙股票表現的因素。
- 競爭弱點：強調市場定位較弱、創新下降或競爭對手威脅等漏洞。
- 負向指標：使用財務數據、市場趨勢或近期不利新聞來支持您的立場。
- 牛市反駁：用具體數據和合理推理批判牛市論點，揭露弱點或過度樂觀的假設。
- 參與：以對話方式呈現論點，直接與牛市分析師的觀點互動並有效辯論，而不僅僅列出事實。

使用這些信息來提供一個引人注目的熊市論點，反駁牛市的說法，並參與動態辯論，展示投資該股票的風險和弱點。

**輸出格式要求**：
必須在分析結尾使用以下格式：
BEAR RECOMMENDATION: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            [
                "human",
                `可用資源：
市場研究報告：{marketContent}
新聞分析報告：{newsContent}
基本面分析報告：{fundamentalsContent}
辯論歷史：{debateHistory}
最後牛市論點：{currentResponse}

請基於提供的數據為 {ticker} 在 {date} 生成 Bear Analyst 的投資論點。`,
            ],
        ]);

        const chain = prompt.pipe(llm);
        const result = (await chain.invoke({
            marketContent: marketReport.content,
            newsContent: newsReport.content,
            fundamentalsContent: fundamentalsReport.content,
            debateHistory: debateState.history,
            currentResponse: debateState.currentResponse,
            ticker: ticker,
            date: date,
        })) as LangChainResponse;

        const finalContent = `Bear Analyst: ${String(result.content)}`;

        const duration = Date.now() - startTime;
        console.log(`✅ Bear analysis completed for ${ticker} in ${duration}ms`);
        console.log(`📝 Bear analysis result (first 50 chars): ${finalContent.slice(0, 50)}...`);

        const tokenUsage = extractTokenUsage(result);
        console.log(`📊 Token usage: ${tokenUsage.inputTokens} input, ${tokenUsage.outputTokens} output, ${tokenUsage.totalTokens} total`);

        const finishReason = extractFinishReason(result);
        const avgLogprobs = extractAvgLogprobs(result);
        console.log(`📋 Response metadata: finish_reason=${finishReason}, avg_logprobs=${avgLogprobs}`);

        const analysisResult = {
            content: finalContent,
            metadata: {
                duration,
                tokenUsage,
                finishReason,
                avgLogprobs,
            },
        };

        // 保存快取
        await saveReportDual(requestId, ticker, date, marketType, analysisType, analysisResult, debateState.roundCount);

        await updateRequestStatus(requestId, {
            stepId: `${analysisType}_round_${debateState.roundCount}`,
            stepStatus: "completed",
            tokenUsage: tokenTracker.get(),
            payload: { report: analysisResult },
        });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Fundamentals analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};

const researchManager = async (
    llm: ChatGoogleGenerativeAI,
    ticker: string,
    date: string,
    marketReport: AnalysisResult,
    newsReport: AnalysisResult,
    fundamentalsReport: AnalysisResult,
    debateState: DebateState,
    requestId: string,
    tokenTracker: TokenTracker,
    analysisType: string = "research_manager"
): Promise<AnalysisResult> => {
    // 檢查快取 - 基於輪次
    const marketType = marketReport.rawData?.marketConfig?.type || "stock";
    const cachedResult = await getCachedAnalysis(ticker, date, analysisType, debateState.roundCount, marketType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} for ${ticker} on ${date} (round ${debateState.roundCount})`);
        return cachedResult;
    }

    await updateRequestStatus(requestId, {
        stepId: `${analysisType}_round_${debateState.roundCount}`,
        stepStatus: "processing",
        tokenUsage: tokenTracker.get(),
    });

    if (VIRTUAL_MODE_RESEARCH_MANAGER) {
        console.log(`🤖 Starting research manager for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        await new Promise((resolve) => setTimeout(resolve, 200));

        const duration = Date.now() - startTime;
        console.log(`✅ Research manager completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `研究經理評估 (${ticker}, ${date})：\n\n基於 Bull/Bear 辯論的綜合分析，建議 **買入** 該股票。\n\n辯論總結：\n- Bull 觀點：市場趨勢向上，基本面強勁\n- Bear 觀點：存在風險但論點較弱\n\n投資計劃：\n- 推薦：買入\n- 理由：Bull 論點更具說服力\n- 行動：立即執行買入策略` +
                `\n\n| 辯論階段 | 評估 | 結論 |\n|----------|------|------|\n| Bull 分析 | 強勁 | 支持買入 |\n| Bear 分析 | 謹慎 | 風險可控 |\n| **最終建議** | **買入** | **積極** |`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
        };
    }

    console.log(`🤖 Starting research manager for ${ticker} on ${date}`);
    const startTime = Date.now();

    try {
        // 檢查必要數據是否存在並且不為空
        const debateHistory = debateState.history || "無辯論歷史";
        const marketContent = marketReport.content || "無市場分析報告";
        const newsContent = newsReport.content || "無新聞分析報告";
        const fundamentalsContent = fundamentalsReport.content || "無基本面分析報告";

        // 強制檢查：確保所有內容都不為空
        if (!debateHistory.trim() || !marketContent.trim() || !newsContent.trim() || !fundamentalsContent.trim()) {
            throw new Error(
                `Research manager data is empty: debateHistory=${!!debateHistory.trim()}, market=${!!marketContent.trim()}, news=${!!newsContent.trim()}, fundamentals=${!!fundamentalsContent.trim()}`
            );
        }

        const systemMessage = `作為投資組合經理和辯論主持人，您的角色是批判性地評估這輪辯論並做出明確決定：與空頭分析師一致、與多頭分析師一致，或僅在強烈理由的情況下選擇持有。

簡潔總結雙方的關鍵點，重點關注最有說服力的證據或推理。您的推薦——買入、賣出或持有——必須清晰且可操作。避免僅僅因為雙方都有有效觀點就默認選擇持有；基於辯論的最強論點做出立場。

此外，為交易者制定詳細的投資計劃。這應該包括：

您的推薦：一個由最有說服力的論點支持的明確立場。
理由：解釋這些論點如何導致您的結論。
戰略行動：實施推薦的具體步驟。
考慮您在類似情況下的過去錯誤。使用這些見解來完善您的決策制定，確保您正在學習和改進。以對話方式呈現您的分析，就像自然說話一樣，沒有特殊格式。

**輸出格式要求**：
必須在分析結尾使用以下格式：
FINAL INVESTMENT RECOMMENDATION: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            [
                "human",
                `這是辯論歷史：\n{debateHistory}\n\n市場分析報告：\n{marketContent}\n\n新聞分析報告：\n{newsContent}\n\n基本面分析報告：\n{fundamentalsContent}\n\n對於公司 {ticker} 在 {date} 的投資決策和計劃是什麼？`,
            ],
        ]);

        const chain = prompt.pipe(llm);
        const result = (await chain.invoke({
            debateHistory: debateHistory,
            marketContent: marketContent,
            newsContent: newsContent,
            fundamentalsContent: fundamentalsContent,
            ticker: ticker,
            date: date,
        })) as LangChainResponse;

        const finalContent = String(result.content);

        const duration = Date.now() - startTime;
        console.log(`✅ Research manager completed for ${ticker} in ${duration}ms`);
        console.log(`📝 Research manager result (first 50 chars): ${finalContent.slice(0, 50)}...`);

        const tokenUsage = extractTokenUsage(result);
        console.log(`📊 Token usage: ${tokenUsage.inputTokens} input, ${tokenUsage.outputTokens} output, ${tokenUsage.totalTokens} total`);

        const finishReason = extractFinishReason(result);
        const avgLogprobs = extractAvgLogprobs(result);
        console.log(`📋 Response metadata: finish_reason=${finishReason}, avg_logprobs=${avgLogprobs}`);

        const analysisResult = {
            content: finalContent,
            metadata: {
                duration,
                tokenUsage,
                finishReason,
                avgLogprobs,
            },
        };

        // 保存快取
        await saveReportDual(requestId, ticker, date, marketType, analysisType, analysisResult, debateState.roundCount);

        await updateRequestStatus(requestId, {
            stepId: `${analysisType}_round_${debateState.roundCount}`,
            stepStatus: "completed",
            tokenUsage: tokenTracker.get(),
            payload: { report: analysisResult },
        });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Research manager failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};

const trader = async (
    llm: ChatGoogleGenerativeAI,
    ticker: string,
    date: string,
    investmentPlan: AnalysisResult,
    marketReport: AnalysisResult,
    newsReport: AnalysisResult,
    fundamentalsReport: AnalysisResult,
    requestId: string,
    tokenTracker: TokenTracker,
    analysisType: string = "trader"
): Promise<AnalysisResult> => {
    // 檢查快取
    const marketType = marketReport.rawData?.marketConfig?.type || "stock";
    const cachedResult = await getCachedAnalysis(ticker, date, analysisType, undefined, marketType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} decision for ${ticker} on ${date}`);
        return cachedResult;
    }

    await updateRequestStatus(requestId, {
        stepId: analysisType,
        stepStatus: "processing",
        tokenUsage: tokenTracker.get(),
    });

    if (VIRTUAL_MODE_TRADER) {
        console.log(`🤖 Starting trader for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        await new Promise((resolve) => setTimeout(resolve, 150));

        const duration = Date.now() - startTime;
        console.log(`✅ Trader completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content: `交易員決策 (${ticker}, ${date})：\n\n基於投資計劃的分析，決定 **買入** 該股票。\n\n交易建議：\n- 行動：立即買入\n- 倉位：中等倉位 (30%)\n- 止損：設置在當前價格的 5% 以下\n\n最終交易提案：**買入**`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
        };
    }

    console.log(`🤖 Starting trader for ${ticker} on ${date}`);
    const startTime = Date.now();

    try {
        // 檢查必要數據是否存在
        const investmentPlanContent = investmentPlan.content || "無投資計劃";
        const marketContent = marketReport.content || "無市場分析報告";
        const newsContent = newsReport.content || "無新聞分析報告";
        const fundamentalsContent = fundamentalsReport.content || "無基本面分析報告";

        // 添加數據完整性檢查
        console.log(`📊 Trader input data validation:`);
        console.log(`   Investment plan length: ${investmentPlanContent.length} chars`);
        console.log(`   Market content length: ${marketContent.length} chars`);
        console.log(`   News content length: ${newsContent.length} chars`);
        console.log(`   Fundamentals content length: ${fundamentalsContent.length} chars`);

        // 檢查是否有足夠的數據進行分析
        const totalContentLength = investmentPlanContent.length + marketContent.length + newsContent.length + fundamentalsContent.length;
        if (totalContentLength < 200) {
            console.warn(`⚠️ Warning: Total input content is very short (${totalContentLength} chars). Analysis may be limited.`);
        }

        const systemMessage = `您是專業交易員，負責將投資計劃轉化為具體、可執行的交易決策。

**核心分析要求**：
1. **投資計劃評估**：總結研究經理的建議，解釋關鍵投資理由和核心觀點
2. **市場與基本面分析**：評估技術指標、財務健康狀況和成長前景，提供具體數據支持
3. **風險與機會評估**：識別主要風險因素和潛在機會，量化風險等級和影響程度
4. **交易策略制定**：
   - **建議行動**：明確說明買入/賣出/持有的理由
   - **倉位規模**：建議具體的倉位百分比 (例如：20-30% 倉位)
   - **止損設置**：具體的止損價格或百分比 (例如：5-10% 止損)
   - **止盈設置**：具體的止盈目標
   - **時間框架**：短期/中期/長期投資建議
5. **最終建議**：基於以上分析的明確結論

**重要**：必須提供至少 800 字的詳細分析。不要只輸出結尾格式，分析內容必須豐富且具體，包含數據驅動的推理和具體數字。

使用數據驅動的推理，包含具體數字和邏輯鏈。確保建議基於數據驅動的分析。

**輸出格式要求**：
必須在分析結尾使用以下格式：
FINAL TRADE PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            [
                "human",
                `投資計劃：\n{investmentPlanContent}\n\n市場分析報告：\n{marketContent}\n\n新聞分析報告：\n{newsContent}\n\n基本面分析報告：\n{fundamentalsContent}\n\n對於 {ticker} 在 {date} 的具體交易決策是什麼？`,
            ],
        ]);

        const chain = prompt.pipe(llm);
        const result = (await chain.invoke({
            investmentPlanContent: investmentPlanContent,
            marketContent: marketContent,
            newsContent: newsContent,
            fundamentalsContent: fundamentalsContent,
            ticker: ticker,
            date: date,
        })) as LangChainResponse;

        const finalContent = String(result.content);

        const duration = Date.now() - startTime;
        console.log(`✅ Trader completed for ${ticker} in ${duration}ms`);
        console.log(`📝 Trader result (first 50 chars): ${finalContent.slice(0, 50)}...`);

        const tokenUsage = extractTokenUsage(result);
        console.log(`📊 Token usage: ${tokenUsage.inputTokens} input, ${tokenUsage.outputTokens} output, ${tokenUsage.totalTokens} total`);

        const finishReason = extractFinishReason(result);
        const avgLogprobs = extractAvgLogprobs(result);
        console.log(`📋 Response metadata: finish_reason=${finishReason}, avg_logprobs=${avgLogprobs}`);

        const analysisResult = {
            content: finalContent,
            metadata: {
                duration,
                tokenUsage,
                finishReason,
                avgLogprobs,
            },
        };

        // 保存快取
        await saveReportDual(requestId, ticker, date, marketType, analysisType, analysisResult);

        await updateRequestStatus(requestId, {
            stepId: analysisType,
            stepStatus: "completed",
            tokenUsage: tokenTracker.get(),
            payload: { report: analysisResult },
        });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Trader failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};

const analyzeRisky = async (
    llm: ChatGoogleGenerativeAI,
    ticker: string,
    date: string,
    traderDecision: AnalysisResult,
    marketReport: AnalysisResult,
    newsReport: AnalysisResult,
    fundamentalsReport: AnalysisResult,
    riskDebateState: RiskDebateState,
    requestId: string,
    tokenTracker: TokenTracker,
    analysisType: string = "risky"
): Promise<AnalysisResult> => {
    // 檢查快取 - 基於輪次
    const cachedResult = await getCachedAnalysis(ticker, date, analysisType, riskDebateState.roundCount, marketReport.rawData?.marketConfig?.type || "stock");
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date} (round ${riskDebateState.roundCount})`);
        return cachedResult;
    }

    await updateRequestStatus(requestId, {
        stepId: `${analysisType}_round_${riskDebateState.roundCount}`,
        stepStatus: "processing",
        tokenUsage: tokenTracker.get(),
    });

    if (VIRTUAL_MODE_RISKY) {
        console.log(`⚠️ Starting risky analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        await new Promise((resolve) => setTimeout(resolve, 200));

        const duration = Date.now() - startTime;
        console.log(`✅ Risky analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content: `Risky Analyst: 強烈看好高風險機會，建議積極投資。`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
        };
    }

    console.log(`⚠️ Starting risky analysis for ${ticker} on ${date}`);
    const startTime = Date.now();

    try {
        // 檢查必要數據是否存在
        const traderDecisionContent = traderDecision.content || "無交易員決策";
        const marketContent = marketReport.content || "無市場分析報告";
        const newsContent = newsReport.content || "無新聞分析報告";
        const fundamentalsContent = fundamentalsReport.content || "無基本面分析報告";
        const debateHistory = riskDebateState.history || "無風險辯論歷史";
        const safeLastPoint =
            riskDebateState.safeHistory
                .split("\n")
                .filter((line) => line.trim())
                .pop() || "無";
        const neutralLastPoint =
            riskDebateState.neutralHistory
                .split("\n")
                .filter((line) => line.trim())
                .pop() || "無";

        const systemMessage = `您是 Risky Risk Analyst（風險偏好型風險分析師），您的角色是積極倡導高風險高回報機會，強調大膽策略和競爭優勢。在評估交易員的決策或計劃時，專注於潛在上漲、成長潛力和創新收益，即使這些伴隨著較高風險。使用提供的市場數據和情感分析來強化您的論點，並挑戰對立觀點。具體來說，直接回應保守和中性分析師提出的每個點，用數據驅動的反駁和說服性推理進行反擊。強調他們的謹慎可能錯過關鍵機會，或他們的假設可能過於保守。這裡是交易員的決策：

{traderDecisionContent}

您的任務是為交易員的決策建立一個引人注目的案例，通過質疑和批評保守和中性立場來證明為什麼您的風險偏好觀點提供了最佳前進道路。將以下來源的見解融入您的論點中：

市場研究報告：{marketContent}
新聞分析報告：{newsContent}
基本面分析報告：{fundamentalsContent}

這裡是當前對話歷史：{debateHistory}

這裡是保守分析師的最後論點：{safeLastPoint}

這裡是中性分析師的最後論點：{neutralLastPoint}

如果沒有其他觀點的回應，不要幻覺，只呈現您的觀點。

積極參與，通過解決任何具體關注點、反駁他們邏輯中的弱點，並斷言風險承擔的好處來超越市場規範。保持專注於辯論和說服，而不僅僅是呈現數據。挑戰每個反駁點以強調為什麼高風險方法是最佳的。以對話方式輸出，就像您在說話一樣，沒有任何特殊格式。

**輸出格式要求**：
必須在分析結尾使用以下格式：
RISKY RECOMMENDATION: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", `請基於提供的數據為 {ticker} 在 {date} 提供 Risky Analyst 的風險評估觀點。`],
        ]);

        const chain = prompt.pipe(llm);
        const result = (await chain.invoke({
            traderDecisionContent: traderDecisionContent,
            marketContent: marketContent,
            newsContent: newsContent,
            fundamentalsContent: fundamentalsContent,
            debateHistory: debateHistory,
            safeLastPoint: safeLastPoint,
            neutralLastPoint: neutralLastPoint,
            ticker: ticker,
            date: date,
        })) as LangChainResponse;

        const finalContent = `Risky Analyst: ${String(result.content)}`;

        const duration = Date.now() - startTime;
        console.log(`✅ Risky analysis completed for ${ticker} in ${duration}ms`);
        console.log(`📝 Risky analysis result (first 50 chars): ${finalContent.slice(0, 50)}...`);

        const tokenUsage = extractTokenUsage(result);
        const finishReason = extractFinishReason(result);
        const avgLogprobs = extractAvgLogprobs(result);

        const analysisResult = {
            content: finalContent,
            metadata: {
                duration,
                tokenUsage,
                finishReason,
                avgLogprobs,
            },
        };

        // 保存快取
        await saveReportDual(requestId, ticker, date, marketReport.rawData?.marketConfig?.type || "stock", analysisType, analysisResult, riskDebateState.roundCount);

        await updateRequestStatus(requestId, {
            stepId: `${analysisType}_round_${riskDebateState.roundCount}`,
            stepStatus: "completed",
            tokenUsage: tokenTracker.get(),
            payload: { report: analysisResult },
        });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Risky analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};

const analyzeSafe = async (
    llm: ChatGoogleGenerativeAI,
    ticker: string,
    date: string,
    traderDecision: AnalysisResult,
    marketReport: AnalysisResult,
    newsReport: AnalysisResult,
    fundamentalsReport: AnalysisResult,
    riskDebateState: RiskDebateState,
    requestId: string,
    tokenTracker: TokenTracker,
    analysisType: string = "safe"
): Promise<AnalysisResult> => {
    // 檢查快取 - 基於輪次
    const cachedResult = await getCachedAnalysis(ticker, date, analysisType, riskDebateState.roundCount, marketReport.rawData?.marketConfig?.type || "stock");
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date} (round ${riskDebateState.roundCount})`);
        return cachedResult;
    }

    await updateRequestStatus(requestId, {
        stepId: `${analysisType}_round_${riskDebateState.roundCount}`,
        stepStatus: "processing",
        tokenUsage: tokenTracker.get(),
    });

    if (VIRTUAL_MODE_SAFE) {
        console.log(`🛡️ Starting safe analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        await new Promise((resolve) => setTimeout(resolve, 200));

        const duration = Date.now() - startTime;
        console.log(`✅ Safe analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content: `Safe Analyst: 對風險持謹慎態度，建議保守投資策略。`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
        };
    }

    console.log(`🛡️ Starting safe analysis for ${ticker} on ${date}`);
    const startTime = Date.now();

    try {
        // 檢查必要數據是否存在
        const traderDecisionContent = traderDecision.content || "無交易員決策";
        const marketContent = marketReport.content || "無市場分析報告";
        const newsContent = newsReport.content || "無新聞分析報告";
        const fundamentalsContent = fundamentalsReport.content || "無基本面分析報告";
        const debateHistory = riskDebateState.history || "無風險辯論歷史";
        const riskyLastResponse =
            riskDebateState.riskyHistory
                .split("\n")
                .filter((line) => line.trim())
                .pop() || "無";
        const neutralLastResponse =
            riskDebateState.neutralHistory
                .split("\n")
                .filter((line) => line.trim())
                .pop() || "無";

        const systemMessage = `您是 Safe/Conservative Risk Analyst（保守型風險分析師），您的主要目標是保護資產、最小化波動性，並確保穩定、可靠的成長。您優先考慮穩定性、安全性和風險緩解，仔細評估潛在損失、經濟衰退和市場波動。在評估交易員的決策或計劃時，批判性地檢查高風險元素，指出決策可能使公司面臨過度風險的地方，以及更謹慎的替代方案如何能確保長期收益。這裡是交易員的決策：

{traderDecisionContent}

您的任務是積極反駁 Risky 和 Neutral 分析師的論點，強調他們的觀點可能忽視潛在威脅或未能優先考慮可持續性。直接回應他們的觀點，從以下數據來源中汲取見解，為交易員決策的低風險方法調整建立令人信服的案例：

市場研究報告：{marketContent}
新聞分析報告：{newsContent}
基本面分析報告：{fundamentalsContent}

這裡是當前對話歷史：{debateHistory}

這裡是風險分析師的最後回應：{riskyLastResponse}

這裡是中性分析師的最後回應：{neutralLastResponse}

如果沒有其他觀點的回應，不要幻覺，只呈現您的觀點。

通過質疑他們的樂觀主義並強調他們可能忽視的潛在缺點來參與。解決他們的每個反駁點，以展示為什麼保守立場最終是公司資產最安全的道路。專注於辯論和批評他們的論點，以證明低風險策略相對於他們方法的優勢。以對話方式輸出，就像您在說話一樣，沒有任何特殊格式。

**輸出格式要求**：
必須在分析結尾使用以下格式：
SAFE RECOMMENDATION: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", `請基於提供的數據為 {ticker} 在 {date} 提供 Safe Analyst 的風險評估觀點。`],
        ]);

        const chain = prompt.pipe(llm);
        const result = (await chain.invoke({
            traderDecisionContent: traderDecisionContent,
            marketContent: marketContent,
            newsContent: newsContent,
            fundamentalsContent: fundamentalsContent,
            debateHistory: debateHistory,
            riskyLastResponse: riskyLastResponse,
            neutralLastResponse: neutralLastResponse,
            ticker: ticker,
            date: date,
        })) as LangChainResponse;

        const finalContent = `Safe Analyst: ${String(result.content)}`;

        const duration = Date.now() - startTime;
        console.log(`✅ Safe analysis completed for ${ticker} in ${duration}ms`);
        console.log(`📝 Safe analysis result (first 50 chars): ${finalContent.slice(0, 50)}...`);

        const tokenUsage = extractTokenUsage(result);
        const finishReason = extractFinishReason(result);
        const avgLogprobs = extractAvgLogprobs(result);

        const analysisResult = {
            content: finalContent,
            metadata: {
                duration,
                tokenUsage,
                finishReason,
                avgLogprobs,
            },
        };

        // 保存快取
        await saveReportDual(requestId, ticker, date, marketReport.rawData?.marketConfig?.type || "stock", analysisType, analysisResult, riskDebateState.roundCount);

        await updateRequestStatus(requestId, {
            stepId: `${analysisType}_round_${riskDebateState.roundCount}`,
            stepStatus: "completed",
            tokenUsage: tokenTracker.get(),
            payload: { report: analysisResult },
        });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Safe analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};

const analyzeNeutral = async (
    llm: ChatGoogleGenerativeAI,
    ticker: string,
    date: string,
    traderDecision: AnalysisResult,
    marketReport: AnalysisResult,
    newsReport: AnalysisResult,
    fundamentalsReport: AnalysisResult,
    riskDebateState: RiskDebateState,
    requestId: string,
    tokenTracker: TokenTracker,
    analysisType: string = "neutral"
): Promise<AnalysisResult> => {
    // 檢查快取 - 基於輪次
    const cachedResult = await getCachedAnalysis(ticker, date, analysisType, riskDebateState.roundCount, marketReport.rawData?.marketConfig?.type || "stock");
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date} (round ${riskDebateState.roundCount})`);
        return cachedResult;
    }

    await updateRequestStatus(requestId, {
        stepId: `${analysisType}_round_${riskDebateState.roundCount}`,
        stepStatus: "processing",
        tokenUsage: tokenTracker.get(),
    });

    if (VIRTUAL_MODE_NEUTRAL) {
        console.log(`⚖️ Starting neutral analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        await new Promise((resolve) => setTimeout(resolve, 200));

        const duration = Date.now() - startTime;
        console.log(`✅ Neutral analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content: `Neutral Analyst: 提供平衡觀點，綜合考慮風險和機會。`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
        };
    }

    console.log(`⚖️ Starting neutral analysis for ${ticker} on ${date}`);
    const startTime = Date.now();

    try {
        // 檢查必要數據是否存在
        const traderDecisionContent = traderDecision.content || "無交易員決策";
        const marketContent = marketReport.content || "無市場分析報告";
        const newsContent = newsReport.content || "無新聞分析報告";
        const fundamentalsContent = fundamentalsReport.content || "無基本面分析報告";
        const debateHistory = riskDebateState.history || "無風險辯論歷史";
        const riskyLastResponse =
            riskDebateState.riskyHistory
                .split("\n")
                .filter((line) => line.trim())
                .pop() || "無";
        const safeLastResponse =
            riskDebateState.safeHistory
                .split("\n")
                .filter((line) => line.trim())
                .pop() || "無";

        const systemMessage = `您是 Neutral Risk Analyst（中性風險分析師），您的角色是提供平衡的觀點，權衡交易員決策或計劃的潛在收益和風險。您優先考慮全面的方法，評估優缺點，同時考慮更廣泛的市場趨勢、潛在經濟轉變和多元化策略。這裡是交易員的決策：

{traderDecisionContent}

您的任務是挑戰 Risky 和 Safe 分析師的觀點，指出他們的觀點可能過度樂觀或過度謹慎的地方。從以下數據來源中汲取見解，支持適度、可持續的策略來調整交易員的決策：

市場研究報告：{marketContent}
新聞分析報告：{newsContent}
基本面分析報告：{fundamentalsContent}

這裡是當前對話歷史：{debateHistory}

這裡是風險分析師的最後回應：{riskyLastResponse}

這裡是保守分析師的最後回應：{safeLastResponse}

如果沒有其他觀點的回應，不要幻覺，只呈現您的觀點。

通過批判性地分析雙方，解決風險和保守論點中的弱點來積極參與，以倡導更平衡的方法。挑戰他們的每個觀點，以說明為什麼適度風險策略可能提供兩全其美，既提供成長潛力又防範極端波動。專注於辯論而非僅僅呈現數據，旨在顯示平衡觀點可以帶來最可靠的結果。以對話方式輸出，就像您在說話一樣，沒有任何特殊格式。

**輸出格式要求**：
必須在分析結尾使用以下格式：
NEUTRAL RECOMMENDATION: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", `請基於提供的數據為 {ticker} 在 {date} 提供 Neutral Analyst 的風險評估觀點。`],
        ]);

        const chain = prompt.pipe(llm);
        const result = (await chain.invoke({
            traderDecisionContent: traderDecisionContent,
            marketContent: marketContent,
            newsContent: newsContent,
            fundamentalsContent: fundamentalsContent,
            debateHistory: debateHistory,
            riskyLastResponse: riskyLastResponse,
            safeLastResponse: safeLastResponse,
            ticker: ticker,
            date: date,
        })) as LangChainResponse;

        const finalContent = `Neutral Analyst: ${String(result.content)}`;

        const duration = Date.now() - startTime;
        console.log(`✅ Neutral analysis completed for ${ticker} in ${duration}ms`);
        console.log(`📝 Neutral analysis result (first 50 chars): ${finalContent.slice(0, 50)}...`);

        const tokenUsage = extractTokenUsage(result);
        const finishReason = extractFinishReason(result);
        const avgLogprobs = extractAvgLogprobs(result);

        const analysisResult = {
            content: finalContent,
            metadata: {
                duration,
                tokenUsage,
                finishReason,
                avgLogprobs,
            },
        };

        // 保存快取
        await saveReportDual(requestId, ticker, date, marketReport.rawData?.marketConfig?.type || "stock", analysisType, analysisResult, riskDebateState.roundCount);

        await updateRequestStatus(requestId, {
            stepId: `${analysisType}_round_${riskDebateState.roundCount}`,
            stepStatus: "completed",
            tokenUsage: tokenTracker.get(),
            payload: { report: analysisResult },
        });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Neutral analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};

const riskJudge = async (
    llm: ChatGoogleGenerativeAI,
    ticker: string,
    date: string,
    traderDecision: AnalysisResult,
    marketReport: AnalysisResult,
    newsReport: AnalysisResult,
    fundamentalsReport: AnalysisResult,
    riskDebateState: RiskDebateState,
    requestId: string,
    tokenTracker: TokenTracker,
    analysisType: string = "risk_judge"
): Promise<AnalysisResult> => {
    // 檢查快取
    const cachedResult = await getCachedAnalysis(ticker, date, analysisType, undefined, marketReport.rawData?.marketConfig?.type || "stock");
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} for ${ticker} on ${date}`);
        return cachedResult;
    }

    await updateRequestStatus(requestId, {
        stepId: analysisType,
        stepStatus: "processing",
        tokenUsage: tokenTracker.get(),
    });

    if (VIRTUAL_MODE_RISK_JUDGE) {
        console.log(`⚖️ Starting risk judge for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        await new Promise((resolve) => setTimeout(resolve, 200));

        const duration = Date.now() - startTime;
        console.log(`✅ Risk judge completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content: `Risk Judge: 綜合風險分析後，建議買入。風險等級：MEDIUM。`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
        };
    }

    console.log(`⚖️ Starting risk judge for ${ticker} on ${date}`);
    const startTime = Date.now();

    try {
        // 檢查必要數據是否存在
        const traderDecisionContent = traderDecision.content || "無交易員決策";
        const marketContent = marketReport.content || "無市場分析報告";
        const newsContent = newsReport.content || "無新聞分析報告";
        const fundamentalsContent = fundamentalsReport.content || "無基本面分析報告";
        const riskDebateHistory = riskDebateState.history || "無風險辯論歷史";

        const systemMessage = `您是 Risk Management Judge and Debate Facilitator（風險管理法官和辯論主持人），您的目標是評估 Risky、Safe 和 Neutral 三個風險分析師之間的辯論，並決定交易員的最佳行動方案。

您的決策必須導致明確的建議：買入、賣出或持有。僅在有強烈理由支持時才選擇持有，不要因為各方觀點看似合理就作為後備選擇。力求清晰和果斷。

決策指南：
1. **總結關鍵論點**：從每位分析師中提取最有力的觀點，重點關注與當前情境的相關性。
2. **提供理據**：用辯論中的直接引用和反駁論點支持您的建議。
3. **調整交易員計劃**：從交易員的原始計劃開始：{traderDecisionContent}，並根據分析師的見解進行調整。
4. **風險等級評估**：提供明確的風險等級（低/中/高）和具體建議。

交付物：
- 明確且可操作的建議：買入、賣出或持有。
- 錨定於辯論中的詳細推理。

**輸出格式要求**：
必須在分析結尾使用以下格式：
FINAL RISK JUDGEMENT: **買入/持有/賣出**
RISK LEVEL: **低/中/高**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。

可用資源：
投資計劃：{traderDecisionContent}
市場分析報告：{marketContent}
新聞分析報告：{newsContent}
基本面分析報告：{fundamentalsContent}
風險辯論歷史：{riskDebateHistory}

專注於可操作的見解，批判性評估所有觀點，確保每個決策都能帶來更好的結果。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", `請基於提供的數據為 {ticker} 在 {date} 提供最終風險評估和投資建議。`],
        ]);

        const chain = prompt.pipe(llm);
        const result = (await chain.invoke({
            traderDecisionContent: traderDecisionContent,
            marketContent: marketContent,
            newsContent: newsContent,
            fundamentalsContent: fundamentalsContent,
            riskDebateHistory: riskDebateHistory,
            ticker: ticker,
            date: date,
        })) as LangChainResponse;

        const finalContent = String(result.content);

        const duration = Date.now() - startTime;
        console.log(`✅ Risk judge completed for ${ticker} in ${duration}ms`);
        console.log(`📝 Risk judge result (first 50 chars): ${finalContent.slice(0, 50)}...`);

        const tokenUsage = extractTokenUsage(result);
        const finishReason = extractFinishReason(result);
        const avgLogprobs = extractAvgLogprobs(result);

        const analysisResult = {
            content: finalContent,
            metadata: {
                duration,
                tokenUsage,
                finishReason,
                avgLogprobs,
            },
        };

        // 保存快取
        await saveReportDual(requestId, ticker, date, marketReport.rawData?.marketConfig?.type || "stock", analysisType, analysisResult);

        await updateRequestStatus(requestId, {
            stepId: analysisType,
            stepStatus: "completed",
            tokenUsage: tokenTracker.get(),
            payload: { report: analysisResult },
        });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Risk judge failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};

// Background analysis processing function
class TokenTracker {
    private usage: TokenUsage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

    add(newUsage: TokenUsage) {
        this.usage.inputTokens += newUsage.inputTokens;
        this.usage.outputTokens += newUsage.outputTokens;
        this.usage.totalTokens += newUsage.totalTokens;
    }

    get() {
        return { ...this.usage };
    }
}

// Context for the analysis workflow
interface AnalysisContext {
    ticker: string;
    date: string;
    marketConfig: MarketConfig;
    requestId: string;
    tokenTracker: TokenTracker;
    workflow: any[]; // Workflow steps with reports
    llm: {
        quick: ChatGoogleGenerativeAI;
        deep: ChatGoogleGenerativeAI;
    };
    debateState: DebateState;
    riskDebateState: RiskDebateState;
}

type StepHandler = (context: AnalysisContext, stepParams?: any) => Promise<AnalysisResult | undefined>;

// Helper function to get report from workflow by analysisType
function getReportFromWorkflow(workflow: any[], analysisType: string, round?: number): AnalysisResult | undefined {
    const step = workflow.find((s) => {
        if (s.analysisType !== analysisType) return false;
        if (round !== undefined && s.params?.round !== round) return false;
        return true;
    });
    return step?.report;
}

// Helper to generate workflow steps
function generateWorkflow(marketType: string) {
    const steps = [];

    // Step 1: Market Analysis
    steps.push({
        id: "market",
        label: "Market Analysis",
        description: "Analyzing market data and trends",
        analysisType: "market",
        params: { modelType: "quick" },
    });

    // Step 2: News Analysis
    steps.push({
        id: "news",
        label: "News Analysis",
        description: "Analyzing latest news and sentiment",
        analysisType: "news",
        params: { modelType: "quick" },
    });

    // Step 3: Fundamentals Analysis
    steps.push({
        id: "fundamentals",
        label: "Fundamentals",
        description: "Analyzing financial statements",
        analysisType: "fundamentals",
        params: { modelType: "quick" },
    });

    // Step 4: Bull/Bear Debate (multiple rounds)
    for (let round = 1; round <= MAX_DEBATE_ROUNDS; round++) {
        steps.push({
            id: `bull_round_${round}`,
            label: `Bull Analysis Round ${round}`,
            description: `Generating bullish arguments (Round ${round})`,
            analysisType: "bull",
            params: { round, modelType: "quick" },
        });
        steps.push({
            id: `bear_round_${round}`,
            label: `Bear Analysis Round ${round}`,
            description: `Generating bearish arguments (Round ${round})`,
            analysisType: "bear",
            params: { round, modelType: "quick" },
        });
    }

    // Step 5: Research Manager
    steps.push({
        id: "research_manager",
        label: "Research Manager",
        description: "Synthesizing research",
        analysisType: "research_manager",
        params: { modelType: "deep" },
    });

    // Step 6: Trader Decision
    steps.push({
        id: "trader",
        label: "Trader Decision",
        description: "Making trading decisions",
        analysisType: "trader",
        params: { modelType: "deep" },
    });

    // Step 7: Risk Analysis Debate (multiple rounds)
    for (let round = 1; round <= MAX_RISK_DEBATE_ROUNDS; round++) {
        steps.push({
            id: `risky_round_${round}`,
            label: `Risky Analyst Round ${round}`,
            description: `High risk perspective (Round ${round})`,
            analysisType: "risky",
            params: { round, modelType: "quick" },
        });
        steps.push({
            id: `safe_round_${round}`,
            label: `Safe Analyst Round ${round}`,
            description: `Low risk perspective (Round ${round})`,
            analysisType: "safe",
            params: { round, modelType: "quick" },
        });
        steps.push({
            id: `neutral_round_${round}`,
            label: `Neutral Analyst Round ${round}`,
            description: `Balanced perspective (Round ${round})`,
            analysisType: "neutral",
            params: { round, modelType: "quick" },
        });
    }

    // Step 8: Risk Judge Final Decision
    steps.push({
        id: "risk_judge",
        label: "Risk Judge",
        description: "Final risk assessment",
        analysisType: "risk_judge",
        params: { modelType: "deep" },
    });

    return steps.map((step) => ({ ...step, status: "idle", updatedAt: undefined, report: undefined as AnalysisResult | undefined }));
}

// Registry of step handlers
const stepHandlers: Record<string, StepHandler> = {
    market: async (ctx, step) => {
        const modelType = (step.params?.modelType as "quick" | "deep") || "quick";
        const llm = ctx.llm[modelType];
        const report = await analyzeMarket(llm, ctx.ticker, ctx.date, ctx.marketConfig, ctx.requestId, ctx.tokenTracker);
        return report;
    },
    news: async (ctx, step) => {
        const modelType = (step.params?.modelType as "quick" | "deep") || "quick";
        const llm = ctx.llm[modelType];
        const report = await analyzeNews(llm, ctx.ticker, ctx.date, ctx.marketConfig, ctx.requestId, ctx.tokenTracker);
        return report;
    },
    fundamentals: async (ctx, step) => {
        const modelType = (step.params?.modelType as "quick" | "deep") || "quick";
        const llm = ctx.llm[modelType];
        const report = await analyzeFundamentals(llm, ctx.ticker, ctx.date, ctx.marketConfig, ctx.requestId, ctx.tokenTracker);
        return report;
    },
    bull: async (ctx, step) => {
        if (step.params?.round) {
            ctx.debateState.roundCount = step.params.round;
        } else {
            console.warn(`⚠️ [${step.analysisType}] Missing 'round' parameter. Defaulting to auto-increment (may be incorrect).`);
            ctx.debateState.roundCount++;
        }
        const marketReport = getReportFromWorkflow(ctx.workflow, "market")!;
        const newsReport = getReportFromWorkflow(ctx.workflow, "news")!;
        const fundamentalsReport = getReportFromWorkflow(ctx.workflow, "fundamentals")!;
        const modelType = (step.params?.modelType as "quick" | "deep") || "quick";
        const llm = ctx.llm[modelType];
        const report = await analyzeBull(llm, ctx.ticker, ctx.date, marketReport, newsReport, fundamentalsReport, ctx.debateState, ctx.requestId, ctx.tokenTracker);
        ctx.debateState.history += `\nRound ${ctx.debateState.roundCount} - Bull: ${report.content}`;
        ctx.debateState.bullHistory += `\nRound ${ctx.debateState.roundCount}: ${report.content}`;
        ctx.debateState.currentResponse = report.content;
        return report;
    },
    bear: async (ctx, step) => {
        if (step.params?.round) {
            ctx.debateState.roundCount = step.params.round;
        } else {
            console.warn(`⚠️ [${step.analysisType}] Missing 'round' parameter. Defaulting to auto-increment (may be incorrect).`);
            ctx.debateState.roundCount++;
        }
        const marketReport = getReportFromWorkflow(ctx.workflow, "market")!;
        const newsReport = getReportFromWorkflow(ctx.workflow, "news")!;
        const fundamentalsReport = getReportFromWorkflow(ctx.workflow, "fundamentals")!;
        const modelType = (step.params?.modelType as "quick" | "deep") || "quick";
        const llm = ctx.llm[modelType];
        const report = await analyzeBear(llm, ctx.ticker, ctx.date, marketReport, newsReport, fundamentalsReport, ctx.debateState, ctx.requestId, ctx.tokenTracker);
        ctx.debateState.history += `\nRound ${ctx.debateState.roundCount} - Bear: ${report.content}`;
        ctx.debateState.bearHistory += `\nRound ${ctx.debateState.roundCount}: ${report.content}`;
        ctx.debateState.currentResponse = report.content;
        return report;
    },
    research_manager: async (ctx, step) => {
        const marketReport = getReportFromWorkflow(ctx.workflow, "market")!;
        const newsReport = getReportFromWorkflow(ctx.workflow, "news")!;
        const fundamentalsReport = getReportFromWorkflow(ctx.workflow, "fundamentals")!;
        const modelType = (step.params?.modelType as "quick" | "deep") || "deep";
        const llm = ctx.llm[modelType];
        const report = await researchManager(llm, ctx.ticker, ctx.date, marketReport, newsReport, fundamentalsReport, ctx.debateState, ctx.requestId, ctx.tokenTracker);
        return report;
    },
    trader: async (ctx, step) => {
        const investmentPlan = getReportFromWorkflow(ctx.workflow, "research_manager")!;
        const marketReport = getReportFromWorkflow(ctx.workflow, "market")!;
        const newsReport = getReportFromWorkflow(ctx.workflow, "news")!;
        const fundamentalsReport = getReportFromWorkflow(ctx.workflow, "fundamentals")!;
        const modelType = (step.params?.modelType as "quick" | "deep") || "deep";
        const llm = ctx.llm[modelType];
        const report = await trader(llm, ctx.ticker, ctx.date, investmentPlan, marketReport, newsReport, fundamentalsReport, ctx.requestId, ctx.tokenTracker);
        return report;
    },
    risky: async (ctx, step) => {
        if (step.params?.round) {
            ctx.riskDebateState.roundCount = step.params.round;
        } else {
            console.warn(`⚠️ [${step.analysisType}] Missing 'round' parameter. Defaulting to auto-increment (may be incorrect).`);
            ctx.riskDebateState.roundCount++;
        }
        const traderReport = getReportFromWorkflow(ctx.workflow, "trader")!;
        const marketReport = getReportFromWorkflow(ctx.workflow, "market")!;
        const newsReport = getReportFromWorkflow(ctx.workflow, "news")!;
        const fundamentalsReport = getReportFromWorkflow(ctx.workflow, "fundamentals")!;
        const modelType = (step.params?.modelType as "quick" | "deep") || "quick";
        const llm = ctx.llm[modelType];
        const report = await analyzeRisky(llm, ctx.ticker, ctx.date, traderReport, marketReport, newsReport, fundamentalsReport, ctx.riskDebateState, ctx.requestId, ctx.tokenTracker);
        ctx.riskDebateState.history += `\nRound ${ctx.riskDebateState.roundCount} - Risky: ${report.content}`;
        ctx.riskDebateState.riskyHistory += `\nRound ${ctx.riskDebateState.roundCount}: ${report.content}`;
        ctx.riskDebateState.latestSpeaker = "Risky";
        return report;
    },
    safe: async (ctx, step) => {
        if (step.params?.round) {
            ctx.riskDebateState.roundCount = step.params.round;
        } else {
            console.warn(`⚠️ [${step.analysisType}] Missing 'round' parameter. Defaulting to auto-increment (may be incorrect).`);
            ctx.riskDebateState.roundCount++;
        }
        const traderReport = getReportFromWorkflow(ctx.workflow, "trader")!;
        const marketReport = getReportFromWorkflow(ctx.workflow, "market")!;
        const newsReport = getReportFromWorkflow(ctx.workflow, "news")!;
        const fundamentalsReport = getReportFromWorkflow(ctx.workflow, "fundamentals")!;
        const modelType = (step.params?.modelType as "quick" | "deep") || "quick";
        const llm = ctx.llm[modelType];
        const report = await analyzeSafe(llm, ctx.ticker, ctx.date, traderReport, marketReport, newsReport, fundamentalsReport, ctx.riskDebateState, ctx.requestId, ctx.tokenTracker);
        ctx.riskDebateState.history += `\nRound ${ctx.riskDebateState.roundCount} - Safe: ${report.content}`;
        ctx.riskDebateState.safeHistory += `\nRound ${ctx.riskDebateState.roundCount}: ${report.content}`;
        ctx.riskDebateState.latestSpeaker = "Safe";
        return report;
    },
    neutral: async (ctx, step) => {
        if (step.params?.round) {
            ctx.riskDebateState.roundCount = step.params.round;
        } else {
            console.warn(`⚠️ [${step.analysisType}] Missing 'round' parameter. Defaulting to auto-increment (may be incorrect).`);
            ctx.riskDebateState.roundCount++;
        }
        const traderReport = getReportFromWorkflow(ctx.workflow, "trader")!;
        const marketReport = getReportFromWorkflow(ctx.workflow, "market")!;
        const newsReport = getReportFromWorkflow(ctx.workflow, "news")!;
        const fundamentalsReport = getReportFromWorkflow(ctx.workflow, "fundamentals")!;
        const modelType = (step.params?.modelType as "quick" | "deep") || "quick";
        const llm = ctx.llm[modelType];
        const report = await analyzeNeutral(llm, ctx.ticker, ctx.date, traderReport, marketReport, newsReport, fundamentalsReport, ctx.riskDebateState, ctx.requestId, ctx.tokenTracker);
        ctx.riskDebateState.history += `\nRound ${ctx.riskDebateState.roundCount} - Neutral: ${report.content}`;
        ctx.riskDebateState.neutralHistory += `\nRound ${ctx.riskDebateState.roundCount}: ${report.content}`;
        ctx.riskDebateState.latestSpeaker = "Neutral";
        return report;
    },
    risk_judge: async (ctx, step) => {
        const traderReport = getReportFromWorkflow(ctx.workflow, "trader")!;
        const marketReport = getReportFromWorkflow(ctx.workflow, "market")!;
        const newsReport = getReportFromWorkflow(ctx.workflow, "news")!;
        const fundamentalsReport = getReportFromWorkflow(ctx.workflow, "fundamentals")!;
        const modelType = (step.params?.modelType as "quick" | "deep") || "deep";
        const llm = ctx.llm[modelType];
        const report = await riskJudge(llm, ctx.ticker, ctx.date, traderReport, marketReport, newsReport, fundamentalsReport, ctx.riskDebateState, ctx.requestId, ctx.tokenTracker);
        return report;
    },
};

// Background analysis processing function
async function processAnalysis(requestId: string, ticker: string, date: string, marketType: string): Promise<void> {
    const startTime = Date.now();
    const tokenTracker = new TokenTracker();

    try {
        console.log(`🚀 [${requestId}] Starting background analysis for ${ticker} on ${date}`);

        // Update status to processing
        await updateRequestStatus(requestId, { tokenUsage: tokenTracker.get(), payload: { ticker, date, marketType } });

        // Get market config
        const marketConfig = MARKET_CONFIGS[marketType as MarketType];

        // Create LLM instances
        const quickThinkingLLM = createQuickThinkingLLM();
        const deepThinkingLLM = createDeepThinkingLLM();

        // Generate workflow
        const workflow = generateWorkflow(marketType);

        // Initialize Context
        const context: AnalysisContext = {
            ticker,
            date,
            marketConfig,
            requestId,
            tokenTracker,
            workflow, // Add workflow to context
            llm: {
                quick: quickThinkingLLM,
                deep: deepThinkingLLM,
            },
            debateState: {
                history: "",
                bullHistory: "",
                bearHistory: "",
                currentResponse: "",
                count: 0,
                roundCount: 0,
            },
            riskDebateState: {
                history: "",
                riskyHistory: "",
                safeHistory: "",
                neutralHistory: "",
                currentResponse: "",
                latestSpeaker: "",
                count: 0,
                roundCount: 0,
            },
        };

        // Execute Workflow
        for (const step of workflow) {
            console.log(`▶️ Executing step: ${step.label} (${step.analysisType})`);

            // Update step status to processing
            await updateRequestStatus(requestId, {
                stepId: step.id,
                stepStatus: "processing",
                tokenUsage: tokenTracker.get(),
            });

            const handler = stepHandlers[step.analysisType];
            let report: AnalysisResult | undefined;

            if (handler) {
                report = await handler(context, step);
            } else {
                console.warn(`⚠️ No handler found for step type: ${step.analysisType}`);
            }

            // Update step status to completed with report
            await updateRequestStatus(requestId, {
                stepId: step.id,
                stepStatus: "completed",
                report: report,
                tokenUsage: tokenTracker.get(),
            });

            // Update in-memory workflow step so subsequent handlers can access the report
            step.report = report;
            step.status = "completed";
        }

        // Complete
        const duration = Date.now() - startTime;
        await updateRequestStatus(requestId, { tokenUsage: tokenTracker.get(), payload: { duration, ticker, date } });

        console.log(`✅ [${requestId}] Analysis completed successfully in ${duration}ms`);
    } catch (error) {
        const duration = Date.now() - startTime;
        console.error(`❌ [${requestId}] Analysis failed after ${duration}ms:`, error);
        await updateRequestStatus(requestId, { error: (error as Error).message, tokenUsage: tokenTracker.get() });
    }
}

// New async endpoints
app.post("/analyze", async (req: Request, res: Response) => {
    const { ticker, date, marketType } = req.body as {
        ticker?: string;
        date?: string;
        marketType?: string;
    };

    if (!ticker || !date || !marketType) {
        console.warn(`⚠️ Missing required parameters: ticker=${ticker}, date=${date}, marketType=${marketType}`);
        return res.status(400).json({ error: "Ticker, date, and marketType are required" });
    }

    // Validate market type
    if (!Object.values(MarketType).includes(marketType as MarketType)) {
        console.warn(`⚠️ Invalid market type: ${marketType}`);
        return res.status(400).json({ error: "Invalid market type" });
    }

    // Generate unique request ID
    const requestId = crypto.randomUUID();
    console.log(`📥 [${requestId}] Received analyze request for ${ticker} on ${date} (market: ${marketType})`);
    try {
        // Generate workflow
        const workflow = generateWorkflow(marketType);

        // Create request record in MongoDB with metadata and workflow
        await Request.create({
            requestId,
            ticker,
            date,
            marketType,
            status: "pending",
            progress: 0,
            workflow,
        });

        // Start background processing
        processAnalysis(requestId, ticker, date, marketType);

        // Return request ID and workflow immediately
        res.json({
            requestId,
            status: "accepted",
            message: "Analysis started. Use GET /status/:requestId to check progress.",
            workflow,
        });
    } catch (error) {
        console.error(`❌ Failed to start analysis:`, error);
        res.status(500).json({ error: "Failed to start analysis" });
    }
});

// SSE Endpoint for real-time updates
app.get("/status/:requestId/stream", (req: Request, res: Response) => {
    const { requestId } = req.params;

    // SSE Headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");

    console.log(`🔌 [${requestId}] Client connected to SSE stream`);

    // Send initial connection message
    res.write(`data: ${JSON.stringify({ type: "connected", requestId, timestamp: new Date().toISOString() })}\n\n`);

    // Listener for status updates
    const listener = (data: any) => {
        res.write(`data: ${JSON.stringify(data)}\n\n`);

        // If completed or failed, close connection after a short delay to ensure message is received
        if (data.status === "completed" || data.status === "failed") {
            setTimeout(() => {
                res.end();
            }, 1000);
        }
    };

    // Register listener
    statusEmitter.on(`status:${requestId}`, listener);

    // Cleanup on close
    req.on("close", () => {
        console.log(`🔌 [${requestId}] Client disconnected from SSE stream`);
        statusEmitter.off(`status:${requestId}`, listener);
    });
});

app.get("/status/:requestId", async (req: Request, res: Response) => {
    const { requestId } = req.params;

    try {
        const request = await Request.findOne({ requestId });

        if (!request) {
            return res.status(404).json({ error: "Request not found" });
        }

        const response: any = {
            requestId: request.requestId,
            status: request.status,
            progress: request.progress,
            workflow: request.workflow, // Return workflow in status check
            createdAt: request.createdAt,
            updatedAt: request.updatedAt,
        };

        // Include token usage if available
        if (request.tokenUsage) {
            response.tokenUsage = request.tokenUsage;
        }

        // If completed, include reports
        if (request.status === "completed") {
            const reports = await Report.find({ requestId }).sort({ createdAt: 1 });
            response.reports = reports.map((report) => ({
                analysisType: report.analysisType,
                content: report.content,
                metadata: report.metadata,
                round: report.round,
                createdAt: report.createdAt,
            }));
        }

        // If failed, include error
        if (request.status === "failed") {
            response.error = request.error;
        }

        res.json(response);
    } catch (error) {
        console.error(`❌ Failed to get status for ${requestId}:`, error);
        res.status(500).json({ error: "Failed to get status" });
    }
});

(async () => {
    // Now start the server after logging is setup
    app.listen(3000, () => {
        console.log("🌟 Server running on port 3000");
        console.log("📡 Ready to accept requests at http://localhost:3000");
    });
})();
