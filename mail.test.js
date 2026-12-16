const test = require("node:test");
const assert = require("node:assert/strict");
const { issue } = require("./controllers/verification");

test("Brevo accepts signup and reset mail before saving the challenge", async (t) => {
  process.env.BREVO_API_KEY = "mock";
  process.env.MAIL_FROM = "sender@example.org";
  const email = "student@example.org";
  const req = { app: { locals: {} }, session: {} };
  const api = t.mock.method(global, "fetch", async () => ({ ok: true }));
  for (const reset of [false, true]) {
    await issue(req, { email, reset });
    const [url, options] = api.mock.calls.at(-1).arguments;
    assert.equal(url, "https://api.brevo.com/v3/smtp/email");
    assert.equal(options.headers["api-key"], "mock");
    const body = JSON.parse(options.body);
    assert.equal(body.sender.email, process.env.MAIL_FROM);
    assert.deepEqual(body.to, [{ email }]);
    assert.match(body.textContent, /code is \d{6}\./);
    assert.equal(req.session.challenge.reset, reset);
  }
  req.session = {};
  api.mock.mockImplementation(async () => ({ ok: false, status: 401, json: async () => ({ message: "Key not found" }) }));
  await assert.rejects(issue(req, { email }), { statusCode: 503 });
  assert.equal(req.session.challenge, undefined);
});

test("An empty sender prevents OTP delivery and challenge creation", async (t) => {
  process.env.BREVO_API_KEY = "mock";
  process.env.MAIL_FROM = "";
  const req = { app: { locals: {} }, session: {} };
  const api = t.mock.method(global, "fetch", async () => ({ ok: true }));
  await assert.rejects(issue(req, { email: "student@example.org" }), {
    statusCode: 503,
    message: "Email delivery is not configured.",
  });
  assert.equal(api.mock.callCount(), 0);
  assert.equal(req.session.challenge, undefined);
});

test("Brevo access check only reads and logs a safe reason", async (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  const api = t.mock.method(global, "fetch", async () => ({
    ok: false, status: 401,
    json: async () => ({ message: "Unrecognised IP address 192.0.2.1" }),
  }));
  await require("./extrainfo/brevo").checkAccess();
  const [url, options] = api.mock.calls[0].arguments;
  assert.equal(options.method || "GET", "GET");
  assert.match(url, /smtp\/templates/);
  assert.deepEqual(warn.mock.calls[0].arguments, ["Brevo access", 401, "IP restricted"]);
});
