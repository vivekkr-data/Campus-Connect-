const User = require("../models/user");
const ExpressError = require("../extrainfo/ExpressError");
module.exports = async (req, res, next) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email }))
    throw new ExpressError(400, "Email already registered");
  const newUser = new User({ name, email });
  const registeredUser = await User.register(newUser, password);
  // Signup ke baad dobara login karne ki zarurat nahi hai.
  req.login(registeredUser, (err) => {
    if (err) return next(err);
    req.flash("success", "Welcome to CampusConnect!");
    res.redirect(res.locals.redirectUrl || "/posts");
  });
};
