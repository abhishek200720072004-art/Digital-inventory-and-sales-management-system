<?php
final class Database {
 public static function connect(string $prefix): PDO {
  $host=envv($prefix.'_DB_HOST','127.0.0.1'); $port=envv($prefix.'_DB_PORT','3306');
  $name=envv($prefix.'_DB_NAME'); $user=envv($prefix.'_DB_USER','root'); $pass=envv($prefix.'_DB_PASS');
  if(!$name) throw new RuntimeException('Database name missing in .env');
  return new PDO("mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4",$user,$pass,[
   PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,
   PDO::ATTR_EMULATE_PREPARES=>false]);
 }
}
