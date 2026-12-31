
export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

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
