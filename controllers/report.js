module.exports = async function report(req, res) {
  const { post, uid } = res.locals;
  if (post.reports.includes(uid)) post.reports.pull(uid);
  else post.reports.addToSet(uid);
  await post.save();
  res.redirect("/posts/" + post.id);
};
