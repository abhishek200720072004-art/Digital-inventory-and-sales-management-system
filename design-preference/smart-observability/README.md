# Smart Observability & AIOps — PHP/MySQL MVP

A runnable XAMPP hackathon starter. It demonstrates the two-tier architecture:
- Local collector gathers metrics, calculates health, detects anomalies, and stores local samples.
- Egress allow-list builds an exact preview payload before anything is sent.
- Central SaaS validates collector token and metrics, stores approved metadata, and displays a tenant-scoped dashboard.

## Setup
1. Extract this folder to `C:\xampp\htdocs\smart-observability`.
2. Copy `.env.example` to `.env`; change `COLLECTOR_TOKEN`.
3. Start Apache and MySQL in XAMPP.
4. In phpMyAdmin create `observability_local` and `observability_saas`.
5. Import `database/schema.sql` into BOTH databases.
6. Copy `.env.example` to `.env` and set the database names and `COLLECTOR_TOKEN`.
7. Composer is optional. The app now loads `.env` itself when `vendor/autoload.php` is absent. If you want Composer-managed dependencies, run `composer install` in this folder.
8. Confirm `pdo_mysql` is enabled: `php -m | findstr /i pdo_mysql`.
9. Open `http://localhost/smart-observability/collector/`.
10. Collect a sample, inspect the exact egress JSON, then click Send.
11. Open `http://localhost/smart-observability/central_saas/`.

If Composer has an SSL certificate error, configure PHP with the official CA bundle; do not disable TLS verification.

## Demo
Select Normal, Simulate high CPU, or Simulate high memory. The latter modes trigger explainable threshold alerts. Dashboard marks collectors offline after 60 seconds.

## Important
This is a hackathon MVP, not production monitoring software. Network counters are demo placeholders and OS metric collection is best-effort. The detector is rule-based, not trained ML. Production needs HTTPS, per-collector credentials, credential rotation, robust OS-specific collectors, retry worker, rate limiting, and verified tenant identity. Raw logs, secrets, passwords, request bodies and personal data must stay local.
