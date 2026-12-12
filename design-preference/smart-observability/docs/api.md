# API
POST `/central_saas/api/ingest.php`
Headers: `Content-Type: application/json`, `X-Collector-Token: <COLLECTOR_TOKEN>`.
The tenant is derived from central server `.env`, not trusted from the incoming payload.
