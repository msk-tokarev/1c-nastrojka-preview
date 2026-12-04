<?php
declare(strict_types=1);

$isAjax = !empty($_SERVER['HTTP_X_REQUESTED_WITH']) && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'Method Not Allowed'], JSON_UNESCAPED_UNICODE);
    exit;
}

$honeypot = trim((string)($_POST['website'] ?? ''));
if ($honeypot !== '') {
    if ($isAjax) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE);
    } else {
        header('Location: /?sent=1');
    }
    exit;
}

$name = trim((string)($_POST['name'] ?? ''));
$contact = trim((string)($_POST['contact'] ?? ''));
$task = trim((string)($_POST['task'] ?? ''));
$consent = isset($_POST['consent']) && $_POST['consent'] === '1';
$page = trim((string)($_POST['page'] ?? '/'));

if ($contact === '' || !$consent) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'Укажите контакт для связи и подтвердите согласие по 152-ФЗ.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$to = '1sregion@mail.ru';
$subject = '=?UTF-8?B?' . base64_encode('Заявка с сайта 1с-настройка.рф: ' . $page) . '?=';
$body = "Новая заявка (152-ФЗ, без сбора ФИО)\n"
      . "Страница: {$page}\n"
      . "Обращение: " . ($name !== '' ? $name : 'Не указано') . "\n"
      . "Контакт: {$contact}\n"
      . "Задача / конфигурация:\n{$task}\n";

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: no-reply@xn--1--8kca8bgsjrgdm.xn--p1ai',
];

$sent = @mail($to, $subject, $body, implode("\r\n", $headers));

if ($isAjax) {
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    if ($sent) {
        echo json_encode(['ok' => true, 'message' => 'Заявка отправлена. Отвечу в течение рабочего дня.'], JSON_UNESCAPED_UNICODE);
    } else {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Не удалось отправить заявку. Позвоните +7 (999) 454-73-00 или напишите @KipkaevRinat.'], JSON_UNESCAPED_UNICODE);
    }
    exit;
}

header('Location: ' . ($page ?: '/') . ($sent ? '?sent=1' : '?error=1'));
