import express from "express";
import {
  createMeasurement,
  getMyMeasurements,
  updateMeasurement
} from "../controllers/measurementController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", authMiddleware, createMeasurement);
router.get("/me", authMiddleware, getMyMeasurements);
router.put("/:id", authMiddleware, updateMeasurement);

export default router;
