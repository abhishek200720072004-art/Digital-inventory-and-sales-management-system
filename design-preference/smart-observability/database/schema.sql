-- Import into BOTH observability_local and observability_saas
CREATE TABLE IF NOT EXISTS local_samples (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, collector_id VARCHAR(100) NOT NULL,
 captured_at DATETIME NOT NULL, metrics_json JSON NOT NULL,
 health_status VARCHAR(20) NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX(collector_id,captured_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS egress_audit (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, payload_id CHAR(36) NOT NULL UNIQUE,
 collector_id VARCHAR(100) NOT NULL, payload_json JSON NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'queued', response_code SMALLINT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS telemetry (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, payload_id CHAR(36) NOT NULL UNIQUE,
 tenant_id VARCHAR(100) NOT NULL, collector_id VARCHAR(100) NOT NULL,
 collector_version VARCHAR(30) NOT NULL, captured_at DATETIME NOT NULL,
 received_at DATETIME NOT NULL, cpu_percent DECIMAL(5,2) NOT NULL,
 memory_percent DECIMAL(5,2) NOT NULL, disk_percent DECIMAL(5,2) NOT NULL,
 network_rx_kbps DECIMAL(10,2) NOT NULL DEFAULT 0, network_tx_kbps DECIMAL(10,2) NOT NULL DEFAULT 0,
 latency_ms DECIMAL(10,2) NOT NULL DEFAULT 0, packet_loss_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
 health_status VARCHAR(20) NOT NULL, alert_count INT NOT NULL DEFAULT 0,
 source_timezone VARCHAR(80) NOT NULL DEFAULT 'UTC',
 INDEX(tenant_id,captured_at), INDEX(collector_id,captured_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS collectors (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, tenant_id VARCHAR(100) NOT NULL,
 collector_id VARCHAR(100) NOT NULL, collector_version VARCHAR(30) NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'offline', last_seen DATETIME NOT NULL,
 health_status VARCHAR(20) NOT NULL DEFAULT 'Good',
 UNIQUE KEY uq_collector(tenant_id,collector_id), INDEX(tenant_id,status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS alerts (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, alert_key CHAR(64) NOT NULL UNIQUE,
 tenant_id VARCHAR(100) NOT NULL, collector_id VARCHAR(100) NOT NULL,
 severity VARCHAR(20) NOT NULL, title VARCHAR(180) NOT NULL,
 explanation TEXT NOT NULL, recommendation TEXT NOT NULL, occurred_at DATETIME NOT NULL,
 INDEX(tenant_id,occurred_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
