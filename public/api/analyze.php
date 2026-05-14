<?php
/**
 * PROXY PHP PARA GEMINI AI - ARL ELÉTRICA
 * Coloque este arquivo em /api/analyze.php no seu Hostinger
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Recebe os dados do frontend
$inputJSON = file_get_contents('php://input');
$input = json_decode($inputJSON, TRUE);

if (!$input || !isset($input['image'])) {
    echo json_encode(['error' => 'Nenhuma imagem fornecida']);
    exit;
}

// A chave pode ser enviada pelo header ou definida aqui no PHP por segurança
$apiKey = $input['apiKey'] ?? ''; 

if (!$apiKey) {
    echo json_encode(['error' => 'API Key ausente']);
    exit;
}

$imageContent = $input['image']; // Base64
// Remove o prefixo data:image/...;base64, se existir
if (preg_match('/^data:image\/(\w+);base64,/', $imageContent, $type)) {
    $imageContent = substr($imageContent, strpos($imageContent, ',') + 1);
}

$payload = [
    "contents" => [
        [
            "parts" => [
                ["text" => "Analise esta imagem térmica industrial baseando-se nas normas Brasileiras ABNT NBR 16818, 15572 e 15763. Identifique anomalias térmicas. Extraia título técnico, descrição técnica NBR 15424, causa provável, recomendação e severidade (Baixa, Média, Alta, Crítica). Estime Temperatura Máxima, Temperatura de Referência e Emissividade. Responda APENAS JSON."],
                [
                    "inline_data" => [
                        "mime_type" => "image/jpeg",
                        "data" => $imageContent
                    ]
                ]
            ]
        ]
    ],
    "generationConfig" => [
        "response_mime_type" => "application/json"
    ]
];

$ch = curl_init("https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=" . $apiKey);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if (curl_errno($ch)) {
    echo json_encode(['error' => 'Erro Curl: ' . curl_error($ch)]);
} else {
    http_response_code($httpCode);
    echo $response;
}

curl_close($ch);
