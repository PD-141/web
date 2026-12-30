// Đếm số khách theo địa chỉ IP và theo thiết bị (Vercel Serverless Function), lưu trong Upstash Redis.
// Biến môi trường do Upstash tự thêm: KV_REST_API_URL + KV_REST_API_TOKEN
// (hoặc UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN). Chưa cài thì bộ đếm tự ẩn.
const crypto = require("crypto");

const PEOPLE = "pd:visitors";   // theo IP
const DEVICES = "pd:devices";   // theo mã riêng lưu trong trình duyệt

module.exports = async function handler(req, res) {
  const reply = (status, body) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(body));
  };

  if (req.method !== "POST") return reply(405, { error: "Chỉ nhận POST" });

  const env = process.env;
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return reply(200, { enabled: false });

  // Vercel tự ghi IP thật vào các đầu mục này
  const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const bot = /bot|crawl|spider|preview|monitor|headless/i.test(String(req.headers["user-agent"] || ""));
  // Chỉ lưu mã băm, không lưu IP gốc
  const hash = (text) => crypto.createHmac("sha256", env.SESSION_SECRET || token).update(text).digest("base64url").slice(0, 22);

  try {
    let body = req.body;
    if (typeof body === "string") body = JSON.parse(body || "{}");
    const device = /^[\w-]{8,64}$/.test(body?.device) ? body.device : "";

    const commands = [];
    if (ip && !bot) commands.push(["SADD", PEOPLE, hash(ip)]);
    if (device && !bot) commands.push(["SADD", DEVICES, hash(device)]);
    commands.push(["SCARD", PEOPLE], ["SCARD", DEVICES]);
    const response = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands)
    });
    const results = await response.json();
    const [count, devices] = results.slice(-2).map((item) => item.result);
    if (!response.ok || !Number.isInteger(count) || !Number.isInteger(devices)) throw new Error("Upstash trả lời sai");
    reply(200, { enabled: true, count, devices });
  } catch (error) {
    console.error(error);
    reply(502, { enabled: false });
  }
};
