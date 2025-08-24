import Call from "../models/call.model.js";

export const initiateCall = async (req, res) => {
  const { chatId, receiverId, callType } = req.body;
  const callerId = req.user._id;

  const call = await Call.create({
    chat: chatId,
    caller: callerId,
    receiver: receiverId,
    callType,
  });

  res.status(201).json(call); // also emit via socket.io
};

export const answerCall = async (req, res) => {
  const { callId } = req.params;
  await Call.findByIdAndUpdate(callId, {
    answered: true,
    startedAt: new Date(),
  });
  res.sendStatus(204);
};

export const endCall = async (req, res) => {
  const { status, duration } = req.body;
  await Call.findByIdAndUpdate(req.params.id, {
    endedAt: new Date(),
    status,
    duration,
  });
  res.sendStatus(204);
};
