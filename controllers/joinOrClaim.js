const { check } = require("../extrainfo/validation");

module.exports = async function joinOrClaim(req, res) {
  const { post, uid, isOwner } = res.locals;
  check(
    !isOwner && !post.closed && ["Lost", "Found", "Events"].includes(post.kind),
    "Registration unavailable",
  );
  const joining = !post.members.includes(uid);
  if (joining && post.kind === "Events")
    check(
      (post.deadline || post.date) >= require("../extrainfo/today")(),
      "Registration has ended",
    );
  if (post.members.includes(uid)) post.members.pull(uid);
  else post.members.addToSet(uid);
  await post.save();
  const action = joining
    ? post.kind === "Events"
      ? "registered for"
      : "submitted a claim for"
    : "withdrew from";
  await require("../extrainfo/live").notify(
    req,
    post.owner,
    req.user.name + " " + action + " " + post.title,
    "/posts/" + post.id,
  );
  res.redirect("/posts/" + post.id);
};
