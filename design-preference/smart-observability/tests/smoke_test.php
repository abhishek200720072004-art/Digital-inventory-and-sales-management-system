<?php
require_once __DIR__.'/../shared/bootstrap.php';
require_once __DIR__.'/../collector/services/HealthCalculator.php';
require_once __DIR__.'/../collector/services/AnomalyDetector.php';
require_once __DIR__.'/../collector/services/MetadataFilter.php';
if((new HealthCalculator())->calculate(['cpu_percent'=>95,'memory_percent'=>20,'disk_percent'=>10])!=='Poor') throw new Exception('Health test failed');
if(count((new AnomalyDetector())->detect(['cpu_percent'=>95,'memory_percent'=>10,'disk_percent'=>10,'latency_ms'=>1,'packet_loss_percent'=>0]))!==1) throw new Exception('Anomaly test failed');
if(isset((new MetadataFilter())->filter(['cpu_percent'=>1,'password'=>'x'])['password'])) throw new Exception('Allow-list test failed');
echo "Smoke tests passed\n";
