import BulkOrder from "../models/bulkorder.model.js";
import User from "../models/user.model.js";
import axios from "axios";

export const createBulkOrder = async (req, res) => {
  try {
    const {
      farmerId,
      product,
      targetLocation,
      price,
      targetQuantity,
      deliveryDate,
    } = req.body;

    const farmer = await User.findById(farmerId);

    if (!farmer.farmerInfoCompleted) {
      return res.status(401).json({ message: "No farmer role found for you" });
    }

    const farmName = farmer.farmerInfo.farmName;
    console.log();

    const newBulkOrder = new BulkOrder({
      farmer: farmerId,
      farmName,
      product,
      targetLocation,
      price,
      targetQuantity,
      deliveryDate,
    });

    await newBulkOrder.save();

    res.status(201).json({
      message: "Bulk order created successfully.",
      bulkOrder: newBulkOrder,
    });
  } catch (error) {
    console.error("Error creating bulk order:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getBulkOrders = async (req, res) => {
  try {
    const bulkOrders = await BulkOrder.find().populate(
      "farmer",
      "fullName email"
    );

    res.status(200).json(bulkOrders);
  } catch (error) {
    console.error("Error fetching bulk orders:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const joinBulkOrder = async (req, res) => {
  try {
    const { bulkOrderId, quantity, buyerId } = req.body;

    const bulkOrder = await BulkOrder.findById(bulkOrderId);
    if (!bulkOrder)
      return res.status(404).json({ message: "Bulk order not found" });

    if (bulkOrder.status !== "open") {
      return res.status(400).json({ message: "Bulk order is no longer open" });
    }

    const alreadyJoined = bulkOrder.participants.some(
      (participant) => participant.user.toString() === buyerId.toString()
    );

    if (alreadyJoined) {
      return res
        .status(400)
        .json({ message: "You have already joined this bulk order." });
    }

    const remainingQuantity =
      bulkOrder.targetQuantity - bulkOrder.joinedQuantity;
    if (quantity > remainingQuantity) {
      return res.status(400).json({
        message: `Only ${remainingQuantity} units are remaining. Reduce the quantity.`,
      });
    }

    const totalAmount = quantity * bulkOrder.price;

    // FIX: Fetch user email from DB using buyerId
    const user = await User.findById(buyerId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const email = user.email;

    const paystackResponse = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: email,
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

    bulkOrder.participants.push({
      user: buyerId,
      quantity,
      paid: false,
      transactionRef: paystackResponse.data.data.reference,
    });

    bulkOrder.joinedQuantity += quantity;
    await bulkOrder.save();

    res.status(201).json({
      message: "Joined bulk order. Proceed to payment.",
      bulkOrder,
      paystackUrl: paystackResponse.data.data.authorization_url,
    });
  } catch (error) {
    console.error("Error joining bulk order:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const bulkOrderWebhook = async (req, res) => {
  try {
    const event = req.body;

    if (event.event === "charge.success") {
      const transactionRef = event.data.reference;

      const bulkOrder = await BulkOrder.findOne({
        "participants.transactionRef": transactionRef,
      });

      if (bulkOrder) {
        const participant = bulkOrder.participants.find(
          (p) => p.transactionRef === transactionRef
        );
        if (participant) {
          participant.paid = true;
        }

        const paidParticipants = bulkOrder.participants.filter((p) => p.paid);
        const totalPaidQty = paidParticipants.reduce(
          (acc, p) => acc + p.quantity,
          0
        );

        if (totalPaidQty >= bulkOrder.targetQuantity) {
          bulkOrder.status = "fulfilled";
        }

        await bulkOrder.save();
      }
    }

    res.sendStatus(200);
  } catch (error) {
    console.error("Bulk Order Paystack Webhook Error:", error);
    res.sendStatus(500);
  }
};

export const getFarmerBulkOrders = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const bulkOrders = await BulkOrder.find({ farmer: farmerId }).populate(
      "participants.user",
      "fullName phoneNumber"
    );
    res.status(200).json(bulkOrders);
  } catch (error) {
    res.status(500).json({ message: "Error fetching farmer's bulk orders" });
  }
};

export const getUserJoinedBulkOrders = async (req, res) => {
  try {
    const { userId } = req.params;
    const joinedOrders = await BulkOrder.find({
      "participants.user": userId,
    }).populate("farmer", "fullName email");
    res.status(200).json(joinedOrders);
  } catch (error) {
    res.status(500).json({ message: "Error fetching joined bulk orders" });
  }
};
