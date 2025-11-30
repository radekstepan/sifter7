require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@libsql/client');

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  console.error("TURSO_DATABASE_URL is missing in .env.local");
  process.exit(1);
}

const db = createClient({ url, authToken });

// --- MIGRATION DEFINITIONS ---
const migrations = [
  {
    version: 1,
    name: "initial_schema",
    sql: `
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
    `
  }
  // Future migrations can be added here, e.g.:
  // { version: 2, name: "add_tags", sql: "ALTER TABLE tasks ADD COLUMN tags TEXT;" }
];

const runMigrations = async () => {
  console.log("Checking database migrations...");

  // 1. Ensure migration table exists
  await db.execute(`
    CREATE TABLE IF NOT EXISTS _migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at INTEGER NOT NULL
    )
  `);

  // 2. Get current version
  const result = await db.execute("SELECT MAX(version) as v FROM _migrations");
  const currentVersion = result.rows[0]?.v || 0;
  console.log(`Current Schema Version: ${currentVersion}`);

  // 3. Apply pending migrations
  let appliedCount = 0;
  for (const m of migrations) {
    if (m.version > currentVersion) {
      console.log(`Applying v${m.version}: ${m.name}...`);
      
      // We wrap in transaction if supported, or just execute sequence
      // LibSQL generic client might not support complex transaction syntax in one go simply via execute, 
      // but we can execute the DDL then update the migration table.
      try {
        // Split statements if necessary (simple split by ;)
        const statements = m.sql.split(';').map(s => s.trim()).filter(s => s.length > 0);
        for(const stmt of statements) {
            await db.execute(stmt);
        }
        
        await db.execute({
          sql: "INSERT INTO _migrations (version, name, applied_at) VALUES (?, ?, ?)",
          args: [m.version, m.name, Date.now()]
        });
        appliedCount++;
      } catch (err) {
        console.error(`Failed to apply migration v${m.version}:`, err);
        process.exit(1);
      }
    }
  }

  if (appliedCount > 0) {
    console.log(`Successfully applied ${appliedCount} migrations.`);
  } else {
    console.log("Database is up to date.");
  }
};

runMigrations().catch((e) => {
  console.error(e);
  process.exit(1);
});
