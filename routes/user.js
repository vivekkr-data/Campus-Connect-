const express = require("express");
const router = express.Router();
const passport = require("passport");
const wrapAsync = require("../extrainfo/wrapAsync");
const {
  saveRedirectUrl,
  validateLogin,
  validateSignup,
} = require("../middleware");
const limit = require("express-rate-limit").rateLimit({
  windowMs: 600000,
  limit: 30,
});
router
  .route("/signup")
  .get((req, res) => res.render("user/signup"))
  .post(
    limit,
    validateSignup,
    saveRedirectUrl,
    wrapAsync(require("../controllers/signup")),
  );
router
  .route("/login")
  .get((req, res) => res.render("user/login"))
  .post(
    limit,
    validateLogin,
    saveRedirectUrl,
    passport.authenticate("local", {
      failureRedirect: "/login",
      failureFlash: "Incorrect email or password.",
    }),
    require("../controllers/login"),
  );
router.post("/logout", require("../controllers/logout"));
module.exports = router;
