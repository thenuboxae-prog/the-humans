// MySQL storage (Hostinger "Databases → MySQL Databases").
// Env: DB_HOST (often "localhost" on Hostinger), DB_PORT (3306), DB_USER, DB_PASSWORD, DB_NAME
import crypto from "node:crypto";
import mysql from "mysql2/promise";

let pool, ready;

export function dbConfigured() {
  return Boolean(process.env.DB_USER && process.env.DB_NAME);
}

export async function db() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      connectionLimit: 5,
      charset: "utf8mb4",
      timezone: "Z",
      dateStrings: true,
    });
  }
  if (!ready) ready = createTables().catch((e) => { ready = null; throw e; });
  await ready;
  return pool;
}

// Tables are created automatically the first time the site uses the database.
async function createTables() {
  await pool.query(`CREATE TABLE IF NOT EXISTS waitlist (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    name VARCHAR(80) NOT NULL DEFAULT '',
    country VARCHAR(80) NOT NULL DEFAULT '',
    referrer VARCHAR(300) NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) CHARACTER SET utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS founders (
    seat INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(64) NOT NULL UNIQUE,
    order_number VARCHAR(32) NOT NULL DEFAULT '',
    email VARCHAR(254) NOT NULL DEFAULT '',
    name VARCHAR(120) NOT NULL DEFAULT '',
    total VARCHAR(32) NOT NULL DEFAULT '',
    currency VARCHAR(8) NOT NULL DEFAULT '',
    status VARCHAR(16) NOT NULL DEFAULT 'paid',
    test TINYINT(1) NOT NULL DEFAULT 0,
    cert_token CHAR(32) NOT NULL UNIQUE,
    founder_id VARCHAR(32) NULL UNIQUE,
    phone VARCHAR(32) NOT NULL DEFAULT '',
    payer_email VARCHAR(254) NOT NULL DEFAULT '',
    paid_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    refunded_at DATETIME NULL,
    email_sent_at DATETIME NULL
  ) CHARACTER SET utf8mb4`);
  // Tables made by an older version of the site get the new columns added.
  await addColumn("founders", "founder_id", "VARCHAR(32) NULL UNIQUE AFTER cert_token");
  await addColumn("founders", "phone", "VARCHAR(32) NOT NULL DEFAULT '' AFTER name");
  await addColumn("founders", "payer_email", "VARCHAR(254) NOT NULL DEFAULT '' AFTER email");
  // Details people type before paying (name for the certificate, email, phone), keyed by PayPal order.
  await pool.query(`CREATE TABLE IF NOT EXISTS checkouts (
    order_id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone VARCHAR(32) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    paid_at DATETIME NULL,
    INDEX (email)
  ) CHARACTER SET utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS rate_limits (
    k VARCHAR(80) PRIMARY KEY,
    hits INT NOT NULL,
    reset_at DATETIME NOT NULL
  ) CHARACTER SET utf8mb4`);
}

async function addColumn(table, column, ddl) {
  const [cols] = await pool.query("SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?", [table, column]);
  if (!cols.length) await pool.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
}

// Counts hits for a key within a time window (simple spam protection).
export async function hit(key, windowSeconds) {
  const p = await db();
  await p.query(
    `INSERT INTO rate_limits (k, hits, reset_at) VALUES (?, 1, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND))
     ON DUPLICATE KEY UPDATE
       hits = IF(reset_at < UTC_TIMESTAMP(), 1, hits + 1),
       reset_at = IF(reset_at < UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND), reset_at)`,
    [key, windowSeconds, windowSeconds]
  );
  const [[row]] = await p.query("SELECT hits FROM rate_limits WHERE k = ?", [key]);
  return row.hits;
}

// Founder ID, e.g. TH-0001-K7QM-3XRP: the seat number plus 8 random characters
// (about a trillion combinations), so nobody can guess or make up a valid one.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // no I, L, O or U: easy to read and type
export function newFounderId(seat) {
  const bytes = crypto.randomBytes(8);
  const code = [...bytes].map((b) => ALPHABET[b % 32]).join("");
  return `TH-${String(seat).padStart(4, "0")}-${code.slice(0, 4)}-${code.slice(4)}`;
}
// Accepts what people type: lower case, spaces, missing dashes, O for 0, I or L for 1.
export function cleanFounderId(input) {
  const s = String(input || "").toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  const m = /^TH(\d{4,6})([0-9A-HJKMNP-TV-Z]{8})$/.exec(s);
  return m ? `TH-${m[1]}-${m[2].slice(0, 4)}-${m[2].slice(4)}` : null;
}
// Gives a founder their ID if they don't have one yet (new seats, and seats made before IDs existed).
export async function ensureFounderId(p, f) {
  for (let i = 0; !f.founder_id && i < 5; i++) {
    const id = newFounderId(f.seat);
    try {
      await p.query("UPDATE founders SET founder_id = ? WHERE seat = ? AND founder_id IS NULL", [id, f.seat]);
    } catch (err) { if (err.code !== "ER_DUP_ENTRY") throw err; continue; }
    const [[row]] = await p.query("SELECT founder_id FROM founders WHERE seat = ?", [f.seat]);
    f.founder_id = row.founder_id;
  }
  if (!f.founder_id) throw new Error("could not create a Founder ID");
  return f;
}
