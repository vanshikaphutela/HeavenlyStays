const nodemailer = require("nodemailer");

let transport;
function getTransport() {
    if (transport) return transport;
    const gmailUser = process.env.GMAIL_USER;
    const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
    if (!gmailUser || !appPassword) {
        if (process.env.NODE_ENV === "production") throw new Error("GMAIL_USER and GMAIL_APP_PASSWORD are required in production");
        console.warn("Email is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD to deliver authentication emails.");
        return null;
    }
    transport = nodemailer.createTransport({ service: "gmail", auth: { user: gmailUser, pass: appPassword } });
    return transport;
}

async function sendMail({ to, subject, text, html }) {
    const sender = process.env.GMAIL_USER || "no-reply@heavenlystays.local";
    const mailer = getTransport();
    if (!mailer) {
        if (text) console.info(`Development email to ${to}: ${text}`);
        return;
    }
    await mailer.sendMail({ from: sender, to, subject, text, html });
}

module.exports = { sendMail };
