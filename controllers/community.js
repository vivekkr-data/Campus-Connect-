const User = require("../models/user");
const Post = require("../models/post");
const Activity = require("../models/activity");
const { check, field } = require("../extrainfo/validation");
const { notify } = require("../extrainfo/live");
async function person(id) {
  check(/^[a-f0-9]{24}$/.test(id), "Invalid profile");
  const user = await User.findById(id);
  check(user, "Student not found", 404);
  return user;
}
exports.profile = async (req, res) => {
  const student = req.params.id ? await person(req.params.id) : req.user;
  const posts = await Post.find({ owner: student.id })
    .select("title kind")
    .sort("-createdAt");
  res.render("community/profile", { student, posts });
};
exports.edit = async (req, res) => {
  const user = req.user;
  user.name = field(req.body.name, 40);
  user.branch = field(req.body.branch, 60, 0);
  user.year = field(req.body.year, 25, 0);
  user.bio = field(req.body.bio, 300, 0);
  await user.save();
  await Post.updateMany({ owner: user.id }, { author: user.name });
  res.redirect("/profile");
};
exports.inbox = async (req, res) => {
  const uid = req.user.id;
  const threads = await Activity.aggregate([
    { $match: { chat: true, $or: [{ sender: uid }, { recipient: uid }] } },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: { $cond: [{ $eq: ["$sender", uid] }, "$recipient", "$sender"] },
        last: { $first: "$createdAt" },
      },
    },
    { $sort: { last: -1 } },
  ]);
  const users = await User.find({
    _id: { $in: threads.map((t) => t._id) },
  }).select("name");
  const contacts = threads
    .map((t) => users.find((u) => u.id === t._id))
    .filter(Boolean);
  const peer = req.params.id ? await person(req.params.id) : null;
  res.render("community/messages", { contacts, peer });
};
exports.history = async (req, res) => {
  const uid = req.user.id,
    other = (await person(req.params.id)).id;
  const messages = await Activity.find({
    chat: true,
    $or: [
      { sender: uid, recipient: other },
      { recipient: uid, sender: other },
    ],
  })
    .sort("-_id")
    .limit(100);
  res.json(
    messages.reverse().map((m) => ({ mine: m.sender === uid, text: m.text })),
  );
};
exports.send = async (req, res) => {
  const peer = await person(req.params.id);
  check(peer.id !== req.user.id, "Choose another student");
  await notify(
    req,
    peer.id,
    field(req.body.text, 1000),
    "/messages/" + req.user.id,
    true,
  );
  res.sendStatus(201);
};
exports.alerts = async (req, res) => {
  const alerts = await Activity.find({ recipient: req.user.id })
    .sort("-_id")
    .limit(100);
  res.render("community/alerts", { alerts });
};
exports.admin = async (req, res) => {
  check(req.user.admin, "Admin only", 403);
  const students = await User.countDocuments();
  const total = await Post.countDocuments();
  const reports = await Post.find({ "reports.0": { $exists: true } }).select(
    "title reports author",
  );
  res.render("community/admin", { students, total, reports });
};
