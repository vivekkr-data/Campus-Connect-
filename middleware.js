const Post = require("./models/post");
const ExpressError = require("./extrainfo/ExpressError");
const {
  postSchema,
  loginSchema,
  signupSchema,
  ratingSchema,
} = require("./schema");
module.exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    // Login ke baad user ko usi page par vapas bhejna hai.
    if (req.method === "GET" && req.originalUrl.startsWith("/posts"))
      req.session.redirectUrl = req.originalUrl;
    req.flash("error", "Please log in to continue.");
    return res.redirect("/login");
  }
  next();
};
module.exports.saveRedirectUrl = (req, res, next) => {
  res.locals.redirectUrl = req.session.redirectUrl;
  next();
};
module.exports.loadPost = async (req, res, next) => {
  const { id } = req.params;
  if (!/^[a-f0-9]{24}$/.test(id)) throw new ExpressError(400, "Invalid ID");
  const post = await Post.findById(id);
  if (!post) throw new ExpressError(404, "Post not found");
  res.locals.post = post;
  res.locals.isOwner = post.owner.equals(req.user._id);
  next();
};
module.exports.checkOwner = (req, res, next) => {
  if (!res.locals.isOwner)
    throw new ExpressError(403, "Only the owner can edit this post.");
  next();
};
// Joi ki validated values hi controller ko pass karte hain.
function validate(schema, req, next) {
  const { error, value } = schema.validate(req.body);
  if (error) throw new ExpressError(400, error.details[0].message);
  req.body = value;
  next();
}
module.exports.validatePost = (req, res, next) =>
  validate(postSchema, req, next);
module.exports.validateLogin = (req, res, next) =>
  validate(loginSchema, req, next);
module.exports.validateSignup = (req, res, next) =>
  validate(signupSchema, req, next);
module.exports.validateRating = (req, res, next) =>
  validate(ratingSchema, req, next);
