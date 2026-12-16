module.exports = async function bookmark(req, res) {
  const { post, uid } = res.locals;
  if (post.saved.includes(uid)) post.saved.pull(uid);
  else post.saved.addToSet(uid);
  await post.save();
  res.redirect("/posts/" + post.id);
};
