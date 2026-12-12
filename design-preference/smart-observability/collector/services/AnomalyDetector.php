<?php
final class AnomalyDetector {
 public function detect(array $m): array {
  $rules=[['cpu_percent',85,'High CPU utilization','warning','Check resource-heavy processes and recent deployments.'],
   ['memory_percent',90,'High memory utilization','critical','Inspect memory-heavy processes and possible memory leaks.'],
   ['disk_percent',90,'Disk space running low','critical','Review large files, logs and retention policies.'],
   ['latency_ms',250,'High network latency','warning','Check network path, DNS and service response times.'],
   ['packet_loss_percent',5,'Packet loss detected','warning','Inspect network interfaces and upstream connectivity.']];
  $out=[]; foreach($rules as [$key,$limit,$title,$severity,$tip]) if(($m[$key]??0)>=$limit)
   $out[]=['title'=>$title,'severity'=>$severity,'explanation'=>"$key is {$m[$key]}; threshold is $limit.",'recommendation'=>$tip];
  return $out;
 }
}
