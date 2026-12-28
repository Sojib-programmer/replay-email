<?php
// Replay send example — PHP + cURL.
// REPLAY_API_KEY=rp_… php send.php
$ch = curl_init("https://replay.email/api/public/emails");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        "Authorization: Bearer " . getenv("REPLAY_API_KEY"),
        "Content-Type: application/json",
        "Idempotency-Key: welcome-user-42", // safe retries for 24h
    ],
    CURLOPT_POSTFIELDS => json_encode([
        "from" => "hello@yourapp.com", // domain must be verified in Replay
        "to" => ["user@example.com"],
        "subject" => "Welcome",
        "text" => "Your account is ready.",
    ]),
]);
echo curl_exec($ch), PHP_EOL; // {"id":"…","status":"sent"}
