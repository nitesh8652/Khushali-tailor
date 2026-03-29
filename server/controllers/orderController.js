import asyncHandler from "express-async-handler";
import Order from "../models/Order.js";

export const createOrder = asyncHandler(async (req, res) => {
  const { items, measurementId, totalAmount, deliveryAddress } = req.body;
  if (!items || items.length === 0) {
    res.status(400);
    throw new Error("Order items are required");
  }
  const order = await Order.create({
    userId: req.user._id,
    items,
    measurementId,
    totalAmount,
    deliveryAddress
  });
  res.status(201).json(order);
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .populate("items.productId");
  res.json(orders);
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    userId: req.user._id
  }).populate("items.productId");
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  res.json(order);
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    userId: req.user._id
  });
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  if (order.status !== "Pending") {
    res.status(400);
    throw new Error("Only pending orders can be cancelled");
  }
  order.status = "Cancelled";
  await order.save();
  res.json(order);
});

export const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find()
    .sort({ createdAt: -1 })
    .populate("userId", "name email")
    .populate("items.productId");
  res.json(orders);
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  order.status = status || order.status;
  await order.save();
  res.json(order);
});
