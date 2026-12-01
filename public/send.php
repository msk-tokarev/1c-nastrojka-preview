<?php
// Приём заявок с форм сайта 1с-настройка.рф -> письмо на почту.
// Требования: хостинг с PHP 7.4+ и включённой функцией mail().
declare(strict_types=1);
ob_start(); // swallow any stray output (BOM, warnings) so JSON stays valid

const TO_EMAIL = '1sregion@mail.ru';
const SUBJECT_PREFIX = 'Заявка с сайта 1с-настройка.рф';
const MIN_INTERVAL_SEC = 30; // не чаще 1 заявки с одного IP за 30 секунд

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $code, bool $ok, string $message): void {
    while (ob_get_level() > 0) { ob_end_clean(); }
    header('Content-Type: application/json; charset=utf-8');
    http_response_code($code);
    echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, false, 'Метод не поддерживается.');
}

// Ловушка для ботов: поле скрыто от людей, боты его заполняют.
if (!empty($_POST['website'])) {
    respond(200, true, 'Заявка принята.');
}

$clean = static function (string $key, int $max): string {
    $v = isset($_POST[$key]) ? (string)$_POST[$key] : '';
    $v = trim(strip_tags($v));
    $v = str_replace(["\r", "\0"], '', $v);
    return mb_substr($v, 0, $max, 'UTF-8');
};

$name    = $clean('name', 100);
$phone   = $clean('phone', 40);
$company = $clean('company', 200);
$task    = $clean('task', 3000);
$page    = $clean('page', 300);

if ($name === '' || $phone === '') {
    respond(422, false, 'Укажите имя и телефон.');
}
if (!preg_match('/^[0-9+()\-\s]{6,}$/u', $phone)) {
    respond(422, false, 'Проверьте номер телефона.');
}
if (empty($_POST['consent'])) {
    respond(422, false, 'Нужно согласие на обработку персональных данных.');
}

// Ограничение частоты по IP
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$stamp = sys_get_temp_dir() . '/1c_form_' . md5($ip);
if (is_file($stamp) && (time() - (int)filemtime($stamp)) < MIN_INTERVAL_SEC) {
    respond(429, false, 'Слишком часто. Попробуйте через минуту или позвоните.');
}

$host = preg_replace('/[^a-z0-9.\-]/i', '', $_SERVER['HTTP_HOST'] ?? 'localhost');
$body = "Имя: {$name}\nТелефон: {$phone}\nКомпания / конфигурация: {$company}\n\nЗадача:\n{$task}\n\n"
      . "Страница: {$page}\nIP: {$ip}\nВремя (UTC): " . gmdate('Y-m-d H:i:s') . "\n";

$subject = '=?UTF-8?B?' . base64_encode(SUBJECT_PREFIX) . '?=';
$fromName = '=?UTF-8?B?' . base64_encode('Сайт 1с-настройка.рф') . '?=';

// Минимальный SMTP-клиент (SSL), без внешних библиотек. Нужен для Mail.ru.
function smtp_send(array $cfg, string $to, string $subject, string $fromName, string $body): bool {
    $fp = @stream_socket_client('ssl://' . $cfg['host'] . ':' . $cfg['port'], $errno, $errstr, 10);
    if (!$fp) return false;
    stream_set_timeout($fp, 10);
    $read = static function ($fp): string {
        $out = '';
        while (($line = fgets($fp, 515)) !== false) {
            $out .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') break;
        }
        return $out;
    };
    $cmd = static function ($fp, string $c, string $expect) use ($read): bool {
        fwrite($fp, $c . "\r\n");
        return strpos($read($fp), $expect) === 0;
    };
    if (strpos($read($fp), '220') !== 0) { fclose($fp); return false; }
    $ok = $cmd($fp, 'EHLO ' . ($_SERVER['HTTP_HOST'] ?? 'localhost'), '250')
       && $cmd($fp, 'AUTH LOGIN', '334')
       && $cmd($fp, base64_encode($cfg['user']), '334')
       && $cmd($fp, base64_encode($cfg['pass']), '235')
       && $cmd($fp, 'MAIL FROM:<' . $cfg['user'] . '>', '250')
       && $cmd($fp, 'RCPT TO:<' . $to . '>', '250')
       && $cmd($fp, 'DATA', '354');
    if (!$ok) { fclose($fp); return false; }
    $msg = "From: {$fromName} <{$cfg['user']}>\r\n"
         . "To: <{$to}>\r\n"
         . "Subject: {$subject}\r\n"
         . 'Date: ' . date('r') . "\r\n"
         . "MIME-Version: 1.0\r\n"
         . "Content-Type: text/plain; charset=UTF-8\r\n"
         . "Content-Transfer-Encoding: base64\r\n\r\n"
         . chunk_split(base64_encode($body));
    fwrite($fp, $msg . "\r\n.\r\n");
    $done = strpos($read($fp), '250') === 0;
    fwrite($fp, "QUIT\r\n");
    fclose($fp);
    return $done;
}

$cfg = is_file(__DIR__ . '/send-config.php') ? (include __DIR__ . '/send-config.php') : [];
if (is_array($cfg) && isset($cfg['pass'])) { $cfg['pass'] = preg_replace('/\s+/', '', (string)$cfg['pass']); }
if (is_array($cfg) && !empty($cfg['user']) && !empty($cfg['pass'])) {
    $sent = smtp_send($cfg, TO_EMAIL, $subject, $fromName, $body);
    if (!$sent) { error_log('send.php: SMTP failed (check app password / port 465 / smtp.mail.ru)'); }
} else {
    // Запасной вариант: встроенная функция mail() хостинга.
    $headers = [
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        "From: {$fromName} <no-reply@{$host}>",
    ];
    $sent = @mail(TO_EMAIL, $subject, $body, implode("\r\n", $headers));
}
if (!$sent) {
    respond(500, false, 'Не удалось отправить заявку. Позвоните или напишите в Telegram.');
}

@touch($stamp);
respond(200, true, 'Заявка принята.');
