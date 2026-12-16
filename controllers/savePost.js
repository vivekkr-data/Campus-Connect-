const Post = require("../models/post");
const ExpressError = require("../extrainfo/ExpressError");
const cloudinary = require("../cloudinary");
module.exports = async (req, res) => {
  // Edit ke time loadPost se existing post milti hai.
  const post =
    res.locals.post || new Post({ owner: req.user.id, author: req.user.name });
  if (!post.isNew && post.kind !== req.body.kind)
    throw new ExpressError(400, "Cannot change category");
  const { title, kind, tag, details, price, date } = req.body;
  Object.assign(post, { title, kind, tag, details, price, date });
  if (
    date &&
    (!Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date)
  )
    throw new ExpressError(400, "Invalid date");
  const { product, material, branch, semester, club, deadline } = req.body;
  Object.assign(post, { product, material, branch, semester, club, deadline });
  if (
    kind === "Events" &&
    (!Number.isFinite(Date.parse(deadline)) ||
      new Date(deadline).toISOString().slice(0, 10) !== deadline ||
      deadline > date)
  )
    throw new ExpressError(
      400,
      "Pick a valid registration deadline on or before the event.",
    );
  if (req.file) {
    const data = req.file.buffer;
    const hex = data.toString("hex", 0, 8);
    let mime;
    if (hex.startsWith("ffd8ff")) mime = "image/jpeg";
    if (hex === "89504e470d0a1a0a") mime = "image/png";
    if (hex.startsWith("255044462d")) mime = "application/pdf";
    if (!mime || (kind === "Resources") !== (mime === "application/pdf"))
      throw new ExpressError(
        400,
        "Use PDF for resources and JPG or PNG for photos.",
      );
    if (cloudinary.enabled && kind !== "Resources") {
      post.photo = await cloudinary.uploadPhoto(data, mime);
      post.data = undefined;
      post.mime = undefined;
    } else {
      post.data = data;
      post.mime = mime;
      post.photo = undefined;
    }
  }
  if (kind === "Resources" && !post.data)
    throw new ExpressError(400, "Attach a PDF");
  await post.save();
  req.flash("success", "Post saved!");
  res.redirect("/posts/" + post.id);
};
