const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { Pool } = require("pg");
const crypto = require("crypto");
require("dotenv").config();

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));
app.use(express.static("public"));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && !/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL)
    ? { rejectUnauthorized: false } : false
});

const MAX_PARTICIPANTS = Number(process.env.MAX_PARTICIPANTS || 850);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const SHOP_NAME = process.env.SHOP_NAME || "ROBux SHOP";

const prizes = [
  { id: "wish", name: "Lời chúc năm mới", detail: "Chúc bạn năm mới vui vẻ, may mắn và nhiều Robux!", weight: 18, kind: "wish" },
  { id: "v36", name: "Voucher 36 Robux", detail: "Voucher mua Robux 10K – 36 Robux.", weight: 10, kind: "voucher" },
  { id: "v66", name: "Voucher 66 Robux", detail: "Voucher mua Robux 10K – 66 Robux.", weight: 8, kind: "voucher" },
  { id: "v67", name: "Voucher 67 Robux", detail: "Voucher mua Robux 10K – 67 Robux.", weight: 8, kind: "voucher" },
  { id: "v68", name: "Voucher 68 Robux", detail: "Voucher mua Robux 10K – 68 Robux.", weight: 8, kind: "voucher" },
  { id: "troll154", name: "Lì xì lại shop 154K 😂", detail: "TROLL! Đây không phải khoản thanh toán thật. Shop xin nhận tấm lòng tưởng tượng của bạn.", weight: 5, kind: "troll" },
  { id: "troll169", name: "Lì xì lại shop 169K 🤣", detail: "TROLL! Chỉ là con số vui, bạn không cần chuyển tiền.", weight: 5, kind: "troll" },
  { id: "fakejackpot", name: "JACKPOT!!! (ảo)", detail: "Bạn trúng… một tràng pháo tay thật to 👏", weight: 7, kind: "troll" },
  { id: "fakecash", name: "Tờ tiền ảo", detail: "Giá trị: 1.000đ tưởng tượng. Không có tiền thật được trao.", weight: 7, kind: "troll" },
  { id: "vip", name: "VIP tưởng tượng 24h", detail: "Danh hiệu tinh thần: VIP của vũ trụ lì xì.", weight: 5, kind: "troll" },
  { id: "reroll", name: "Vé quay lại", detail: "Bạn nhận được một lời chúc: lần sau may mắn hơn nha!", weight: 6, kind: "troll" },
  { id: "404", name: "Lì xì 404", detail: "Phần thưởng không tìm thấy. Nhưng lời chúc thì có thật!", weight: 6, kind: "troll" },
  { id: "ssr", name: "SSR – Siêu hiếm", detail: "Bạn đã mở được độ hiếm SSR… trong trí tưởng tượng.", weight: 4, kind: "troll" },
  { id: "snack", name: "Suất ăn vũ trụ", detail: "Hãy tự thưởng cho mình một món ăn ngon nhé!", weight: 3, kind: "wish" }
];

function choosePrize() {
  const total = prizes.reduce((s, p) => s + p.weight, 0);
  let n = crypto.randomInt(total);
  for (const p of prizes) {
    n -= p.weight;
    if (n < 0) return p;
  }
  return prizes[0];
}
function normalizeName(s) {
  return String(s || "").trim().replace(/\s+/g, " ").toLowerCase();
}
function admin(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!ADMIN_PASSWORD || token !== ADMIN_PASSWORD) return res.status(401).json({ error: "Sai mật khẩu quản trị." });
  next();
}

async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS participants (
      id UUID PRIMARY KEY,
      discord_name TEXT NOT NULL,
      discord_key TEXT NOT NULL UNIQUE,
      prize_id TEXT NOT NULL,
      registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      opened_at TIMESTAMPTZ
    )
  `);
}
app.get("/api/config", async (_req, res) => {
  const r = await pool.query("SELECT COUNT(*)::int AS count FROM participants");
  res.json({ shopName: SHOP_NAME, count: r.rows[0].count, max: MAX_PARTICIPANTS });
});
app.post("/api/register", rateLimit({ windowMs: 60_000, limit: 10 }), async (req, res) => {
  const discordName = String(req.body.discordName || "").trim().replace(/\s+/g, " ");
  const discordKey = normalizeName(discordName);
  if (discordName.length < 2 || discordName.length > 64) return res.status(400).json({ error: "Discord username cần từ 2–64 ký tự." });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("LOCK TABLE participants IN EXCLUSIVE MODE");
    const count = await client.query("SELECT COUNT(*)::int AS count FROM participants");
    if (count.rows[0].count >= MAX_PARTICIPANTS) {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: "Đã đủ số lượng người tham gia." });
    }
    const prize = choosePrize();
    const id = crypto.randomUUID();
    await client.query(
      "INSERT INTO participants (id, discord_name, discord_key, prize_id) VALUES ($1,$2,$3,$4)",
      [id, discordName, discordKey, prize.id]
    );
    await client.query("COMMIT");
    res.json({ id, discordName, message: "Đăng ký thành công! Hãy mở bao lì xì." });
  } catch (e) {
    await client.query("ROLLBACK");
    if (e.code === "23505") return res.status(409).json({ error: "Discord username này đã đăng ký rồi." });
    console.error(e);
    res.status(500).json({ error: "Có lỗi máy chủ. Vui lòng thử lại." });
  } finally { client.release(); }
});
app.post("/api/open", rateLimit({ windowMs: 60_000, limit: 20 }), async (req, res) => {
  const id = String(req.body.id || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: "Mã lượt chơi không hợp lệ." });
  try {
    const result = await pool.query(
      "UPDATE participants SET opened_at = NOW() WHERE id = $1 AND opened_at IS NULL RETURNING prize_id",
      [id]
    );
    if (!result.rowCount) return res.status(409).json({ error: "Bao lì xì này đã được mở hoặc không tồn tại." });
    const prize = prizes.find(p => p.id === result.rows[0].prize_id);
    res.json({ prize: { name: prize.name, detail: prize.detail, kind: prize.kind } });
  } catch (e) {
    console.error(e); res.status(500).json({ error: "Không thể mở bao lúc này." });
  }
});
app.get("/api/admin/stats", admin, async (_req, res) => {
  const r = await pool.query(`
    SELECT p.discord_name, p.prize_id, p.registered_at, p.opened_at
    FROM participants p ORDER BY p.registered_at DESC
  `);
  res.json({ count: r.rowCount, max: MAX_PARTICIPANTS, rows: r.rows.map(x => ({
    discordName: x.discord_name, prize: (prizes.find(p => p.id === x.prize_id) || {}).name || x.prize_id,
    registeredAt: x.registered_at, openedAt: x.opened_at
  })) });
});
app.get("/api/admin/export.csv", admin, async (_req, res) => {
  const r = await pool.query("SELECT discord_name, prize_id, registered_at, opened_at FROM participants ORDER BY registered_at");
  const esc = v => '"' + String(v ?? "").replace(/"/g, '""') + '"';
  const lines = ["Discord username,Prize,Registered at,Opened at"];
  for (const x of r.rows) {
    const prize = (prizes.find(p => p.id === x.prize_id) || {}).name || x.prize_id;
    lines.push([x.discord_name, prize, x.registered_at, x.opened_at || ""].map(esc).join(","));
  }
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="lixi-participants.csv"');
  res.send("\uFEFF" + lines.join("\n"));
});
const port = Number(process.env.PORT || 3000);
init().then(() => app.listen(port, () => console.log(`Lixi server running on ${port}`)))
  .catch(err => { console.error("Database initialization failed:", err); process.exit(1); });
