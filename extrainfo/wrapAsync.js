// Agar async controller me error aaye toh app.js ke error handler ko bhej do.
module.exports = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
