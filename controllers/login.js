// Passport pehle hi email aur password check kar chuka hai.
module.exports = (req, res) => {
  if (!req.user.verified) {
    return req.logout(() => {
      req.flash("error", "Use Forgot password to verify your college email.");
      res.redirect("/login");
    });
  }
  req.flash("success", "Welcome back!");
  res.redirect(res.locals.redirectUrl || "/posts");
};
