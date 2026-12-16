const { check } = require("../extrainfo/validation");

module.exports = async function rateResource(req, res) {
  const { post, uid, isOwner } = res.locals;
  check(
    post.kind === "Resources" && !isOwner && /^[1-5]$/.test(req.body.score),
    "Invalid rating",
  );
  post.ratings = post.ratings.filter((r) => r.uid !== uid);
  post.ratings.push({ uid, score: req.body.score });
  await post.save();
  res.redirect("/posts/" + post.id);
};
