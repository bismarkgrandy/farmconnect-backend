import Order from "../models/order.model.js";
import CartItem from "../models/cart.model.js";
import Product from "../models/product.model.js";
import User from "../models/user.model.js";
import mongoose from "mongoose";

import axios from "axios";

export const placeOrder = async (req, res) => {
  try {
    // Get userId from route params
    const { userId } = req.params;
    // Get deliveryInfo from request body
    const { deliveryInfo } = req.body;

    if (!userId || !deliveryInfo) {
      return res
        .status(400)
        .json({ message: "User ID and delivery info are required." });
    }

    const cartItems = await CartItem.find({ user: userId }).populate("product");

    if (cartItems.length === 0) {
      return res.status(400).json({
        message: "Your cart is empty. Add items before placing an order.",
      });
    }

    // Fetch user to get email
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    let totalAmount = 0;
    const orderItems = cartItems.map((item) => {
      totalAmount += item.quantity * item.product.price;
      return {
        productId: item.product._id,
        farmer: item.product.farmer,
        quantity: item.quantity,
        price: item.product.price,
      };
    });

    const newOrder = new Order({
      buyer: userId,
      items: orderItems,
      totalAmount,
      deliveryInfo,
      status: "pending",
      paymentStatus: "pending",
    });

    await newOrder.save();

    await CartItem.deleteMany({ user: userId });

    const paystackResponse = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: user.email,
        amount: totalAmount * 100,
        currency: "GHS",
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    newOrder.transactionRef = paystackResponse.data.data.reference;
    const order = await newOrder.save();

    res.status(201).json({
      message: "Order placed. Proceed to payment.",
      order,
      paystackUrl: paystackResponse.data.data.authorization_url,
    });
  } catch (error) {
    console.error("Error placing order:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const paystackWebhook = async (req, res) => {
  try {
    const event = req.body;

    if (event.event === "charge.success") {
      const transactionRef = event.data.reference;
      const order = await Order.findOne({ transactionRef });

      if (order) {
        order.paymentStatus = "paid";
        order.status = "processing";
        await order.save();
      }
    }

    res.sendStatus(200);
  } catch (error) {
    console.error("Paystack Webhook Error:", error);
    res.sendStatus(500);
  }
};

export const markOrderAsDelivered = async (req, res) => {
  try {
    const { orderId } = req.body;
    const userId = req.user._id;

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.buyer.toString() !== userId.toString()) {
      return res
        .status(403)
        .json({ message: "Unauthorized: Only the buyer can confirm delivery" });
    }

    if (order.status === "delivered") {
      return res
        .status(400)
        .json({ message: "Order is already marked as delivered" });
    }

    if (order.paymentStatus !== "paid") {
      return res
        .status(400)
        .json({ message: "You have not paid for this order" });
    }

    order.status = "delivered";
    order.deliveredAt = new Date();
    await order.save();

    res.json({ message: "Order marked as delivered", order });
  } catch (error) {
    console.error("Error marking order as delivered:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getUserOrders = async (req, res) => {
  try {
    const farmerId = req.params.farmerId;
    console.log("Searching for orders for farmer:", farmerId);

    // Step 1: Find all products belonging to this farmer
    const products = await Product.find({ farmer: farmerId }).select("_id");
    const productIds = products.map((p) => p._id);

    console.log("Products owned by farmer:", productIds);

    // Step 2: Find all orders that contain any of these products
    const orders = await Order.find({
      "items.productId": { $in: productIds },
    })
      .populate({
        path: "items.productId",
        select: "name price farmer",
      })
      .populate({
        path: "buyer",
        select: "fullName phoneNumber email", // Include fullName and phoneNumber
      })
      .select("_id buyer items status paymentStatus totalAmount createdAt");

    console.log(`Found ${orders.length} orders for this farmer`);
    res.json({ orders });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Error fetching orders", error });
  }
};

// Get all orders for a specific buyer (user)
export const getBuyerOrders = async (req, res) => {
  try {
    const buyerId = req.params.buyerId;
    if (!buyerId) {
      return res.status(400).json({ message: "Buyer ID is required." });
    }

    const orders = await Order.find({ buyer: buyerId })
      .populate({
        path: "items.productId",
        select: "name price farmer",
        populate: { path: "farmer", select: "fullName" },
      })
      .select(
        "_id items status paymentStatus totalAmount deliveryInfo createdAt"
      );

    res.json({ orders });
  } catch (error) {
    console.error("Error fetching buyer orders:", error);
    res.status(500).json({ message: "Error fetching buyer orders", error });
  }
};
