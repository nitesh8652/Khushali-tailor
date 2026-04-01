import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ["Kurta", "Sherwani", "Pants", "Shirt", "Suit", "Blazer", "Dhoti"],
      required: true
    },
    fabricType: { type: String, default: "" },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    images: [{ type: String }],
    inStock: { type: Boolean, default: true }
  },
  { timestamps: { createdAt: "createdAt", updatedAt: false } }
);

const Product = mongoose.model("Product", productSchema);
export default Product;
