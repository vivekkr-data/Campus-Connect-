// Passport pehle hi email aur password check kar chuka hai.
module.exports = (req, res) => {
  req.flash("success", "Welcome back!");
  res.redirect(res.locals.redirectUrl || "/posts");
};
