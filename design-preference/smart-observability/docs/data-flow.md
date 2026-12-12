# Data flow
1. Collector gathers metrics.
2. HealthCalculator assigns Excellent/Good/Fair/Poor.
3. AnomalyDetector creates explainable threshold alerts.
4. PayloadBuilder includes only allow-listed fields.
5. LocalStorage records local sample and egress audit.
6. User reviews payload and sends it.
7. SaaS ingest validates token and fields, then stores metadata and updates collector status.
