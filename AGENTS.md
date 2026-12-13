# Project Instructions

## Project Structure
- `frontend/` contains the React/Vite storefront.
- `backend/` contains the Express API, MongoDB catalog access, PostgreSQL order/outbox access, and the asynchronous order worker.
- `notification-service/` consumes order events from RabbitMQ and logs local MVP notifications.
- `model-service/` contains the Python/FastAPI product recommendation endpoint and baseline ranking model.
- `docker-compose.yml` runs the application and local PostgreSQL, MongoDB, and RabbitMQ dependencies.
- Keep application work separate from `.github/modernize/.runtime/agent-hooks/`; do not change those hooks for application tasks.

## Architecture Boundaries
- React calls Express; Express owns API validation and orchestrates database/model calls.
- MongoDB owns product catalog documents. PostgreSQL owns orders, inventory, and the transactional outbox.
- The backend worker publishes outbox events and processes order placement asynchronously through RabbitMQ.
- The notification service has its own queue and logs `OrderPlaced` and `OrderStatusChanged` events. Do not add a real delivery provider without an explicit request.
- The Python service exposes the recommendation model over HTTP; Express handles failures from that service.
- Keep the implementation and dependency set small. Give each service and database a clear responsibility, and avoid extra abstractions without a concrete need.

## Implementation Guidance
- Use JavaScript ES modules for the frontend and Node services; use Python for the model service. Follow existing package scripts and nearby code patterns.
- Use the databases only where the feature needs them. Preserve the PostgreSQL transaction boundary between order, inventory, and outbox changes.
- Add focused tests for behavior introduced. Explain non-obvious function behavior and business rules with concise comments; avoid comments that merely repeat the code.
- Do not commit credentials; use environment-based configuration and provide safe example values only.

## Validation Commands
- Install Node dependencies: `npm install`
- Run Node service tests: `npm test`
- Build the frontend: `npm run build --workspace @simple-ecommerce/frontend`
- Run Python model tests from `model-service/`: `python -m unittest discover -s tests -v`
- Validate local service configuration: `docker compose config --quiet`
- Start the full local stack: `docker compose up --build`