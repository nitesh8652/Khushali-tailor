import asyncHandler from "express-async-handler";
import Order from "../models/Order.js";
import User from "../models/User.js";

export const getDashboardStats = asyncHandler(async (req, res) => {
  const totalOrders = await Order.countDocuments();
  const customers = await User.countDocuments({ role: "customer" });
  const pendingOrders = await Order.countDocuments({ status: "Pending" });
  const revenueAgg = await Order.aggregate([
    { $match: { paymentStatus: "Paid" } },
    { $group: { _id: null, total: { $sum: "$totalAmount" } } }
  ]);
  const revenue = revenueAgg[0]?.total || 0;

  res.json({ totalOrders, revenue, customers, pendingOrders });
});

export const getAllOrdersAdmin = asyncHandler(async (req, res) => {
  const orders = await Order.find()
    .sort({ createdAt: -1 })
    .populate("userId", "name email")
    .populate("items.productId");
  res.json(orders);
});

export const updateOrderStatusAdmin = asyncHandler(async (req, res) => {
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
