
#!/bin/bash
set -euo pipefail
umask 077

cd /opt/ecommerce

export AWS_REGION="ap-southeast-2"
export SECRET_NAME="ecommerce/production/app"

# Replace this with your actual ALB URL
export FRONTEND_ORIGIN="http://aws-learning-1078295868.ap-southeast-2.elb.amazonaws.com"

echo "Retrieving application configuration"

aws secretsmanager get-secret-value \
  --secret-id "$SECRET_NAME" \
  --region "$AWS_REGION" \
  --query SecretString \
  --output text |
python3 -c '
import json
import os
import sys
from pathlib import Path

secrets = json.load(sys.stdin)

values = {
    "DATABASE_URL": secrets["DATABASE_URL"],
    "MONGODB_URL": secrets["MONGODB_URL"],
    "RABBITMQ_URL": secrets["RABBITMQ_URL"],
    "FRONTEND_ORIGIN": os.environ["FRONTEND_ORIGIN"]
}

content = Path("image.env").read_text().rstrip() + "\n"

for key, value in values.items():
    if not isinstance(value, str) or not value:
        raise ValueError(f"Invalid configuration: {key}")
    if "\n" in value or "\r" in value:
        raise ValueError(f"Unexpected newline: {key}")
    escaped = value.replace(chr(39), chr(92) + chr(39))
    content += key + "=" + chr(39) + escaped + chr(39) + "\n"

temporary = Path(".env.tmp")
temporary.write_text(content)
temporary.chmod(0o600)
temporary.replace(".env")
'

chmod 600 .env

echo "Application environment prepared"
