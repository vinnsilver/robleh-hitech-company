"use strict";

const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const crypto = require("node:crypto");

const ROOT = __dirname;
const PAYMENT_TTL_MS = 30 * 60 * 1000;
const MAX_BODY_BYTES = 32 * 1024;
const payments = new Map();

loadDotEnv();

function loadDotEnv() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || Object.hasOwn(process.env, match[1])) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
}

function config() {
  const mode = process.env.MPESA_ENV || "sandbox";
  const names = ["MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET", "MPESA_PASSKEY", "MPESA_SHORTCODE", "MPESA_CALLBACK_URL", "MPESA_CALLBACK_TOKEN"];
  const missing = names.filter(name => !process.env[name]?.trim());
  if (missing.length) throw new Error(`Missing configuration: ${missing.join(", ")}`);
  if (!["sandbox", "production"].includes(mode)) throw new Error("MPESA_ENV must be sandbox or production");
  if (!/^\d{5,10}$/.test(process.env.MPESA_SHORTCODE)) throw new Error("MPESA_SHORTCODE must contain 5 to 10 digits");
  if (process.env.MPESA_CALLBACK_TOKEN.length < 32) throw new Error("MPESA_CALLBACK_TOKEN must be at least 32 characters");
  const callback = new URL(process.env.MPESA_CALLBACK_URL);
  if (callback.protocol !== "https:" || callback.search || callback.hash || !callback.pathname.endsWith("/api/payments/callback")) throw new Error("MPESA_CALLBACK_URL must be a public HTTPS /api/payments/callback URL without a query string");
  return {
    mode,
    baseUrl: mode === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke",
    consumerKey: process.env.MPESA_CONSUMER_KEY,
    consumerSecret: process.env.MPESA_CONSUMER_SECRET,
    passkey: process.env.MPESA_PASSKEY,
    shortcode: process.env.MPESA_SHORTCODE,
    callbackUrl: callback,
    callbackToken: process.env.MPESA_CALLBACK_TOKEN
  };
}

function json(response, statusCode, data) {
  response.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  response.end(JSON.stringify(data));
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error("Request body is too large"), { statusCode: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw Object.assign(new Error("Send a valid JSON request"), { statusCode: 400 }); }
}

function normalizePhone(value) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `254${digits.slice(1)}`;
  else if (digits.length === 9 && /^[17]/.test(digits)) digits = `254${digits}`;
  return /^254[17]\d{8}$/.test(digits) ? digits : "";
}

function loadCatalog() {
  const products = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "products.json"), "utf8"));
  return new Map(products.map(product => [Number(product.id), product]));
}

function priceOrder(items, area) {
  const rates = {
    pickup: { low: 0, medium: 0, high: 0 },
    nairobi: { low: 150, medium: 300, high: 450 },
    kenya: { low: 500, medium: 850, high: 1200 }
  };
  if (!Array.isArray(items) || !items.length || items.length > 30) throw Object.assign(new Error("Invalid order items"), { statusCode: 400 });
  if (!Object.hasOwn(rates, area)) throw Object.assign(new Error("M-PESA checkout is available for Kenyan delivery or shop pickup only"), { statusCode: 400 });
  const catalog = loadCatalog();
  let subtotal = 0, itemCount = 0, hasExpensiveItem = false;
  for (const item of items) {
    const id = Number(item?.id), quantity = Number(item?.quantity), product = catalog.get(id);
    if (!Number.isSafeInteger(id) || !product || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 20) {
      throw Object.assign(new Error("An item or quantity is invalid. Refresh the catalog and try again."), { statusCode: 400 });
    }
    if (!Number.isSafeInteger(product.price) || product.price <= 0) {
      throw Object.assign(new Error("One or more item prices need confirmation by the shop before payment."), { statusCode: 400 });
    }
    subtotal += product.price * quantity;
    itemCount += quantity;
    hasExpensiveItem ||= product.price >= 5000;
  }
  const tier = hasExpensiveItem || subtotal >= 3000 || itemCount >= 5 ? "high" : subtotal >= 1000 || itemCount >= 2 ? "medium" : "low";
  let fee = rates[area][tier];
  if (subtotal > 0) fee = Math.min(fee, Math.floor(subtotal * 0.30));
  const amount = subtotal + fee;
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 250000) throw Object.assign(new Error("Order total is outside the supported M-PESA amount range."), { statusCode: 400 });
  return { amount, subtotal, deliveryFee: fee };
}

async function mpesaRequest(configValue, endpoint, options = {}) {
  const response = await fetch(`${configValue.baseUrl}${endpoint}`, { ...options, signal: AbortSignal.timeout(20000) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = String(data.errorMessage || data.error_description || data.ResponseDescription || "Safaricom request failed").slice(0, 240);
    throw Object.assign(new Error(detail), { statusCode: 502 });
  }
  return data;
}

async function accessToken(settings) {
  const credentials = Buffer.from(`${settings.consumerKey}:${settings.consumerSecret}`).toString("base64");
  const result = await mpesaRequest(settings, "/oauth/v1/generate?grant_type=client_credentials", {
    headers: { Authorization: `Basic ${credentials}` }
  });
  if (!result.access_token) throw new Error("Safaricom did not return an access token");
  return result.access_token;
}

async function requestStkPush(body) {
  const settings = config();
  const phone = normalizePhone(body.phone);
  if (!phone) throw Object.assign(new Error("Enter a valid Kenyan M-PESA phone number."), { statusCode: 400 });
  const total = priceOrder(body.items, body.deliveryArea);
  const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
  const password = Buffer.from(`${settings.shortcode}${settings.passkey}${timestamp}`).toString("base64");
  const callbackUrl = new URL(settings.callbackUrl);
  callbackUrl.searchParams.set("token", settings.callbackToken);
  const token = await accessToken(settings);
  const result = await mpesaRequest(settings, "/mpesa/stkpush/v1/processrequest", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: settings.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: total.amount,
      PartyA: phone,
      PartyB: settings.shortcode,
      PhoneNumber: phone,
      CallBackURL: callbackUrl.toString(),
      AccountReference: `ROB-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      TransactionDesc: "ROBLEH HITECH ORDER"
    })
  });
  if (String(result.ResponseCode) !== "0" || !result.CheckoutRequestID) {
    throw Object.assign(new Error(String(result.ResponseDescription || "M-PESA could not start the payment request").slice(0, 240)), { statusCode: 502 });
  }
  payments.set(result.CheckoutRequestID, {
    status: "pending", amount: total.amount, phone, createdAt: Date.now(), message: "Waiting for the customer to complete the M-PESA prompt."
  });
  return { checkoutRequestId: result.CheckoutRequestID, amount: total.amount };
}

function constantTimeMatch(expected, supplied) {
  const left = Buffer.from(expected || "");
  const right = Buffer.from(supplied || "");
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function updatePaymentFromCallback(body, url) {
  const suppliedToken = url.searchParams.get("token");
  const expectedToken = process.env.MPESA_CALLBACK_TOKEN || "";
  if (expectedToken.length < 32 || !constantTimeMatch(expectedToken, suppliedToken)) return false;
  const callback = body?.Body?.stkCallback;
  const payment = payments.get(String(callback?.CheckoutRequestID || ""));
  if (!payment || Date.now() - payment.createdAt > PAYMENT_TTL_MS) return true;
  const resultCode = Number(callback.ResultCode);
  if (resultCode === 0) {
    const fields = callback.CallbackMetadata?.Item || [];
    const meta = Object.fromEntries(fields.map(item => [item.Name, item.Value]));
    const callbackPhone = normalizePhone(meta.PhoneNumber);
    if (Number(meta.Amount) !== payment.amount || callbackPhone !== payment.phone) {
      payment.status = "failed";
      payment.message = "The payment details could not be verified. Contact the shop before retrying.";
    } else {
      payment.status = "completed";
      payment.message = "Payment confirmed by M-PESA.";
      payment.receipt = String(meta.MpesaReceiptNumber || "").slice(0, 24);
    }
  } else {
    payment.status = resultCode === 1032 ? "cancelled" : "failed";
    payment.message = resultCode === 1032 ? "Payment was cancelled on the phone." : String(callback.ResultDesc || "Payment was not completed.").slice(0, 180);
  }
  return true;
}

function serveStatic(request, response, url) {
  if (request.method !== "GET" && request.method !== "HEAD") return json(response, 405, { error: "Method not allowed" });
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); }
  catch { return json(response, 400, { error: "Invalid path" }); }
  if (pathname.split("/").some(segment => segment.startsWith("."))) return json(response, 404, { error: "Not found" });
  if (pathname === "/") pathname = "/index.html";
  const filePath = path.resolve(ROOT, `.${pathname}`);
  if (!filePath.startsWith(`${ROOT}${path.sep}`)) return json(response, 403, { error: "Forbidden" });
  let stats;
  try { stats = fs.statSync(filePath); }
  catch { return json(response, 404, { error: "Not found" }); }
  if (!stats.isFile()) return json(response, 404, { error: "Not found" });
  const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".jfif": "image/jpeg", ".webp": "image/webp", ".mp4": "video/mp4", ".ico": "image/x-icon" };
  response.writeHead(200, { "Content-Type": types[path.extname(filePath).toLowerCase()] || "application/octet-stream", "X-Content-Type-Options": "nosniff" });
  if (request.method === "HEAD") return response.end();
  fs.createReadStream(filePath).pipe(response);
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  try {
    if (url.pathname === "/api/payments/stk-push" && request.method === "POST") {
      const body = await readJson(request);
      return json(response, 200, await requestStkPush(body));
    }
    if (url.pathname === "/api/payments/callback" && request.method === "POST") {
      const body = await readJson(request);
      if (!updatePaymentFromCallback(body, url)) return json(response, 403, { error: "Forbidden" });
      return json(response, 200, { ResultCode: 0, ResultDesc: "Accepted" });
    }
    const statusMatch = url.pathname.match(/^\/api\/payments\/([\w-]{8,120})$/);
    if (statusMatch && request.method === "GET") {
      const payment = payments.get(statusMatch[1]);
      if (!payment || Date.now() - payment.createdAt > PAYMENT_TTL_MS) return json(response, 404, { error: "Payment request not found or expired" });
      return json(response, 200, { status: payment.status, message: payment.message, ...(payment.receipt ? { receipt: payment.receipt } : {}) });
    }
    if (url.pathname.startsWith("/api/")) return json(response, 404, { error: "API route not found" });
    return serveStatic(request, response, url);
  } catch (error) {
    const statusCode = Number(error.statusCode) || 500;
    if (statusCode >= 500) console.error("Payment/API error:", String(error.message || "unknown error").slice(0, 240));
    return json(response, statusCode, { error: statusCode >= 500 ? "The payment service could not complete the request. Check the server configuration and try again." : error.message });
  }
});

setInterval(() => {
  const now = Date.now();
  for (const [id, payment] of payments) if (now - payment.createdAt > PAYMENT_TTL_MS) payments.delete(id);
}, 60_000).unref();

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || "127.0.0.1";
server.listen(port, host, () => console.log(`ROBLEH HITECH site and payment API listening on ${host}:${port}`));
