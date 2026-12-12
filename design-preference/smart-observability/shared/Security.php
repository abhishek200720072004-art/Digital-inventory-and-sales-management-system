<?php
final class Security {
 public static function requireToken(): void {
  $expected=envv('COLLECTOR_TOKEN'); $given=$_SERVER['HTTP_X_COLLECTOR_TOKEN']??'';
  if(!$expected || !hash_equals($expected,(string)$given)) Response::json(['ok'=>false,'error'=>'Unauthorized'],401);
 }
}
