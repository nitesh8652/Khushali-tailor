import asyncHandler from "express-async-handler";
import Measurement from "../models/Measurement.js";

export const createMeasurement = asyncHandler(async (req, res) => {
  const measurement = await Measurement.create({
    ...req.body,
    userId: req.user._id
  });
  res.status(201).json(measurement);
});

export const getMyMeasurements = asyncHandler(async (req, res) => {
  const measurements = await Measurement.find({ userId: req.user._id }).sort({
    createdAt: -1
  });
  res.json(measurements);
});

export const updateMeasurement = asyncHandler(async (req, res) => {
  const measurement = await Measurement.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    req.body,
    { new: true }
  );
  if (!measurement) {
    res.status(404);
    throw new Error("Measurement not found");
  }
  res.json(measurement);
});
