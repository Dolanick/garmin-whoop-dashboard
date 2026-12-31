import crypto from "node:crypto";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const password = req.body?.password;
  const dashboardPassword = process.env.DASHBOARD_PASSWORD;

  if (!dashboardPassword) {
    return res.status(500).json({ error: "Password is not configured." });
  }

  if (
    typeof password !== "string" ||
    password.length !== dashboardPassword.length ||
    !crypto.timingSafeEqual(
      Buffer.from(password),
      Buffer.from(dashboardPassword)
    )
  ) {
    return res.status(401).json({ error: "Incorrect password." });
  }

  const token = crypto.randomBytes(32).toString("hex");
  const signature = crypto
    .createHmac("sha256", dashboardPassword)
    .update(token)
    .digest("hex");

  res.setHeader(
    "Set-Cookie",
    `dashboard_session=${token}.${signature}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=86400`
  );

  return res.status(200).json({ success: true });
}
