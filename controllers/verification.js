const crypto = require("node:crypto");
const User = require("../models/user");
const { check, field } = require("../extrainfo/validation");
const domains = (process.env.COLLEGE_DOMAINS || "nits.ac.in")
  .toLowerCase()
  .split(",")
  .map((s) => s.trim());
function allowed(email) {
  return domains.includes(email.split("@").pop());
}
function digest(code) {
  return crypto.createHash("sha256").update(code).digest("hex");
}
async function issue(req, details) {
  const code = String(crypto.randomInt(100000, 1000000));
  const email = details.email;
  const mail = {
    to: email,
    subject: "CampusConnect verification",
    text: "Your CampusConnect code is " + code + ". It expires in 10 minutes.",
  };
  if (req.app.locals.testMail) req.app.locals.testMail(email, code);
  else if (process.env.BREVO_API_KEY && process.env.MAIL_FROM) {
    await require("../extrainfo/brevo")(mail);
  } else if (process.env.RESEND_API_KEY && process.env.MAIL_FROM) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.RESEND_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...mail, from: process.env.MAIL_FROM }),
      signal: AbortSignal.timeout(10000),
    });
    check(response.ok, "Email delivery failed. Please try again later.", 503);
  } else if (process.env.SMTP_URL && process.env.MAIL_FROM) {
    await require("nodemailer")
      .createTransport(process.env.SMTP_URL)
      .sendMail({ ...mail, from: process.env.MAIL_FROM });
  } else if (req.app.locals.localDemo)
    console.log("Local verification code for", email, code);
  else check(false, "Email delivery is not configured.", 503);
  req.session.challenge = {
    ...details,
    code: digest(code),
    expires: Date.now() + 600000,
    tries: 0,
  };
}
async function forgot(req, res) {
  const email = field(req.body.email, 160).toLowerCase();
  delete req.session.challenge;
  const user = allowed(email) ? await User.findOne({ email }) : null;
  if (user) await issue(req, { email, reset: true, version: user.version });
  res.redirect("/reset");
}
async function verify(req, res, next) {
  const data = req.session.challenge;
  const reset = req.path === "/reset";
  check(
    data &&
      !!data.reset === reset &&
      Date.now() < data.expires &&
      data.tries++ < 5 &&
      data.code === digest(field(req.body.code, 6, 6)),
    "Invalid or expired code. Request a new one if needed.",
  );
  if (reset) {
    const password = req.body.password;
    check(
      typeof password === "string" &&
        password.length >= 8 &&
        password.length <= 128,
      "Password must be 8–128 characters.",
    );
    const user = await User.findOne({ email: data.email });
    await user.setPassword(password);
    const updated = await User.updateOne(
      {
        _id: user.id,
        $expr: { $eq: [{ $ifNull: ["$version", 0] }, data.version] },
      },
      {
        $set: { hash: user.hash, salt: user.salt, verified: true },
        $inc: { version: 1 },
      },
    );
    check(updated.modifiedCount, "Request a fresh code.");
    delete req.session.challenge;
    req.app.locals.io?.in(user.id).disconnectSockets();
    req.flash("success", "Password updated. Log in again.");
    return res.redirect("/login");
  }
  const { email, name, hash, salt } = data;
  const user = await User.create({ email, name, hash, salt, verified: true });
  const destination = req.session.redirectUrl || "/posts";
  req.login(user, (err) => {
    if (err) return next(err);
    req.flash("success", "Email verified. Welcome to CampusConnect!");
    res.redirect(destination);
  });
}
module.exports = { issue, allowed, forgot, verify };
