const { check } = require("../extrainfo/validation");

module.exports = async function download(req, res) {
  const { post } = res.locals;
  check(post.data, "No attachment", 404);
  if (post.mime === "application/pdf") res.attachment("notes.pdf");
  res.type(post.mime).send(post.data);
};
