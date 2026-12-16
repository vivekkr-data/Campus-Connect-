const User = require("../models/user");

module.exports = async function details(req, res) {
  const { post, curruser, isOwner } = res.locals;
  const contact = (await User.findById(post.owner).select("email"))?.email;
  const members =
    isOwner || curruser.admin
      ? await User.find({ _id: { $in: post.members } }).select("name email")
      : [];
  let rating = "No ratings yet";
  if (post.ratings.length) {
    const sum = post.ratings.reduce((total, entry) => total + entry.score, 0);
    rating = (sum / post.ratings.length).toFixed(1) + " / 5";
  }
  res.render("post/show", {
    contact,
    members,
    rating,
    expired:
      post.kind === "Events" &&
      (post.deadline || post.date) < require("../extrainfo/today")(),
  });
};
