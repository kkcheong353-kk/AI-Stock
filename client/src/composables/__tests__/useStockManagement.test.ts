import { describe, it, expect, vi, beforeEach } from "vitest";
import { useStockManagement } from "../useStockManagement";
import axiosInstance from "@/utils/axiosInstance";

// Mock axiosInstance
vi.mock("@/utils/axiosInstance", () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
    },
}));

describe("useStockManagement", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should fetch stocks successfully", async () => {
        const { fetchStocks, loading } = useStockManagement();

        const mockData = {
            stocks: [{ symbol: "AAPL", name: "Apple" }],
            pagination: { total: 1, page: 1, limit: 10, pages: 1 },
        };

        (axiosInstance.get as any).mockResolvedValue({
            data: { success: true, data: mockData },
        });

        const filter = { page: 1, limit: 10 };
        const result = await fetchStocks(filter);

        expect(result).toEqual(mockData);
        expect(axiosInstance.get).toHaveBeenCalledWith("/api/stock-management", { params: filter });
    });

    it("should create stock successfully", async () => {
        const { createStock } = useStockManagement();
        const newStock = { symbol: "TSLA", name: "Tesla" };

        (axiosInstance.post as any).mockResolvedValue({
            data: { success: true, data: { ...newStock, _id: "123" } },
        });

        const result = await createStock(newStock);

        expect(result).toMatchObject(newStock);
        expect(axiosInstance.post).toHaveBeenCalledWith("/api/stock-management", newStock);
    });

    it("should update stock successfully", async () => {
        const { updateStock } = useStockManagement();
        const updateData = { name: "New Name" };

        (axiosInstance.put as any).mockResolvedValue({
            data: { success: true, data: { _id: "123", ...updateData } },
        });

        const result = await updateStock("123", updateData);

        expect(result).toMatchObject(updateData);
        expect(axiosInstance.put).toHaveBeenCalledWith("/api/stock-management/123", updateData);
    });

    it("should delete stock successfully", async () => {
        const { deleteStock } = useStockManagement();

        (axiosInstance.delete as any).mockResolvedValue({
            data: { success: true },
        });

        await deleteStock("123");

        expect(axiosInstance.delete).toHaveBeenCalledWith("/api/stock-management/123");
    });

    it("should handle error on fetch", async () => {
        const { fetchStocks, error } = useStockManagement();

        (axiosInstance.get as any).mockRejectedValue({
            message: "Network Error",
        });

        await expect(fetchStocks({})).rejects.toThrow();
        expect(error.value).toBe("Network Error");
    });
});
