const Activity = require("../models/activity");
const User = require("../models/user");
module.exports = function live(app, server) {
  const io = new (require("socket.io").Server)(server, {
    allowRequest: (req, done) => {
      try {
        done(null, new URL(req.headers.origin).host === req.headers.host);
      } catch {
        done(null, false);
      }
    },
  });
  app.locals.io = io;
  io.engine.use(app.locals.session);
  io.use(async (socket, next) => {
    try {
      const key = socket.request.session?.passport?.user;
      const user = key?.id && (await User.findById(key.id));
      if (!user?.verified || user.version !== key.version)
        return next(Error("Login required"));
      socket.userId = user.id;
      next();
    } catch (err) {
      next(err);
    }
  });
  io.on("connection", (socket) => {
    socket.join(socket.userId);
    socket.join("session:" + socket.request.sessionID);
  });
};
// Socket sirf update signal bhejta hai. Private text ke liye session check dobara hota hai.
module.exports.notify = async (req, to, text, link, chat = false) => {
  const recipient = String(to);
  if (recipient === req.user.id) return;
  await Activity.create({ sender: req.user.id, recipient, text, link, chat });
  req.app.locals.io?.to(recipient).emit("activity");
};
