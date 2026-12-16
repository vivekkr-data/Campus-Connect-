const mongoose = require("mongoose");
const activity = new mongoose.Schema(
  {
    sender: String,
    recipient: { type: String, index: true },
    text: String,
    link: String,
    chat: { type: Boolean, default: false },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);
activity.index({ recipient: 1, createdAt: -1 });
module.exports = mongoose.model("Activity", activity);
