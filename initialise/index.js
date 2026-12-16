const User = require("../models/user");
const Post = require("../models/post");
// Demo data sirf pehli baar local database me add hoga.
module.exports = async function seed() {
  if (await User.exists({})) return;
  const demoUser = await User.register(
    new User({
      name: "Ananya Roy",
      email: "demo@example.com",
      admin: true,
      verified: true,
    }),
    "campus123",
  );
  for (const [kind, title, tag, photo, price, details] of [
    [
      "Market",
      "Canon DSLR camera",
      "Guest House",
      "camera",
      15500,
      "Includes a kit lens and charger. Try it out before buying.",
    ],
    [
      "Lost",
      "Black backpack",
      "Library entrance",
      "bag",
      null,
      "Left near the steps after lunch. Please contact me if found.",
    ],
    [
      "Market",
      "Engineering textbook bundle",
      "Hostel 4",
      "books",
      650,
      "Five books for first-year students. A few pages have pencil notes.",
    ],
    [
      "Events",
      "Open mic night",
      "Student Activity Centre",
      "music",
      null,
      "Bring a poem or a song. Doors open at 6 pm.",
    ],
    [
      "Market",
      "Single-speed bicycle",
      "Hostel 2",
      "bike",
      3200,
      "Lightweight commuter cycle. Available for pickup this weekend.",
    ],
    [
      "Market",
      "Over-ear headphones",
      "Hostel 7",
      "headphones",
      1200,
      "Comfortable ear pads and clear sound. Includes carrying case.",
    ],
  ])
    await Post.create({
      product:
        kind === "Market"
          ? { books: "Books", bike: "Bicycles" }[photo] || "Electronics"
          : undefined,
      club: kind === "Events" ? "Music Club" : undefined,
      deadline:
        kind === "Events"
          ? new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)
          : undefined,
      kind,
      title,
      tag,
      photo: "/" + photo + ".jpg",
      price,
      details,
      owner: demoUser.id,
      author: demoUser.name,
      date: new Date(Date.now() + (kind === "Events" ? 7 : 0) * 86400000)
        .toISOString()
        .slice(0, 10),
    });
};
