import mongoose from "mongoose";
import Product from "../models/product.model.js";
import User from "../models/user.model.js";
import cloudinary from "../lib/cloudinary.js";

export const listProduct = async (req, res) => {
  try {
    const {
      userId,
      name,
      category,
      description,
      price,
      unit,
      availableQuantity,
      image,
      location,
    } = req.body;

    const user = await User.findById(userId);

    if (!user || !user.role.includes("farmer")) {
      return res.status(403).json({
        error:
          "You are not authorized to list products. Complete your farmer status",
      });
    }

    const farmer = user._id;

    let imageUrl = image;
    // If image is not already a valid Cloudinary image URL, upload it
    const isCloudinaryUrl =
      typeof image === "string" &&
      image.startsWith("https://res.cloudinary.com/") &&
      image.match(/\/image\/upload\//);

    if (!isCloudinaryUrl) {
      try {
        const uploadImageResponse = await cloudinary.uploader.upload(image);
        imageUrl = uploadImageResponse.secure_url;
      } catch (err) {
        console.error("Cloudinary upload error:", err);
        return res.status(400).json({
          error:
            "Image upload failed. Please provide a valid image URL or file.",
        });
      }
    }

    const product = new Product({
      farmer,
      name,
      category,
      description,
      price,
      unit,
      availableQuantity,
      image: imageUrl,
      location,
      listingStatus: "pending",
    });

    const savedProduct = await product.save();

    res.status(201).json({
      message: "Your product listing request has been submitted for review.",
      savedProduct,
    });
  } catch (error) {
    console.error("Error listing product:", error);
    res.status(500).json({ error: "Internal server error." });
  }
};

export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: "Product not found." });
    }

    if (product.listingStatus !== "approved") {
      console.log(product.listingStatus);
      return res.status(403).json({ error: "Product is not approved yet." });
    }

    res.status(200).json(product);
  } catch (error) {
    console.error("Error fetching product:", error);
    res.status(500).json({ error: "Internal server error." });
  }
};

export const getApprovedProducts = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 12; // Default 10 products per page
    const page = parseInt(req.query.page) || 1;
    const skip = (page - 1) * limit;

    const products = await Product.find({ listingStatus: "approved" })
      .populate("farmer", "fullName phoneNumber")
      .skip(skip)
      .limit(limit);

    if (products.length === 0) {
      return res
        .status(200)
        .json({ message: "No more products.", products: [] });
    }
    res.status(200).json(products);
  } catch (error) {
    console.error("Error fetching approved products:", error);
    res.status(500).json({ error: "Internal server error." });
  }
};

export const filterProducts = async (req, res) => {
  try {
    const { category, minPrice, maxPrice, keyword } = req.query;

    let filters = { listingStatus: "approved" };

    if (category) {
      filters.category = { $regex: category, $options: "i" };
    }

    if (minPrice || maxPrice) {
      filters.price = {};
      if (minPrice) filters.price.$gte = parseFloat(minPrice); // Min price
      if (maxPrice) filters.price.$lte = parseFloat(maxPrice); // Max price
    }

    if (keyword) {
      filters.$or = [
        { name: { $regex: keyword, $options: "i" } },
        { description: { $regex: keyword, $options: "i" } },
      ];
    }

    const products = await Product.find(filters).populate(
      "farmer",
      "fullName phoneNumber"
    );

    if (products.length === 0) {
      return res.status(200).json({ products: [] });
    }

    res.status(200).json({ products });
  } catch (error) {
    console.error("Error filtering products:", error);
    res.status(500).json({ error: "Internal server error." });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { farmerId, productId } = req.body;

    if (!farmerId || !productId) {
      return res
        .status(400)
        .json({ message: "Farmer ID and Product ID are required" });
    }

    // Find and delete the product that belongs to this farmer
    const deletedProduct = await Product.findOneAndDelete({
      _id: productId,
      farmer: farmerId, // assuming your Product schema has a `farmer` field storing the farmer's ObjectId
    });

    if (!deletedProduct) {
      return res
        .status(404)
        .json({ message: "Product not found or you are not the owner" });
    }

    res.status(200).json({
      ok: true,
      message: "Product deleted successfully",
      deletedProduct,
    });
  } catch (error) {
    console.error("Error deleting product:", error);
    res.status(500).json({ message: "Server error" });
  }
};
