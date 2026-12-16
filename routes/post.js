const express = require("express");
const router = express.Router();
const Post = require("../models/post");
const wrapAsync = require("../extrainfo/wrapAsync");
const {
  isLoggedIn,
  loadPost,
  checkOwner,
  validatePost,
} = require("../middleware");
const multer = require("multer");
const upload = multer({ limits: { files: 1, fileSize: 5000000, fields: 12 } });
const savePost = require("../controllers/savePost");
router
  .route("/")
  .get(wrapAsync(require("../controllers/feed")))
  .post(isLoggedIn, upload.single("file"), validatePost, wrapAsync(savePost));
// /new ko /:id se pehle likhna hai, warna Express "new" ko id maan lega.
router.get("/new", isLoggedIn, (req, res) =>
  res.render("post/form", { post: new Post() }),
);
router.use("/:id", isLoggedIn, wrapAsync(loadPost));
router
  .route("/:id")
  .get(wrapAsync(require("../controllers/details")))
  .put(checkOwner, upload.single("file"), validatePost, wrapAsync(savePost))
  .delete(wrapAsync(require("../controllers/deletePost")));
router.get("/:id/edit", checkOwner, (req, res) => res.render("post/form"));
router.get("/:id/file", wrapAsync(require("../controllers/download")));
router.post(
  "/:id/close",
  checkOwner,
  wrapAsync(require("../controllers/closePost")),
);
router.post(
  "/:id/dismiss",
  wrapAsync(require("../controllers/dismissReports")),
);
router.post("/:id/members", wrapAsync(require("../controllers/joinOrClaim")));
router.post("/:id/saved", wrapAsync(require("../controllers/bookmark")));
router.post("/:id/reports", wrapAsync(require("../controllers/report")));
module.exports = router;
