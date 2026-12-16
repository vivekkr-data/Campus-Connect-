module.exports = (req, res, next) => {
  req.app.locals.io?.in("session:" + req.sessionID).disconnectSockets();
  req.logout((err) => {
    if (err) return next(err);
    req.flash("success", "You are logged out.");
    res.redirect("/posts");
  });
};
