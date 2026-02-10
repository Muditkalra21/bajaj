import express from "express";
import dotenv from "dotenv";
import axios from "axios";
import rateLimit from "express-rate-limit";

dotenv.config();
const app = express();

app.use(express.json({ limit: "10kb" }));

/* Security: Rate limiting */
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 100
  })
);

const EMAIL = process.env.OFFICIAL_EMAIL;

/* Utility functions */
const isPrime = (n) => {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let i = 2; i * i <= n; i++) {
    if (n % i === 0) return false;
  }
  return true;
};

const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);

/* GET /health */
app.get("/health", (_, res) => {
  return res.status(200).json({
    is_success: true,
    official_email: EMAIL
  });
});

/* POST /bfhl */
app.post("/bfhl", async (req, res) => {
  try {
    if (!req.body || typeof req.body !== "object") {
      return res.status(400).json({
        is_success: false,
        error: "Invalid JSON body"
      });
    }

    const keys = Object.keys(req.body);

    if (keys.length !== 1) {
      return res.status(400).json({
        is_success: false,
        error: "Exactly one key is required"
      });
    }

    const key = keys[0];
    const value = req.body[key];
    let data;

    switch (key) {
      case "fibonacci":
        if (!Number.isInteger(value) || value < 0 || value > 50) {
          throw new Error("Invalid fibonacci input");
        }
        data = [];
        let a = 0, b = 1;
        for (let i = 0; i < value; i++) {
          data.push(a);
          [a, b] = [b, a + b];
        }
        break;

      case "prime":
        if (!Array.isArray(value) || value.length === 0) {
          throw new Error("Invalid prime input");
        }
        data = value.filter(isPrime);
        break;

      case "lcm":
        if (!Array.isArray(value) || value.length === 0) {
          throw new Error("Invalid lcm input");
        }
        data = value.reduce((a, b) => lcm(a, b));
        break;

      case "hcf":
        if (!Array.isArray(value) || value.length === 0) {
          throw new Error("Invalid hcf input");
        }
        data = value.reduce((a, b) => gcd(a, b));
        break;
      case "AI":
        if (typeof value !== "string" || value.trim() === "") {
          return res.status(400).json({
            is_success: false,
            error: "Invalid AI input"
          });
        }

        try {
          const response = await axios.post(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent",
            {
              contents: [
                {
                  role: "user",
                  parts: [{ text: `Answer in one word only: ${value}` }]
                }
              ]
            },
            {
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": process.env.GEMINI_API_KEY
              }
            }
          );

          const text =
            response.data?.candidates?.[0]?.content?.parts?.[0]?.text;

          return res.status(200).json({
            is_success: true,
            official_email: EMAIL,
            data: text.split(/\s+/)[0]
          });

        } catch (e) {
          console.error("AI ERROR:", e.response?.data || e.message);
          return res.status(502).json({
            is_success: false,
            error: "AI service unavailable"
          });
        }
      default:
      return res.status(400).json({
        is_success: false,
        error: "Invalid key"
      });
    }

    return res.status(200).json({
      is_success: true,
      official_email: EMAIL,
      data
    });

  } catch (err) {
    return res.status(400).json({
      is_success: false,
      error: err.message
    });
  }
});

/* Global error safety */
process.on("uncaughtException", () => {});
process.on("unhandledRejection", () => {});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
}); 