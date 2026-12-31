
import crypto from "node:crypto";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Verify the dashboard login session
  const dashboardPassword = process.env.DASHBOARD_PASSWORD;
  const cookies = req.headers.cookie || "";

  const sessionCookie = cookies
    .split(";")
    .map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith("dashboard_session="));

  if (!dashboardPassword || !sessionCookie) {
    return res.status(401).json({ error: "Please log in first." });
  }

  const sessionValue = sessionCookie.split("=")[1];
  const [token, suppliedSignature] = sessionValue.split(".");

  if (!token || !suppliedSignature) {
    return res.status(401).json({ error: "Invalid session." });
  }

  const expectedSignature = crypto
    .createHmac("sha256", dashboardPassword)
    .update(token)
    .digest("hex");

  const suppliedBuffer = Buffer.from(suppliedSignature, "hex");
  const expectedBuffer = Buffer.from(expectedSignature, "hex");

  if (
    suppliedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)
  ) {
    return res.status(401).json({ error: "Invalid session." });
  }

  // Check Garmin authentication
  const apiKey = process.env.GARMIN_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      connected: false,
      message: "Garmin API key is not configured."
    });
  }

  try {
    const response = await fetch(
      "https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token",
      {
        method: "POST",
        headers: {
          Authorization: `ApiKey ${apiKey}`
        }
      }
    );

    if (!response.ok) {
      return res.status(502).json({
        connected: false,
        message: "Garmin authentication was unsuccessful."
      });
    }

    return res.status(200).json({
      connected: true,
      message: "Garmin authentication succeeded."
    });
  } catch {
    return res.status(502).json({
      connected: false,
      message: "Unable to reach Garmin."
    });
  }
}
