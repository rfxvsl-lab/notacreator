#!/usr/bin/env bash
set -euo pipefail

DB_PATH=".data/quicknota.db"

if [ ! -f "$DB_PATH" ]; then
  echo "Database not found at $DB_PATH. Run 'npm run db:push' first."
  exit 1
fi

sqlite3 "$DB_PATH" <<'SQL'
PRAGMA foreign_keys = ON;

INSERT OR IGNORE INTO user (id, name, email)
VALUES ('embed-public', 'Embed Public', 'embed@quicknota.local');

INSERT OR IGNORE INTO company_settings (userId, name, address, phone, email)
VALUES ('embed-public', 'Embed Public', 'Alamat Embed', '', 'embed@quicknota.local');
SQL

echo "Seed applied to $DB_PATH"
