#!/bin/bash
# ============================================================
# Certbot Initial Certificate Generation
# ============================================================
# Usage: ./certbot-init.sh <DOMAIN> <EMAIL>
#
# This script obtains the initial TLS certificate from Let's Encrypt
# using the webroot method. Nginx must be running and serving the
# /.well-known/acme-challenge/ directory before running this script.
#
# Example:
#   ./certbot-init.sh example.com admin@example.com
# ============================================================

set -e

DOMAIN=$1
EMAIL=$2

if [ -z "$DOMAIN" ] || [ -z "$EMAIL" ]; then
    echo "Usage: $0 <DOMAIN> <EMAIL>"
    exit 1
fi

echo "Requesting certificate for $DOMAIN..."

certbot certonly \
    --webroot \
    -w /var/www/certbot \
    -d "$DOMAIN" \
    --email "$EMAIL" \
    --agree-tos \
    --no-eff-email

echo "Certificate obtained successfully for $DOMAIN"
echo "Reloading nginx..."
docker compose exec nginx nginx -s reload
echo "Done."
