import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    razorpayPaymentId: { type: String, unique: true, sparse: true },
    razorpayOrderId: { type: String, default: "" },
    razorpaySignature: { type: String, default: "" },
    amount: { type: Number, min: 0 },
    method: { type: String, default: "" },
    status: { type: String, enum: ["Pending", "Paid", "Failed"], default: "Pending" },
    paidAt: { type: Date }
  },
  { timestamps: { createdAt: "createdAt", updatedAt: false } }
);

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;
