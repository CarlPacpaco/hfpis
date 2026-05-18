const Database = require('better-sqlite3-multiple-ciphers');
import path from 'path';
import { app, safeStorage } from 'electron';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const uuidv4 = () => crypto.randomUUID();

const DB_PATH = path.join(app.getPath('userData'), 'hfpis_main.db');
const KEY_PATH = path.join(app.getPath('userData'), 'db_key.enc');

let db: any = null;

function getEncryptionKey(): string {
  if (fs.existsSync(KEY_PATH)) {
    const encryptedKey = fs.readFileSync(KEY_PATH);
    try {
      return safeStorage.decryptString(encryptedKey);
    } catch (e) {
      throw new Error('Database encryption key could not be decrypted.');
    }
  }

  const rawKey = crypto.randomBytes(32).toString('hex');
  const encryptedKey = safeStorage.encryptString(rawKey);
  fs.writeFileSync(KEY_PATH, encryptedKey);
  return rawKey;
}

export async function initDatabase() {
  if (db) return db;

  const key = getEncryptionKey();

  if (fs.existsSync(DB_PATH)) {
    try {
      const testDb = new Database(DB_PATH);
      try {
        testDb.prepare('SELECT count(*) FROM sqlite_master').get();
        testDb.close();
        migrateToEncrypted(key);
      } catch {
        testDb.close();
      }
    } catch {
      // Possible corruption
    }
  }

  db = new Database(DB_PATH);
  db.pragma(`key = '${key}'`);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY,
      username      TEXT UNIQUE NOT NULL,
      full_name     TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL CHECK(role IN ('Admin', 'Doctor', 'Nurse', 'Staff')),
      created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
      server_id     TEXT UNIQUE,
      sync_status   TEXT DEFAULT 'pending' CHECK(sync_status IN ('synced', 'pending', 'error')),
      deleted_at    DATETIME
    );

    CREATE TABLE IF NOT EXISTS patients (
      id                       TEXT PRIMARY KEY,
      full_name                TEXT NOT NULL,
      dob                      TEXT,
      sex                      TEXT CHECK(sex IN ('Male', 'Female', 'Other')),
      civil_status             TEXT,
      philhealth_id            TEXT,
      blood_type               TEXT,
      occupation               TEXT,
      nationality              TEXT,
      religion                 TEXT,
      place_of_birth           TEXT,
      address                  TEXT,
      contact_number           TEXT,
      email                    TEXT,
      mother_name              TEXT,
      father_name              TEXT,
      spouse_name              TEXT,
      emergency_contact_name   TEXT,
      emergency_contact_number TEXT,
      known_allergies          TEXT,
      current_medications      TEXT,
      archived                 INTEGER DEFAULT 0,
      archived_at              DATETIME,
      created_by               TEXT REFERENCES users(id),
      created_at               DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at               DATETIME DEFAULT CURRENT_TIMESTAMP,
      server_id                TEXT UNIQUE,
      sync_status              TEXT DEFAULT 'pending' CHECK(sync_status IN ('synced', 'pending', 'error')),
      deleted_at               DATETIME
    );

    CREATE TABLE IF NOT EXISTS medical_cases (
      id               TEXT PRIMARY KEY,
      patient_id       TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
      chief_complaint  TEXT,
      diagnosis        TEXT,
      icd10_code       TEXT,
      notes            TEXT,
      created_by       TEXT REFERENCES users(id),
      created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
      server_id        TEXT UNIQUE,
      sync_status      TEXT DEFAULT 'pending' CHECK(sync_status IN ('synced', 'pending', 'error')),
      deleted_at       DATETIME
    );

    CREATE TABLE IF NOT EXISTS vitals (
      id            TEXT PRIMARY KEY,
      case_id       TEXT NOT NULL REFERENCES medical_cases(id) ON DELETE CASCADE,
      patient_id    TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
      bp_systolic   INTEGER,
      bp_diastolic  INTEGER,
      temperature   REAL,
      heart_rate    INTEGER,
      weight        REAL,
      height        REAL,
      recorded_by   TEXT REFERENCES users(id),
      recorded_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
      server_id     TEXT UNIQUE,
      sync_status   TEXT DEFAULT 'pending' CHECK(sync_status IN ('synced', 'pending', 'error')),
      deleted_at    DATETIME
    );

    CREATE TABLE IF NOT EXISTS lab_results (
      id                   TEXT PRIMARY KEY,
      case_id              TEXT REFERENCES medical_cases(id) ON DELETE CASCADE,
      patient_id           TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
      test_name            TEXT NOT NULL,
      test_category        TEXT NOT NULL,
      value                REAL NOT NULL,
      unit                 TEXT NOT NULL,
      reference_range_low  REAL,
      reference_range_high REAL,
      is_abnormal          INTEGER GENERATED ALWAYS AS (
        CASE
          WHEN reference_range_low IS NOT NULL AND value < reference_range_low THEN 1
          WHEN reference_range_high IS NOT NULL AND value > reference_range_high THEN 1
          ELSE 0
        END
      ) STORED,
      notes                TEXT,
      recorded_by          TEXT REFERENCES users(id),
      recorded_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
      server_id            TEXT UNIQUE,
      sync_status          TEXT DEFAULT 'pending' CHECK(sync_status IN ('synced', 'pending', 'error')),
      deleted_at           DATETIME
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id           TEXT PRIMARY KEY,
      patient_id   TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
      scheduled_at DATETIME NOT NULL,
      status       TEXT DEFAULT 'Scheduled'
                   CHECK(status IN ('Scheduled','Completed','Cancelled','No-show')),
      notes        TEXT,
      created_by   TEXT REFERENCES users(id),
      created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
      server_id    TEXT UNIQUE,
      sync_status  TEXT DEFAULT 'pending' CHECK(sync_status IN ('synced', 'pending', 'error')),
      deleted_at   DATETIME
    );

    CREATE TABLE IF NOT EXISTS attachments (
      id           TEXT PRIMARY KEY,
      case_id      TEXT REFERENCES medical_cases(id) ON DELETE CASCADE,
      patient_id   TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
      file_name    TEXT NOT NULL,
      file_path    TEXT NOT NULL,
      file_size    INTEGER,
      mime_type    TEXT,
      checksum     TEXT,
      uploaded_by  TEXT REFERENCES users(id),
      uploaded_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
      server_id    TEXT UNIQUE,
      sync_status  TEXT DEFAULT 'pending' CHECK(sync_status IN ('synced', 'pending', 'error')),
      deleted_at   DATETIME
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id           TEXT PRIMARY KEY,
      user_id      TEXT REFERENCES users(id),
      action       TEXT NOT NULL,
      target_table TEXT,
      target_id    TEXT,
      metadata     TEXT,
      created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key   TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  db.exec(`
    CREATE TRIGGER IF NOT EXISTS prevent_audit_update
      BEFORE UPDATE ON audit_logs
    BEGIN
      SELECT RAISE(ABORT, 'Audit logs are immutable and cannot be modified.');
    END;

    CREATE TRIGGER IF NOT EXISTS prevent_audit_delete
      BEFORE DELETE ON audit_logs
    BEGIN
      SELECT RAISE(ABORT, 'Audit logs are immutable and cannot be deleted.');
    END;
  `);

  runMigrations();
  await seedDefaultAdmin();
  return db;
}

function runMigrations() {
  const tables = [
    'users', 'patients', 'medical_cases', 'vitals',
    'lab_results', 'appointments', 'attachments'
  ];

  for (const table of tables) {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all() as any[];
    const columnNames = columns.map(c => c.name);

    if (!columnNames.includes('server_id')) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN server_id TEXT`);
      db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_${table}_server_id ON ${table}(server_id)`);
    }
    if (!columnNames.includes('sync_status')) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN sync_status TEXT DEFAULT 'pending' CHECK(sync_status IN ('synced', 'pending', 'error'))`);
    }
    if (!columnNames.includes('deleted_at')) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN deleted_at DATETIME`);
    }

    // Mark existing data for sync if it was created before the sync engine was added
    db.prepare(`UPDATE ${table} SET sync_status = 'pending' WHERE server_id IS NULL AND sync_status IS NULL`).run();
    // Also ensure sync_status is 'pending' for any row where it might be null due to the ALTER TABLE
    db.prepare(`UPDATE ${table} SET sync_status = 'pending' WHERE sync_status IS NULL`).run();
  }
}

function migrateToEncrypted(key: string) {
  const encryptedPath = DB_PATH + '.encrypted';
  const unencryptedDb = new Database(DB_PATH);

  unencryptedDb.exec(`
    ATTACH DATABASE '${encryptedPath.replace(/'/g, "''")}' AS encrypted KEY '${key.replace(/'/g, "''")}';
    SELECT sqlcipher_export('encrypted');
    DETACH DATABASE encrypted;
  `);
  unencryptedDb.close();

  fs.renameSync(DB_PATH, DB_PATH + '.bak');
  fs.renameSync(encryptedPath, DB_PATH);
}

async function seedDefaultAdmin() {
  if (!db) return;
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCount.count === 0) {
    const id = uuidv4();
    const passwordHash = await bcrypt.hash('hfpis2024', 10);
    db.prepare(`
      INSERT INTO users (id, username, full_name, password_hash, role)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, 'admin', 'System Administrator', passwordHash, 'Doctor');
    setSetting('first_launch', 'true');
  }
}

export function getDb() {
  if (!db) throw new Error('Database not initialized. Call initDatabase() first.');
  return db;
}

export function logActivity(
  userId: string | null,
  action: string,
  targetTable: string,
  targetId: string | null,
  metadata: Record<string, unknown> = {}
) {
  if (!db) return;
  try {
    db.prepare(`
      INSERT INTO audit_logs (id, user_id, action, target_table, target_id, metadata)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), userId, action, targetTable, targetId, JSON.stringify(metadata));
  } catch (err) {
    const logLine = `[${new Date().toISOString()}] AUDIT WRITE FAILED: ${action} — ${err}\n`;
    const logPath = path.join(app.getPath('userData'), 'audit-errors.log');
    fs.appendFileSync(logPath, logLine);
  }
}

export function getSetting(key: string): string | null {
  if (!db) return null;
  try {
    const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key) as { value: string } | undefined;
    return row ? row.value : null;
  } catch {
    return null;
  }
}

export function setSetting(key: string, value: string) {
  if (!db) return;
  db.prepare('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)').run(key, value);
}

export function hasUser() {
  if (!db) return false;
  try {
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    return userCount.count > 0;
  } catch {
    return false;
  }
}
