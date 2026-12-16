const User = require("../models/user");
const { check } = require("../extrainfo/validation");
const { issue, allowed } = require("./verification");
module.exports = async (req, res) => {
  const { name, email, password } = req.body;
  check(allowed(email), "Use your institute email address.");
  check(!(await User.exists({ email })), "Email already registered");
  // OTP verify hone tak password ka sirf hash aur salt encrypted session mein rakhenge.
  const pending = new User({ email, name });
  await pending.setPassword(password);
  await issue(req, { email, name, hash: pending.hash, salt: pending.salt });
  res.redirect("/verify");
};
