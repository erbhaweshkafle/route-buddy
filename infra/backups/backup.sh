#!/bin/bash
# ============================================================
# Route Buddy - Database Backup Script
# Backs up PostgreSQL and MongoDB, removes backups older than 30 days
# ============================================================

set -e

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=/backups

mkdir -p "$BACKUP_DIR"

echo "[$TIMESTAMP] Starting backup..."

# PostgreSQL backup
echo "Backing up PostgreSQL..."
pg_dump "$POSTGRES_URI" | gzip > "$BACKUP_DIR/postgres_${TIMESTAMP}.sql.gz"
echo "PostgreSQL backup complete: postgres_${TIMESTAMP}.sql.gz"

# MongoDB backup
echo "Backing up MongoDB..."
mongodump \
    --uri="$MONGO_URI" \
    --username="$MONGO_ROOT_USERNAME" \
    --password="$MONGO_ROOT_PASSWORD" \
    --authenticationDatabase=admin \
    --archive="$BACKUP_DIR/mongo_${TIMESTAMP}.archive.gz" \
    --gzip
echo "MongoDB backup complete: mongo_${TIMESTAMP}.archive.gz"

# Remove backups older than 30 days
echo "Removing backups older than 30 days..."
find "$BACKUP_DIR" -type f -mtime +30 -delete

echo "[$TIMESTAMP] Backup completed successfully."
