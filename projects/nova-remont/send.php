<?php
header('Content-Type: application/json; charset=UTF-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Метод запроса не поддерживается.'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

function clean_input($value) {
    $value = is_string($value) ? trim($value) : '';
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function text_length($value) {
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
}

$name = clean_input($_POST['name'] ?? '');
$phone = clean_input($_POST['phone'] ?? '');
$comment = clean_input($_POST['comment'] ?? '');

if (text_length($name) < 2) {
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'message' => 'Укажите имя минимум из 2 символов.'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if (!preg_match('/^[0-9+\-\s()]{7,25}$/u', $phone)) {
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'message' => 'Укажите корректный номер телефона.'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$to = 'test@site.ru';
$subject = 'Новая заявка с сайта NOVA Ремонт';
$message = "Новая заявка с лендинга\n\n";
$message .= "Имя: {$name}\n";
$message .= "Телефон: {$phone}\n";
$message .= "Комментарий: " . ($comment !== '' ? $comment : 'Не указан') . "\n";
$message .= "Дата: " . date('d.m.Y H:i:s') . "\n";

$headers = [];
$headers[] = 'MIME-Version: 1.0';
$headers[] = 'Content-Type: text/plain; charset=UTF-8';
$headers[] = 'From: NOVA Ремонт <no-reply@site.ru>';
$headers[] = 'Reply-To: no-reply@site.ru';
$headers[] = 'X-Mailer: PHP/' . phpversion();

$sent = mail($to, $subject, $message, implode("\r\n", $headers));

if ($sent) {
    echo json_encode([
        'success' => true,
        'message' => 'Спасибо! Заявка отправлена. Мы свяжемся с вами в ближайшее время.'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

http_response_code(500);
echo json_encode([
    'success' => false,
    'message' => 'Сервер временно не отправил письмо. Попробуйте позже или позвоните нам.'
], JSON_UNESCAPED_UNICODE);
