import { Router } from "express";
import { stockController } from "@/controllers/stockController";
// import { authenticate, requireRole } from "@/middlewares/auth"; // Assuming we have these, using placeholders for now if not or commenting out authentication for Phase 1 if needed.
// Note: The prompt implies integrating authentication later or using existing ones.
// I will verify existing middlewares.

const router = Router();

// Middleware placeholder - Assuming we want to protect these routes
// router.use(authenticate);
// router.use(requireRole('admin'));

// Create Stock
router.post("/", stockController.createStock);

// List Stocks
router.get("/", stockController.listStocks);

// Get Single Stock
router.get("/:id", stockController.getStock);

// Update Stock
router.put("/:id", stockController.updateStock);

// Delete Stock
router.delete("/:id", stockController.deleteStock);

export default router;
