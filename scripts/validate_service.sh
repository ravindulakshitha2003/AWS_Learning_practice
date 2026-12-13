
#!/bin/bash
set -euo pipefail

cd /opt/ecommerce

echo "Checking application health"

for attempt in $(seq 1 24); do

  if curl -fsS --max-time 2 \
      http://localhost:5173/health > /dev/null \
    && curl -fsS --max-time 2 \
      http://localhost:3000/health > /dev/null; then

    echo "Frontend and backend are healthy"
    exit 0
  fi

  echo "Waiting for application: attempt $attempt"
  sleep 5

done

echo "Application health check failed"

docker compose \
  --env-file .env \
  -f docker-compose.prod.yml \
  ps

exit 1
