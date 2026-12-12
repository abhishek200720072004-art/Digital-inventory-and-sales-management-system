<?php
final class SaasClient {
 public function send(array $payload): array {
  if(!function_exists('curl_init')) return ['ok'=>false,'status'=>0,'body'=>'Enable PHP cURL extension'];
  $url=envv('INGEST_URL'); $c=curl_init($url);
  curl_setopt_array($c,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>json_encode($payload),
   CURLOPT_HTTPHEADER=>['Content-Type: application/json','X-Collector-Token: '.envv('COLLECTOR_TOKEN')],
   CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>10,
   CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2]);
  $body=curl_exec($c); $status=(int)curl_getinfo($c,CURLINFO_HTTP_CODE); $err=curl_error($c); curl_close($c);
  return ['ok'=>$body!==false && $status>=200 && $status<300,'status'=>$status,'body'=>$body===false?$err:(string)$body];
 }
}
