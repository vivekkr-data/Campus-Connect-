const Post = require("../models/post");
const kinds = require("../extrainfo/categories");
const { field, check } = require("../extrainfo/validation");

module.exports = async function feed(req, res) {
  const { uid, curruser } = res.locals;
  const { tab = "All", q = "", sort = "Newest" } = req.query;
  const page = Number(req.query.page || 1);
  const pageSize = 12;
  check(Number.isInteger(page) && page > 0 && page <= 100000, "Invalid page");
  check(typeof q === "string" && typeof tab === "string", "Invalid search");
  check(["Newest", "Price"].includes(sort), "Unknown sort order");

  const filter = {};
  const personalTabs = ["Saved", "Mine", "Reports", "Joined"];
  if (personalTabs.includes(tab) && !curruser) return res.redirect("/login");

  if (kinds.includes(tab)) filter.kind = tab;
  if (tab === "Saved") filter.saved = uid;
  if (tab === "Mine") filter.owner = uid;
  if (tab === "Joined") filter.members = uid;
  if (tab === "Reports") {
    check(curruser.admin, "Admins only", 403);
    filter["reports.0"] = { $exists: true };
  }

  // Search input ko plain text ki tarah match karna hai.
  if (q) {
    const regex = new RegExp(
      field(q, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = ["title", "details", "tag"].map((k) => ({ [k]: regex }));
  }
  const order =
    sort === "Price" ? { price: 1, _id: 1 } : { createdAt: -1, _id: -1 };
  const total = await Post.countDocuments(filter);
  const pageCount = Math.ceil(total / pageSize);
  const posts = await Post.find(filter)
    .select("-data")
    .sort(order)
    .skip((page - 1) * pageSize)
    .limit(pageSize);
  if (req.path === "/api/posts")
    return res.json(
      posts.map(({ id, title, kind, tag, price, date, closed }) => ({
        id,
        title,
        kind,
        tag,
        price,
        date,
        closed,
      })),
    );
  const tabs = ["All", ...kinds];
  if (curruser) tabs.push("Saved", "Mine", "Joined");
  if (curruser?.admin) tabs.push("Reports");
  const pageUrl = "/posts?" + new URLSearchParams({ tab, q, sort }) + "&page=";
  res.render("post/index", {
    posts,
    q,
    tab,
    tabs,
    sort,
    total,
    page,
    pageCount,
    pageUrl,
  });
};
