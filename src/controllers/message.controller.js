import Message from "../models/message.model.js";
import Chat from "../models/chat.model.js";

export const sendMessage = async (req, res) => {
  const {
    chatId,
    senderId,
    receiverId,
    content,
    messageType = "text",
  } = req.body;

  if (!senderId || !receiverId || !chatId || !content) {
    return res.status(400).json({
      message: "Sender ID, receiver ID, chat ID, and content are required",
    });
  }

  try {
    const newMessage = await Message.create({
      chat: chatId,
      sender: senderId,
      receiver: receiverId,
      content,
      messageType,
    });

    // Populate the message with sender info
    const populatedMessage = await Message.findById(newMessage._id)
      .populate("sender", "fullName profilePicture")
      .populate("receiver", "fullName profilePicture");

    // Update the last message in the chat
    await Chat.findByIdAndUpdate(chatId, { lastMessage: newMessage._id });

    // If Socket.IO is available, emit the message to the receiver
    if (req.app.get("socketio")) {
      const io = req.app.get("socketio");
      const users = req.app.get("users");
      const receiverSocketId = users?.get(receiverId.toString());

      if (receiverSocketId) {
        io.to(receiverSocketId).emit("receive_message", populatedMessage);
      }
    }

    res.status(201).json(populatedMessage);
  } catch (error) {
    console.error("Error sending message:", error);
    res
      .status(500)
      .json({ message: "Failed to send message", error: error.message });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { chatId } = req.params;

    if (!chatId) {
      return res.status(400).json({ message: "Chat ID is required" });
    }

    const messages = await Message.find({ chat: chatId })
      .populate("sender", "fullName profilePicture")
      .populate("receiver", "fullName profilePicture")
      .sort({ createdAt: 1 });

    res.status(200).json(messages);
  } catch (error) {
    console.error("Error getting messages:", error);
    res
      .status(500)
      .json({ message: "Failed to get messages", error: error.message });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;

    if (!messageId) {
      return res.status(400).json({ message: "Message ID is required" });
    }

    await Message.findByIdAndUpdate(messageId, { read: true });
    res.sendStatus(204);
  } catch (error) {
    console.error("Error marking message as read:", error);
    res
      .status(500)
      .json({
        message: "Failed to mark message as read",
        error: error.message,
      });
  }
};

export const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;

    if (!messageId || !content) {
      return res
        .status(400)
        .json({ message: "Message ID and content are required" });
    }

    const message = await Message.findByIdAndUpdate(
      messageId,
      { content },
      { new: true }
    );

    if (!message) {
      return res.status(404).json({ message: "Message not found" });
    }

    res.json(message);
  } catch (error) {
    console.error("Error editing message:", error);
    res
      .status(500)
      .json({ message: "Failed to edit message", error: error.message });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;

    if (!messageId) {
      return res.status(400).json({ message: "Message ID is required" });
    }

    const deletedMessage = await Message.findByIdAndDelete(messageId);

    if (!deletedMessage) {
      return res.status(404).json({ message: "Message not found" });
    }

    res.status(200).json({ message: "Message deleted successfully" });
  } catch (error) {
    console.error("Error deleting message:", error);
    res
      .status(500)
      .json({ message: "Failed to delete message", error: error.message });
  }
};
