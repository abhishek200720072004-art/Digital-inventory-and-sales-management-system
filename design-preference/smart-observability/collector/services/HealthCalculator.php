<?php
final class HealthCalculator {
 public function calculate(array $m): string {
  $v=max($m['cpu_percent'],$m['memory_percent'],$m['disk_percent']);
  return $v<50?'Excellent':($v<70?'Good':($v<85?'Fair':'Poor'));
 }
}
