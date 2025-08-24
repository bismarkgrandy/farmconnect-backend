import Product from "../models/product.model.js";
import User from "../models/user.model.js";
import Order from "../models/order.model.js";
import BulkOrder from "../models/bulkorder.model.js";

export const getPendingProducts = async (req, res) => {
  try {
    const pendingProducts = await Product.find({
      listingStatus: "pending",
    }).populate("farmer", "fullName");
    res.status(200).json({ products: pendingProducts });
  } catch (error) {
    console.error("Error fetching pending products:", error);
    res.status(500).json({ error: "Internal server error." });
  }
};

export const approveProduct = async (req, res) => {
  try {
    const productId = req.params.id;
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res
        .status(400)
        .json({ error: "Invalid status. Choose 'approved' or 'rejected'." });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: "Product not found." });
    }

    product.listingStatus = status;
    await product.save();

    res.status(200).json({ message: `Product ${status} .` });
  } catch (error) {
    console.error("Error approving product:", error);
    res.status(500).json({ error: "Internal server error." });
  }
};

export const getFarmerStats = async (req, res) => {
  try {
    // Get all farmers
    const farmers = await User.find({ role: { $in: ["farmer"] } });

    // For each farmer, calculate earnings
    const stats = await Promise.all(
      farmers.map(async (farmer) => {
        // Product earnings: sum of all approved products * price * soldQuantity
        const products = await Product.find({
          farmer: farmer._id,
          status: "approved",
        });
        let productEarnings = 0;
        products.forEach((p) => {
          // If you track soldQuantity, use it; else, use availableQuantity as a placeholder
          productEarnings += (p.soldQuantity || 0) * p.price;
        });

        // Bulk order earnings: sum of all fulfilled bulk orders for this farmer
        const bulkOrders = await BulkOrder.find({ farmer: farmer._id });
        let bulkOrderEarnings = 0;
        bulkOrders.forEach((bo) => {
          // Sum up paid participants' quantity * price
          bo.participants.forEach((part) => {
            if (part.paid) {
              bulkOrderEarnings += part.quantity * bo.price;
            }
          });
        });

        return {
          _id: farmer._id,
          fullName: farmer.fullName,
          productEarnings,
          bulkOrderEarnings,
        };
      })
    );

    res.json(stats);
  } catch (error) {
    console.error("Error fetching farmer stats:", error);
    res.status(500).json({ message: "Server error" });
  }
};
