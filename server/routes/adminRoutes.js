import express from "express";
import {
  getDashboardStats,
  getAllOrdersAdmin,
  updateOrderStatusAdmin
} from "../controllers/adminController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

router.get("/dashboard", authMiddleware, adminMiddleware, getDashboardStats);
router.get("/orders", authMiddleware, adminMiddleware, getAllOrdersAdmin);
router.put("/orders/:id", authMiddleware, adminMiddleware, updateOrderStatusAdmin);

export default router;
