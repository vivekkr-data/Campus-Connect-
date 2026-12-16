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
    console.warn("Brevo rejected email, HTTP status", response.status);
  } catch {
    console.warn("Could not reach Brevo");
  }
  throw new ExpressError(503, "Email delivery failed. Please try again later.");
};
