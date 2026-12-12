<?php
final class PayloadBuilder {
 public function build(array $m,string $health,array $alerts): array {
  $id=bin2hex(random_bytes(4)).'-'.bin2hex(random_bytes(2)).'-4'.substr(bin2hex(random_bytes(2)),1).'-a'.substr(bin2hex(random_bytes(2)),1).'-'.bin2hex(random_bytes(6));
  $safeAlerts=[]; foreach($alerts as $a) $safeAlerts[]=['title'=>$a['title'],'severity'=>$a['severity'],'explanation'=>$a['explanation'],'recommendation'=>$a['recommendation']];
  return ['payload_id'=>$id,'tenant_id'=>envv('TENANT_ID','demo-tenant'),'collector_id'=>envv('COLLECTOR_ID','collector-demo'),
   'collector_version'=>envv('COLLECTOR_VERSION','1.0.0'),'captured_at'=>gmdate('Y-m-d H:i:s'),
   'source_timezone'=>date_default_timezone_get(),'metrics'=>(new MetadataFilter())->filter($m),
   'health_status'=>$health,'alerts'=>$safeAlerts];
 }
}
