const router = require("express").Router();
const { isLoggedIn } = require("../middleware");
const controller = require("../controllers/community");
const Activity = require("../models/activity");
const limit = require("express-rate-limit").rateLimit({
  windowMs: 60000,
  limit: 60,
});
router.use(["/profile", "/messages", "/alerts", "/admin"], isLoggedIn);
router.get(["/profile", "/profile/:id"], controller.profile);
router.post("/profile", controller.edit);
router.get(["/messages", "/messages/:id"], controller.inbox);
router.get("/messages/:id/history", controller.history);
router.post("/messages/:id", limit, controller.send);
router.get("/alerts", controller.alerts);
router.get("/alerts/count", async (req, res) =>
  res.json(
    await Activity.countDocuments({ recipient: req.user.id, read: false }),
  ),
);
router.post("/alerts/read", async (req, res) => {
  await Activity.updateMany(
    { recipient: req.user.id, read: false },
    { read: true },
  );
  res.redirect("/alerts");
});
router.get("/admin", controller.admin);
module.exports = router;
