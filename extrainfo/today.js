module.exports = () =>
  new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
