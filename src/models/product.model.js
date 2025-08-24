import mongoose from "mongoose";
import User from "./user.model.js";

const ProductSchema = new mongoose.Schema({
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  unit: {
    type: String,
    required: true,
  },
  availableQuantity: {
    type: String,
    required: true,
  },
  image: {
    type: String,
    required: true,
  },
  location: {
    type: String,
    required: true,
  },

  isAvailable: {
    type: Boolean,
    default: true,
  },

  listingStatus: {
    type: String,
    enum: ["pending", "approved", "rejected"],
  },

  createdAt: { type: Date, default: Date.now },
});

const Product = new mongoose.model("Product", ProductSchema);

export default Product;
