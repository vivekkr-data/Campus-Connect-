const ExpressError = require("./ExpressError");
function check(ok, msg, status = 400) {
  if (!ok) throw new ExpressError(status, msg);
}
function field(v, max = 100, min = 1) {
  check(
    typeof v === "string" && v.trim().length >= min && v.trim().length <= max,
    "Check the length of your fields.",
  );
  return v.trim();
}
module.exports = { check, field };
