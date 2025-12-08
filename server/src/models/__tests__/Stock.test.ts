import mongoose from "mongoose";
import { Stock } from "../Stock";
import { MarketType } from "@/types";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongoServer: MongoMemoryServer;

describe("Stock Model", () => {
    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        const uri = mongoServer.getUri();
        await mongoose.connect(uri);
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    afterEach(async () => {
        await Stock.deleteMany({});
    });

    it("should create a stock record", async () => {
        const stockData = {
            symbol: "TEST",
            name: "Test Company",
            market: MarketType.US,
            exchange: "NASDAQ",
            currency: "USD",
            type: "stock",
            dataSource: "manual",
        };

        const stock = new Stock(stockData);
        await stock.save();

        const foundStock = await Stock.findOne({ symbol: "TEST" });
        expect(foundStock).toBeDefined();
        expect(foundStock?.name).toBe("Test Company");
    });

    it("should search stocks via static method", async () => {
        await Stock.create({
            symbol: "AAPL",
            name: "Apple Inc.",
            market: MarketType.US,
            exchange: "NASDAQ",
            currency: "USD",
            type: "stock",
            dataSource: "manual",
            searchCount: 10,
        });

        await Stock.create({
            symbol: "MSFT",
            name: "Microsoft",
            market: MarketType.US,
            exchange: "NASDAQ",
            currency: "USD",
            type: "stock",
            dataSource: "manual",
            searchCount: 5,
        });

        const results = await Stock.search("App", MarketType.US);
        expect(results.length).toBe(1);
        expect(results[0].symbol).toBe("AAPL");
    });

    it("should increment search count", async () => {
        const stock = await Stock.create({
            symbol: "GOOGL",
            name: "Google",
            market: MarketType.US,
            exchange: "NASDAQ",
            currency: "USD",
            type: "stock",
            dataSource: "manual",
            searchCount: 0,
        });

        await stock.incrementSearchCount();

        const updated = await Stock.findOne({ symbol: "GOOGL" });
        expect(updated?.searchCount).toBe(1);
        expect(updated?.lastSearchedAt).toBeDefined();
    });
});
