import { describe, it, expect, vi, beforeEach } from "vitest";
import { useStockSearch } from "../useStockSearch";
import axiosInstance from "@/utils/axiosInstance";

// Mock axiosInstance
vi.mock("@/utils/axiosInstance", () => ({
    default: {
        get: vi.fn(),
    },
}));

describe("useStockSearch", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should initialize with empty results", () => {
        const { results, loading, error } = useStockSearch();
        expect(results.value).toEqual([]);
        expect(loading.value).toBe(false);
        expect(error.value).toBeNull();
    });

    it("should perform search successfully", async () => {
        const { searchStocksImmediate, results, loading, error } = useStockSearch();

        const mockData = [{ symbol: "AAPL", name: "Apple Inc.", market: "US", type: "Equity" }];

        (axiosInstance.get as any).mockResolvedValue({
            data: {
                success: true,
                data: mockData,
            },
        });

        const searchPromise = searchStocksImmediate("AAPL");
        expect(loading.value).toBe(true);

        await searchPromise;

        expect(loading.value).toBe(false);
        expect(results.value).toEqual(mockData);
        expect(error.value).toBeNull();
        expect(axiosInstance.get).toHaveBeenCalledWith("/api/stocks", {
            params: { q: "AAPL" },
        });
    });

    it("should handle empty query", async () => {
        const { searchStocksImmediate, results } = useStockSearch();
        await searchStocksImmediate("");
        expect(results.value).toEqual([]);
        expect(axiosInstance.get).not.toHaveBeenCalled();
    });

    it("should handle error correctly", async () => {
        const { searchStocksImmediate, results, error } = useStockSearch();

        (axiosInstance.get as any).mockRejectedValue({
            response: {
                data: { error: "Network Error" },
            },
        });

        await searchStocksImmediate("FAIL");

        expect(error.value).toBe("Network Error");
        expect(results.value).toEqual([]);
    });

    it("should handle market filter", async () => {
        const { searchStocksImmediate } = useStockSearch();

        (axiosInstance.get as any).mockResolvedValue({
            data: { success: true, data: [] },
        });

        await searchStocksImmediate("AAPL", "US");

        expect(axiosInstance.get).toHaveBeenCalledWith("/api/stocks", {
            params: { q: "AAPL", market: "US" },
        });
    });
});
