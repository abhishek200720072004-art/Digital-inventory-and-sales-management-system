<?php
final class Response {
 public static function json(array $data,int $code=200): never {
  http_response_code($code); header('Content-Type: application/json'); echo json_encode($data); exit;
 }
}
