<?php
final class MetadataFilter {
 public function filter(array $m): array {
  $keys=['cpu_percent','memory_percent','disk_percent','network_rx_kbps','network_tx_kbps','latency_ms','packet_loss_percent'];
  $safe=[]; foreach($keys as $k) $safe[$k]=round((float)($m[$k]??0),2); return $safe;
 }
}
