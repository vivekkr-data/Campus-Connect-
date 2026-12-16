const { check } = require("../extrainfo/validation");

module.exports = async function joinOrClaim(req, res) {
  const { post, uid, isOwner } = res.locals;
  check(
    !isOwner && !post.closed && ["Lost", "Found", "Events"].includes(post.kind),
    "Registration unavailable",
  );
  if (post.members.includes(uid)) post.members.pull(uid);
  else post.members.addToSet(uid);
  await post.save();
  res.redirect("/posts/" + post.id);
};
