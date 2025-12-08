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

    describe("GET /api/stocks (Search)", () => {
        it("should return empty list when no stocks", async () => {
            const res = await request(app).get("/api/stocks?q=AAPL");
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toEqual([]);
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
            expect(res.body.success).toBe(true);
            expect(res.body.data.length).toBe(1);
            expect(res.body.data[0].symbol).toBe("AAPL");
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
                isActive: true,
            };

            const res = await request(app).post("/api/stock-management").send(newStock);

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.symbol).toBe("TSLA");

            const savedStock = await Stock.findOne({ symbol: "TSLA" });
            expect(savedStock).toBeTruthy();
        });

        it("should fail validation if symbol missing", async () => {
            const res = await request(app).post("/api/stock-management").send({
                name: "No Symbol",
            });
            expect(res.status).toBe(400); // Or 500 depending on mongoose validation error handler
            expect(res.body.success).toBe(false);
        });
    });

    describe("PUT /api/stock-management/:id", () => {
        it("should update an existing stock", async () => {
            const stock = await Stock.create({
                symbol: "NVDA",
                name: "Nvidia",
                market: MarketType.US,
            });

            const res = await request(app).put(`/api/stock-management/${stock._id}`).send({ name: "NVIDIA Corp" });

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.name).toBe("NVIDIA Corp");

            const updated = await Stock.findById(stock._id);
            expect(updated?.name).toBe("NVIDIA Corp");
        });

        it("should return 404 for non-existent id", async () => {
            const fakeId = new mongoose.Types.ObjectId();
            const res = await request(app).put(`/api/stock-management/${fakeId}`).send({ name: "Ghost" });

            expect(res.status).toBe(404);
            expect(res.body.success).toBe(false);
        });
    });

    describe("DELETE /api/stock-management/:id", () => {
        it("should delete a stock", async () => {
            const stock = await Stock.create({
                symbol: "MSFT",
                name: "Microsoft",
                market: MarketType.US,
            });

            const res = await request(app).delete(`/api/stock-management/${stock._id}`);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);

            const deleted = await Stock.findById(stock._id);
            expect(deleted).toBeNull();
        });

        it("should return 404 for non-existent id", async () => {
            const fakeId = new mongoose.Types.ObjectId();
            const res = await request(app).delete(`/api/stock-management/${fakeId}`);

            expect(res.status).toBe(404);
            expect(res.body.success).toBe(false);
        });
    });

    describe("GET /api/stock-management (List)", () => {
        it("should list stocks with pagination", async () => {
            await Stock.create([
                { symbol: "A", name: "A", market: "US" },
                { symbol: "B", name: "B", market: "US" },
                { symbol: "C", name: "C", market: "US" },
            ]);

            const res = await request(app).get("/api/stock-management?page=1&limit=2");

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.stocks.length).toBe(2);
            expect(res.body.data.pagination.total).toBe(3);
        });

        it("should filter by market", async () => {
            await Stock.create([
                { symbol: "A", name: "A", market: "US" },
                { symbol: "B", name: "B", market: "HK" },
            ]);

            const res = await request(app).get("/api/stock-management?market=HK");

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.stocks.length).toBe(1);
            expect(res.body.data.stocks[0].symbol).toBe("B");
        });
    });
});
