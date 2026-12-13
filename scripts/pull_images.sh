
#!/bin/bash
set -euo pipefail

cd /opt/ecommerce

AWS_REGION="ap-southeast-2"
ECR_REGISTRY="075367015180.dkr.ecr.ap-southeast-2.amazonaws.com"

echo "Authenticating with Amazon ECR"

aws ecr get-login-password \
  --region "$AWS_REGION" |
docker login \
  --username AWS \
  --password-stdin "$ECR_REGISTRY"

echo "Pulling application images"

docker compose \
  --env-file .env \
  -f docker-compose.prod.yml \
  pull

echo "Images downloaded successfully"
