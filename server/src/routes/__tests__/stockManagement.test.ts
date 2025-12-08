import request from "supertest";
import app from "@/app";
import { Stock } from "@/models/Stock";
import { MarketType } from "@/types";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

let mongoServer: MongoMemoryServer;

describe("Stock Management API", () => {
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

    describe("GET /api/stocks", () => {
        it("should return empty list when no stocks", async () => {
            const res = await request(app).get("/api/stocks?q=AAPL");
            expect(res.status).toBe(200);
            expect(res.body).toEqual([]);
        });

        it("should search and return stocks", async () => {
            await Stock.create({
                symbol: "AAPL",
                name: "Apple Inc.",
                market: MarketType.US,
                exchange: "NASDAQ",
                currency: "USD",
                type: "stock",
                dataSource: "manual",
                isActive: true,
            });

            const res = await request(app).get("/api/stocks?q=App");
            expect(res.status).toBe(200);
            expect(res.body).toBeInstanceOf(Array);
            expect(res.body.length).toBe(1);
            expect(res.body[0].symbol).toBe("AAPL");
        });
    });

    describe("POST /api/stock-management", () => {
        it("should create a new stock", async () => {
            const newStock = {
                symbol: "TSLA",
                name: "Tesla Inc.",
                market: MarketType.US,
                exchange: "NASDAQ",
                currency: "USD",
                type: "stock",
                dataSource: "manual",
            };

            const res = await request(app).post("/api/stock-management").send(newStock);

            expect(res.status).toBe(201);
            expect(res.body.symbol).toBe("TSLA");

            const savedStock = await Stock.findOne({ symbol: "TSLA" });
            expect(savedStock).toBeTruthy();
        });
    });
});
