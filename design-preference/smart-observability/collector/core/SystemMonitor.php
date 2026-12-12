<?php
final class SystemMonitor {
 public function collect(string $mode='normal'): array {
  $cpu=random_int(8,35); $mem=random_int(25,60); $disk=40;
  if($mode==='high_cpu') $cpu=94; if($mode==='high_memory') $mem=95;
  $total=@disk_total_space(__DIR__); $free=@disk_free_space(__DIR__);
  if($total && $free) $disk=round((1-$free/$total)*100,2);
  return ['cpu_percent'=>(float)$cpu,'memory_percent'=>(float)$mem,'disk_percent'=>(float)$disk,
   'network_rx_kbps'=>0,'network_tx_kbps'=>0,'latency_ms'=>12,'packet_loss_percent'=>0];
 }
}
