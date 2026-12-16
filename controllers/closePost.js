const { check } = require("../extrainfo/validation");

module.exports = async function closePost(req, res) {
  const { post, isOwner } = res.locals;
  check(isOwner, "Owner only", 403);
  post.closed = !post.closed;
  await post.save();
  const recipients = new Set([...post.members, ...post.saved]);
  await Promise.all(
    [...recipients].map((id) =>
      require("../extrainfo/live").notify(
        req,
        id,
        post.title + (post.closed ? " closed" : " reopened"),
        "/posts/" + post.id,
      ),
    ),
  );
  res.redirect("/posts/" + post.id);
};
