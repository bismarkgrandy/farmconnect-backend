import Chat from "../models/chat.model.js";

export const getUserChats = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const chats = await Chat.find({ participants: userId })
      .populate("participants", "fullName profilePicture")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "fullName" },
      })
      .sort({ updatedAt: -1 });

    res.json(chats);
  } catch (error) {
    console.error("Error in getUserChats:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const findOrCreateChat = async (req, res) => {
  try {
    const { user1, user2 } = req.body;

    if (!user1 || !user2) {
      return res
        .status(400)
        .json({ message: "Both user IDs (user1 and user2) are required" });
    }

    let chat = await Chat.findOne({
      participants: { $all: [user1, user2], $size: 2 },
    }).populate("participants", "fullName profilePicture");

    if (!chat) {
      chat = await Chat.create({ participants: [user1, user2] });
      chat = await Chat.findById(chat._id).populate(
        "participants",
        "fullName profilePicture"
      );
    }

    res.status(200).json(chat);
  } catch (err) {
    console.error("Error in findOrCreateChat:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
