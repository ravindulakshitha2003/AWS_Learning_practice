
#!/bin/bash
set -euo pipefail

cd /opt/ecommerce

echo "Starting application containers"

docker compose \
  --env-file .env \
  -f docker-compose.prod.yml \
  up -d --no-build --remove-orphans

docker compose \
  --env-file .env \
  -f docker-compose.prod.yml \
  ps

echo "Application startup completed"
