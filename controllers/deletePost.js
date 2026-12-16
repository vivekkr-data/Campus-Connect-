const { check } = require("../extrainfo/validation");

module.exports = async function deletePost(req, res) {
  const { post, curruser, isOwner } = res.locals;
  check(isOwner || curruser.admin, "Forbidden", 403);
  await post.deleteOne();
  return res.redirect("/");
};
