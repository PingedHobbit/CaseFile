#!/bin/sh
set -e

DB_PATH="/data/casefile.db"
SEED_DB="./prisma/dev.db"

# On first run the volume is empty — copy the pre-populated database in
if [ ! -f "$DB_PATH" ] && [ -f "$SEED_DB" ]; then
  echo "Seeding database from bundled copy…"
  cp "$SEED_DB" "$DB_PATH"
fi

# Apply any schema changes (safe to run on every start)
DATABASE_URL="file:$DB_PATH" node ./node_modules/prisma/build/index.js db push --skip-generate

exec node server.js
