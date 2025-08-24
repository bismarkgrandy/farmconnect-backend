import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import Otp from "../models/otp.model.js";
import {
  generateOtpAndSendEmail,
  verifyAndDeleteOtp,
} from "../lib/otpService/generateOtpAndSendEmail.js";
import generateToken from "../lib/jwt.js";

export const signup = async (req, res) => {
  try {
    const {
      fullName,
      email,
      phoneNumber,
      password,
      confirmPassword,
      role,
      profilePicture,
      buyerInfo,
      farmerInfo,
    } = req.body;

    if (!fullName || !email || !phoneNumber || !password || !role) {
      return res.status(400).json({ message: "All basic fields are required" });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords must be the same " });
    }

    if (role === "buyer") {
      if (
        !buyerInfo ||
        !buyerInfo.region ||
        !buyerInfo.district ||
        !buyerInfo.businessType
      ) {
        return res.status(400).json({
          message:
            "All buyer info fields (region, district, businessType) are required",
        });
      }
    }

    if (role === "farmer") {
      if (
        !farmerInfo ||
        !farmerInfo.farmName ||
        !farmerInfo.paymentDetails ||
        !farmerInfo.paymentDetails.momoNumber ||
        !farmerInfo.paymentDetails.momoName ||
        !farmerInfo.farmRegion ||
        !farmerInfo.farmDistrict ||
        !farmerInfo.produceTypes ||
        !Array.isArray(farmerInfo.produceTypes) ||
        farmerInfo.produceTypes.length === 0
      ) {
        return res.status(400).json({
          message:
            "All farmer info fields (farmName, paymentDetails with momoNumber and momoName, farmRegion, farmDistrict, produceTypes) are required",
        });
      }
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const otpResponse = await generateOtpAndSendEmail(email);
    if (!otpResponse.success) {
      return res.status(500).json({ message: "Failed to send OTP" });
    }

    return res.status(200).json({
      success: true,
      message: "OTP sent to email. Please verify to complete registration.",
      otpSent: true,
    });
  } catch (error) {
    console.error("Error in signup controller:", error.message);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const verifyOtpAndRegister = async (req, res) => {
  try {
    const {
      fullName,
      email,
      phoneNumber,
      password,
      role,
      profilePicture,
      buyerInfo,
      farmerInfo,
      enteredOtp,
    } = req.body;

    const otpResponse = await verifyAndDeleteOtp(email, enteredOtp);
    if (!otpResponse.success) {
      return res.status(400).json({ message: otpResponse.message });
    }

    const buyerInfoCompleted =
      role === "buyer" &&
      buyerInfo &&
      Object.values(buyerInfo).every((val) => val);
    const farmerInfoCompleted =
      role === "farmer" &&
      farmerInfo &&
      Object.values(farmerInfo).every((val) => val);

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      fullName,
      email,
      phoneNumber,
      password: hashedPassword,
      role,
      profilePicture: profilePicture || "",
      buyerInfo: role === "buyer" ? buyerInfo : {},
      farmerInfo: role === "farmer" ? farmerInfo : {},
      isVerified: true,
      buyerInfoCompleted,
      farmerInfoCompleted,
    });

    const savedUser = await newUser.save();

    const userToReturn = await User.findById(savedUser._id).select("-password");
    try {
      const token = generateToken(userToReturn._id, res);
    } catch (error) {
      console.error(
        "error in generating token in verify otp controller :",
        error.message
      );
    }

    res.status(201).json({
      ok: true,
      message: "user registered successfully ",
      userToReturn,
    });
  } catch (error) {
    console.error("Error in verifyOtpAndRegister:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    const otpRecord = await Otp.findOne({ email });

    if (!otpRecord) {
      return res.status(400).json({
        message: "No previous OTP request found. Please sign up first.",
      });
    }

    const timeSinceLastOtp = Date.now() - otpRecord.createdAt;
    if (timeSinceLastOtp < 60 * 1000) {
      return res.status(429).json({
        message: "Please wait a minute before requesting another OTP.",
      });
    }

    await generateOtpAndSendEmail(email);

    return res.status(200).json({ message: "New OTP sent successfully." });
  } catch (error) {
    console.error("Error in resending OTP:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    const isPassword = await bcrypt.compare(password, user.password);

    if (!isPassword) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    generateToken(user._id, res);

    res.status(200).json({
      // _id: user._id,
      // username: user.username,
      // email: user.email,
      // role: user.role,
      user,
      message: "User logged in successfully",
    });
  } catch (error) {
    console.error("Error in login route:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getUserInfo = async (req, res) => {
  try {
    res.status(200).json({ user: req.user });
  } catch (error) {
    console.error("Error in get user info controller: ", error.message);
    res.status(500).json({ message: "internal server error" });
  }
};

export const logout = async (req, res) => {
  try {
    res.cookie("jwt", "", { maxAge: 0 });
    res.status(200).json({ message: "Logged out succesfully" });
  } catch (error) {
    console.error("Error in logout controller: ", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length < 2) {
      return res
        .status(400)
        .json({ message: "Search query must be at least 2 characters" });
    }

    // Search users by name or email (case-insensitive)
    const users = await User.find({
      $or: [
        { fullName: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
      ],
      isVerified: true,
    })
      .select("fullName email role profilePicture")
      .limit(20);

    res.status(200).json(users);
  } catch (error) {
    console.error("Error in searchUsers controller:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};
