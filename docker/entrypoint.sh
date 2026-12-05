#!/bin/sh
set -e
# Jei AUTH_SECRET nenurodytas, jis sugeneruojamas vieną kartą ir saugomas /data tome.
if [ -z "$AUTH_SECRET" ]; then
  if [ ! -s /data/auth_secret ]; then
    node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64'))" > /data/auth_secret
    chmod 600 /data/auth_secret
  fi
  AUTH_SECRET="$(cat /data/auth_secret)"
  export AUTH_SECRET
fi
exec "$@"
