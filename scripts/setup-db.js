require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@libsql/client');

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  console.error("TURSO_DATABASE_URL is missing in .env.local");
  process.exit(1);
}

const db = createClient({ url, authToken });

const setup = async () => {
  console.log("Setting up Sifter 7 Database on Turso...");

  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      archived BOOLEAN DEFAULT 0,
      UNIQUE(user_id, name)
    );

    CREATE TABLE IF NOT EXISTS people (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      archived BOOLEAN DEFAULT 0,
      UNIQUE(user_id, name)
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY,
      user_id TEXT NOT NULL,
      subject TEXT NOT NULL,
      project TEXT NOT NULL,
      assignee TEXT,
      priority TEXT DEFAULT 'Normal',
      status TEXT DEFAULT 'Open',
      description TEXT,
      created_at INTEGER,
      closed_at INTEGER
    );
  `);

  console.log("Tables created successfully.");
};

setup().catch((e) => {
  console.error(e);
  process.exit(1);
});
