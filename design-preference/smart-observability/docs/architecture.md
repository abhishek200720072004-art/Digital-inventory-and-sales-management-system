# Architecture
Tier 1 Local Collector: gather local system metrics; calculate health and anomalies; filter with an allow-list; keep raw/local data in local DB; show exact egress payload before sending.
Tier 2 Central SaaS: authenticate collector; validate metadata; store approved telemetry; show tenant-scoped dashboard, collector heartbeat/status, alerts and recommendations.
Raw logs, secrets, passwords, full request payloads and personal data must not be sent to SaaS.
