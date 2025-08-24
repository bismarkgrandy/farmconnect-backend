import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        farmer: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        }, // Track seller
        quantity: { type: Number, required: true },
        price: { type: Number, required: true },
      },
    ],
    totalAmount: { type: Number, required: true }, // Includes delivery fee
    status: {
      type: String,
      enum: ["pending", "processing", "delivered"],
      default: "pending",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending",
    },
    deliveryInfo: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      address: { type: String, required: true },
      location: { type: String, required: true }, // e.g. city/town/village
      // You can add more fields as needed
    },
    transactionRef: { type: String, default: null }, // Paystack transaction reference
  },
  { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
