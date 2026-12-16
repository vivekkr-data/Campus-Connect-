const ExpressError = require("./ExpressError");

// Render free services can send mail through the HTTPS API.
module.exports = async function sendCode(mail) {
  const message = {
    sender: { name: "CampusConnect", email: process.env.MAIL_FROM },
    to: [{ email: mail.to }],
    subject: mail.subject,
    textContent: mail.text,
  };

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": process.env.BREVO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(10000),
    });
    if (response.ok) return;
    console.warn("Brevo rejected email, HTTP status", response.status, await rejectionReason(response));
  } catch {
    console.warn("Could not reach Brevo");
  }
  throw new ExpressError(503, "Email delivery failed. Please try again later.");
};

// Never log the raw response. It can contain addresses and account details.
async function rejectionReason(response) {
  const body = await response.json().catch(() => ({}));
  const message = String(body?.message || "");
  if (/unauthori[sz]ed ip|ip address|ip range/i.test(message)) return "IP restricted";
  if (/key not found|invalid api[ -]?key|api[ -]?key.*(invalid|expired|missing|not found)/i.test(message))
    return "key rejected";
  if (/permission|scope/i.test(message)) return "permission denied";
  return "check provider settings";
}

// A read-only authentication check. Discard the success body without reading templates.
module.exports.checkAccess = async function checkAccess() {
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/templates?limit=1", {
      headers: { "api-key": process.env.BREVO_API_KEY },
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) {
      await response.body?.cancel();
      console.log("Brevo access OK");
    } else {
      console.warn("Brevo access", response.status, await rejectionReason(response));
    }
  } catch {
    console.warn("Brevo access check unavailable");
  }
};
