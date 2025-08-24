import mongoose from "mongoose";

const callSchema = new mongoose.Schema(
  {
    chat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chat",
    },
    caller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    callType: {
      type: String,
      enum: ["voice", "video"],
      required: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    answered: {
      type: Boolean,
      default: false,
    },
    endedAt: {
      type: Date,
    },
    duration: {
      type: Number, // in seconds
    },
    status: {
      type: String,
      enum: ["missed", "rejected", "completed"],
      default: "missed",
    },
  },
  { timestamps: true }
);

const Call = new mongoose.model("Call", callSchema);

export default Call;
