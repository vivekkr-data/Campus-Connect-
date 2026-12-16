const { check } = require("../extrainfo/validation");

module.exports = async function dismissReports(req, res) {
  const { post, curruser } = res.locals;
  check(curruser.admin, "Admins only", 403);
  post.reports = [];
  await post.save();
  res.redirect("/posts/" + post.id);
};
