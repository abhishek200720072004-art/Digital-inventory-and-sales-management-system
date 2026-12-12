<?php
require_once __DIR__.'/../shared/bootstrap.php';
foreach(['core/SystemMonitor.php','services/HealthCalculator.php','services/AnomalyDetector.php','services/MetadataFilter.php','api/PayloadBuilder.php','api/SaasClient.php','storage/LocalStorage.php'] as $f) require_once __DIR__.'/'.$f;
$payload=null;$result=null;$error='';
try {
 require __DIR__.'/config/database.php'; $store=new LocalStorage($pdo);
 if($_SERVER['REQUEST_METHOD']==='POST') {
  $action=$_POST['action']??'collect'; $mode=$_POST['mode']??'normal';
  if(!in_array($mode,['normal','high_cpu','high_memory'],true)) $mode='normal';
  $m=(new SystemMonitor())->collect($mode); $health=(new HealthCalculator())->calculate($m);
  $alerts=(new AnomalyDetector())->detect($m); $payload=(new PayloadBuilder())->build($m,$health,$alerts);
  $store->save($payload,$m);
  if($action==='send') { $result=(new SaasClient())->send($payload); $store->mark($payload['payload_id'],$result['ok']?'sent':'failed',$result['status']); }
 }
} catch(Throwable $e){$error=$e->getMessage();}
?><!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Local Collector</title><link rel="stylesheet" href="../central_saas/assets/css/style.css"></head><body>
<header><b>SMART OBSERVABILITY / LOCAL COLLECTOR</b><a href="../central_saas/">SaaS Dashboard →</a></header><main><h1>Local collector control room</h1><p>Collect locally. Inspect the exact allow-listed payload before sending.</p>
<?php if($error):?><div class="error"><?=h($error)?></div><?php endif;?>
<section><h2>Collect telemetry</h2><form method="post"><select name="mode"><option value="normal">Normal</option><option value="high_cpu">Simulate high CPU</option><option value="high_memory">Simulate high memory</option></select> <button name="action" value="collect">Collect & preview</button> <button name="action" value="send">Collect & send</button></form></section>
<?php if($payload):?><section><h2>Health: <?=h($payload['health_status'])?></h2><?php foreach($payload['metrics'] as $k=>$v):?><p><?=h($k)?>: <b><?=h($v)?></b></p><?php endforeach;?></section>
<section><h2>Exact egress payload</h2><pre><?=h(json_encode($payload,JSON_PRETTY_PRINT))?></pre></section>
<?php foreach($payload['alerts'] as $a):?><section><b><?=h($a['severity'])?> — <?=h($a['title'])?></b><p><?=h($a['explanation'])?></p><p><?=h($a['recommendation'])?></p></section><?php endforeach;endif;?>
<?php if($result):?><section class="<?= $result['ok']?'good':'error' ?>"><?= $result['ok']?'Payload accepted by SaaS':'Send failed: '.h($result['body']) ?> (HTTP <?=h($result['status'])?>)</section><?php endif;?>
<section><h2>Data boundary</h2><p>Raw logs, secrets, passwords and personal data stay local. Only collector metadata, approved numeric metrics, health and alert summaries leave this environment.</p></section></main></body></html>
