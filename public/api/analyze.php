<?php
/**
 * PROXY PHP PARA GEMINI AI - ARL ELÉTRICA
 * Versão Corrigida para REST API v1beta
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

$inputJSON = file_get_contents('php://input');
$input = json_decode($inputJSON, TRUE);

if (!$input || !isset($input['image'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Nenhuma imagem enviada no corpo da requisição.']);
    exit;
}

$apiKey = trim($input['apiKey'] ?? ''); 
if (!$apiKey) {
    http_response_code(400);
    echo json_encode(['error' => 'Chave de API (apiKey) não fornecida.']);
    exit;
}

$imageContent = $input['image'];
if (preg_match('/^data:image\/(\w+);base64,/', $imageContent, $type)) {
    $imageContent = substr($imageContent, strpos($imageContent, ',') + 1);
}

// Formato exato exigido pela API REST do Gemini (v1beta)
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

$url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=" . $apiKey;

$ch = curl_init($url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); // Importante para alguns servidores Hostinger

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if (curl_errno($ch)) {
    http_response_code(500);
    echo json_encode(['error' => 'Erro Curl no Servidor: ' . curl_error($ch)]);
} else {
    http_response_code($httpCode);
    echo $response;
}

curl_close($ch);

