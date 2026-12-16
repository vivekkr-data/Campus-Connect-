const mongoose = require("mongoose");
const categories = require("../extrainfo/categories");

const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    details: { type: String, required: true },
    kind: { type: String, enum: categories, required: true },
    tag: { type: String, required: true },
    product: String,
    material: String,
    branch: String,
    semester: String,
    club: String,
    deadline: String,
    price: { type: Number, min: 0 },
    date: String,
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    author: { type: String, required: true },
    closed: { type: Boolean, default: false },

    // Cloudinary par photo URL, local mode mein file ke bytes save hote hain.
    photo: String,
    data: Buffer,
    mime: String,

    saved: [String],
    reports: [String],
    members: [String],
    ratings: [{ uid: String, score: Number }],
  },
  { timestamps: true, optimisticConcurrency: true },
);

postSchema.index({ createdAt: -1 });
postSchema.index({ kind: 1, createdAt: -1 });
module.exports = mongoose.model("Post", postSchema);
