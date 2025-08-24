import mongoose from "mongoose";
import User from "./user.model.js";
import Product from "./product.model.js";

const bulkOrderSchema = new mongoose.Schema(
  {
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    farmName: {
      type: String,
      required: true,
    },
    product: {
      type: String,
      ref: "Product",
      required: true,
    },
    targetLocation: String,
    price: Number,
    unit: String,
    targetQuantity: String,
    joinedQuantity: { type: Number, default: 0 },
    deliveryDate: Date,
    participants: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        quantity: Number,
        paid: { type: Boolean, default: false },
        transactionRef: String, // ✅ Added for payment tracking
      },
    ],
    status: {
      type: String,
      enum: ["open", "fulfilled", "cancelled"],
      default: "open",
    },
  },
  { timestamps: true }
);

const BulkOrder = mongoose.model("BulkOrder", bulkOrderSchema);
export default BulkOrder;
