module.exports = async function report(req, res) {
  const { post, uid } = res.locals;
  if (post.reports.includes(uid)) post.reports.pull(uid);
  else post.reports.addToSet(uid);
  await post.save();
  if (post.reports.includes(uid)) {
    const admins = await require("../models/user")
      .find({ admin: true })
      .select("_id");
    for (const admin of admins)
      await require("../extrainfo/live").notify(
        req,
        admin.id,
        "Reported: " + post.title,
        "/admin",
      );
  }
  res.redirect("/posts/" + post.id);
};
