<?php
final class LocalStorage {
 public function __construct(private PDO $db){}
 public function save(array $p,array $m): void {
  $s=$this->db->prepare('INSERT INTO local_samples(collector_id,captured_at,metrics_json,health_status) VALUES(?,UTC_TIMESTAMP(),?,?)');
  $s->execute([$p['collector_id'],json_encode($m),$p['health_status']]);
  $e=$this->db->prepare('INSERT INTO egress_audit(payload_id,collector_id,payload_json,status) VALUES(?,?,?,"queued")');
  $e->execute([$p['payload_id'],$p['collector_id'],json_encode($p)]);
 }
 public function mark(string $id,string $status,int $code): void {
  $s=$this->db->prepare('UPDATE egress_audit SET status=?,response_code=? WHERE payload_id=?'); $s->execute([$status,$code,$id]);
 }
}
