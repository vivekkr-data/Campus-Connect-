const express = require("express");
// mergeParams se parent route ki post id yahan milti hai.
const router = express.Router({ mergeParams: true });
const { isLoggedIn, loadPost, validateRating } = require("../middleware");
const wrapAsync = require("../extrainfo/wrapAsync");
const rateResource = require("../controllers/rateResource");
router.post(
  "/",
  isLoggedIn,
  wrapAsync(loadPost),
  validateRating,
  wrapAsync(rateResource),
);
module.exports = router;
