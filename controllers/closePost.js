const { check } = require("../extrainfo/validation");

module.exports = async function closePost(req, res) {
  const { post, isOwner } = res.locals;
  check(isOwner, "Owner only", 403);
  post.closed = !post.closed;
  await post.save();
  res.redirect("/posts/" + post.id);
};
