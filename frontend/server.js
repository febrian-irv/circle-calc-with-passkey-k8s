const express = require("express");
const path = require("path");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3001;
const BACKEND_URL = process.env.BACKEND_URL || "http://backend-service:8080";

app.use(cors());
app.use(express.json());

// Proxy API requests to backend
app.use("/api", async (req, res) => {
  try {
    const fetch = (await import("node-fetch")).default;
    const url = `${BACKEND_URL}${req.originalUrl}`;

    // Forward cookies from client to backend
    const headers = {
      "Content-Type": "application/json",
      host: req.headers.host,
    };

    if (req.headers.cookie) {
      headers["cookie"] = req.headers.cookie;
    }

    const response = await fetch(url, {
      method: req.method,
      headers: headers,
      body:
        req.method !== "GET" && req.method !== "HEAD"
          ? JSON.stringify(req.body)
          : undefined,
    });

    // Forward Set-Cookie headers from backend to client
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) {
      res.setHeader("set-cookie", setCookie);
    }

    const data = await response.text();
    res.status(response.status).send(data);
  } catch (error) {
    console.error("Proxy error:", error);
    res.status(500).json({ error: "Backend service unavailable" });
  }
});

app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Frontend server running on port ${PORT}`);
  console.log(`Proxying API requests to ${BACKEND_URL}`);
});
