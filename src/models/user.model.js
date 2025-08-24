import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  phoneNumber: {
    type: String,
    required: true,
  },
  password: {
    type: String,
    required: true,
  },

  role: {
    type: [String],
    enum: ["buyer", "farmer", "admin"],
    default: "buyer",
  },

  profilePicture: {
    type: String,
  },

  buyerInfo: {
    region: String,
    district: String,
    businessType: {
      type: String,
    },
  },

  farmerInfo: {
    farmName: {
      type: String,
    },
    paymentDetails: {
      momoNumber: String,
      momoName: String,
    },
    farmRegion: String,
    farmDistrict: String,
    produceTypes: [String],
  },

  isVerified: {
    type: Boolean,
    default: false,
  },
  buyerInfoCompleted: {
    type: Boolean,
    default: false,
  },

  farmerInfoCompleted: {
    type: Boolean,
    default: false,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const User = new mongoose.model("User", userSchema);

export default User;
