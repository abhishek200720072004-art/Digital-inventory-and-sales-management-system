<?php
require_once __DIR__.'/../../shared/bootstrap.php'; require_once __DIR__.'/../../shared/Response.php'; require_once __DIR__.'/../../shared/Security.php';
Security::requireToken();
try {
 $d=json_decode(file_get_contents('php://input'),true,512,JSON_THROW_ON_ERROR);
 foreach(['payload_id','collector_id','collector_version','captured_at','source_timezone'] as $k) if(!isset($d[$k])||!is_string($d[$k])) throw new InvalidArgumentException("Missing $k");
 $m=$d['metrics']??[]; $keys=['cpu_percent','memory_percent','disk_percent','network_rx_kbps','network_tx_kbps','latency_ms','packet_loss_percent'];
 foreach($keys as $k) if(!isset($m[$k])||!is_numeric($m[$k])) throw new InvalidArgumentException("Invalid metric $k");
 foreach(['cpu_percent','memory_percent','disk_percent','packet_loss_percent'] as $k) if($m[$k]<0||$m[$k]>100) throw new InvalidArgumentException("Out of range $k");
 $health=$d['health_status']??'Good'; if(!in_array($health,['Excellent','Good','Fair','Poor'],true)) throw new InvalidArgumentException('Invalid health');
 require __DIR__.'/../config/database.php'; $tenant=envv('TENANT_ID','demo-tenant'); $pdo->beginTransaction();
 $s=$pdo->prepare('INSERT IGNORE INTO telemetry(payload_id,tenant_id,collector_id,collector_version,captured_at,received_at,cpu_percent,memory_percent,disk_percent,network_rx_kbps,network_tx_kbps,latency_ms,packet_loss_percent,health_status,alert_count,source_timezone) VALUES(?,?,?,?,?,UTC_TIMESTAMP(),?,?,?,?,?,?,?,?,?,?)');
 $alerts=$d['alerts']??[]; if(!is_array($alerts)) $alerts=[];
 $s->execute([$d['payload_id'],$tenant,$d['collector_id'],$d['collector_version'],$d['captured_at'],$m['cpu_percent'],$m['memory_percent'],$m['disk_percent'],$m['network_rx_kbps'],$m['network_tx_kbps'],$m['latency_ms'],$m['packet_loss_percent'],$health,count($alerts),$d['source_timezone']]);
 $c=$pdo->prepare('INSERT INTO collectors(tenant_id,collector_id,collector_version,status,last_seen,health_status) VALUES(?,?,?,"online",UTC_TIMESTAMP(),?) ON DUPLICATE KEY UPDATE collector_version=VALUES(collector_version),status="online",last_seen=UTC_TIMESTAMP(),health_status=VALUES(health_status)');
 $c->execute([$tenant,$d['collector_id'],$d['collector_version'],$health]);
 foreach($alerts as $i=>$a){if(!is_array($a))continue;$title=substr(strip_tags((string)($a['title']??'Alert')),0,180);$key=hash('sha256',$d['payload_id'].'|'.$i.'|'.$title);
 $q=$pdo->prepare('INSERT IGNORE INTO alerts(alert_key,tenant_id,collector_id,severity,title,explanation,recommendation,occurred_at) VALUES(?,?,?,?,?,?,?,?)');
 $sev=in_array(($a['severity']??''),['info','warning','critical'],true)?$a['severity']:'warning';
 $q->execute([$key,$tenant,$d['collector_id'],$sev,$title,substr(strip_tags((string)($a['explanation']??'')),0,2000),substr(strip_tags((string)($a['recommendation']??'')),0,2000),$d['captured_at']]);}
 $pdo->commit(); Response::json(['ok'=>true,'message'=>'Telemetry accepted','payload_id'=>$d['payload_id'],'duplicate'=>$s->rowCount()===0]);
} catch(Throwable $e){if(isset($pdo)&&$pdo->inTransaction())$pdo->rollBack();Response::json(['ok'=>false,'error'=>$e instanceof InvalidArgumentException?$e->getMessage():'Ingest failed; check server/database logs'],400);}
