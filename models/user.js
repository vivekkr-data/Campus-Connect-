const mongoose = require("mongoose");
const passportLocalMongoose = require("passport-local-mongoose").default;
const userSchema = new mongoose.Schema({
  branch: String,
  bio: String,
  year: String,
  verified: Boolean,
  version: { type: Number, default: 0 },
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true, unique: true },
  admin: { type: Boolean, default: false },
});
// Plugin khud salt aur hash banata hai. Password ko directly store nahi karte.
userSchema.plugin(passportLocalMongoose, { usernameField: "email" });
module.exports = mongoose.model("User", userSchema);
