<?php
// Kleiner Zwischenserver für Pl@ntNet als PHP-Datei, für Webspace mit PHP (zum Beispiel Schul-Webspace).
// Er verwahrt den API-Schlüssel und reicht nur Anfragen von deiner Spieladresse an Pl@ntNet weiter.
// In config.js dann: server: 'https://deine-schule.de/inselspiel/proxy.php'  und  key: ''
// Bei Pl@ntNet „Expose my API key“ NICHT anhaken; stattdessen unter „Authorized IPs“ die IP-Adresse
// deines Webspace eintragen (steht meist in der Verwaltung deines Anbieters).

$PLANTNET_KEY = 'HIER-DEINEN-SCHLUESSEL-EINTRAGEN';
$ERLAUBT = ['https://deinname.github.io'];   // Adresse(n), von denen das Spiel aufgerufen wird

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $ERLAUBT, true)) {
  header('Access-Control-Allow-Origin: ' . $origin);
  header('Vary: Origin');
  header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }
if (!in_array($origin, $ERLAUBT, true)) { http_response_code(403); exit('Diese Adresse darf den Server nicht benutzen.'); }

// nur die zwei Wege, die das Spiel braucht: proxy.php/identify/<projekt> und proxy.php/projects
$pfad = $_SERVER['PATH_INFO'] ?? '';
if (!preg_match('#^/(identify/[a-z0-9-]+|projects)$#', $pfad)) { http_response_code(404); exit('Nicht gefunden'); }
$q = $_GET; unset($q['api-key']); $q['api-key'] = $PLANTNET_KEY;
$ziel = 'https://my-api.plantnet.org/v2' . $pfad . '?' . http_build_query($q);

$ch = curl_init($ziel);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 30);
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_FILES['images'])) {
  $f = $_FILES['images'];
  curl_setopt($ch, CURLOPT_POST, true);
  curl_setopt($ch, CURLOPT_POSTFIELDS, [
    'images' => new CURLFile($f['tmp_name'], 'image/jpeg', 'pflanze.jpg'),
    'organs' => $_POST['organs'] ?? 'auto'
  ]);
}
$antwort = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE) ?: 502;
curl_close($ch);
http_response_code($status);
header('Content-Type: application/json');
echo $antwort === false ? '{"message":"Pl@ntNet nicht erreichbar"}' : $antwort;
