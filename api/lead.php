<?php
declare(strict_types=1);

header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate');

$isAjax = !empty($_SERVER['HTTP_X_REQUESTED_WITH'])
    && strtolower((string)$_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest';

function respondJson(int $status, array $payload): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function respondRedirectOrJson(bool $isAjax, int $status, array $payload, string $page, string $query): never
{
    if ($isAjax || (isset($_SERVER['HTTP_ACCEPT']) && str_contains((string)$_SERVER['HTTP_ACCEPT'], 'application/json'))) {
        respondJson($status, $payload);
    }
    $safePage = ($page !== '' && str_starts_with($page, '/') && !str_starts_with($page, '//')) ? $page : '/';
    header('Location: ' . $safePage . $query, true, 303);
    exit;
}

function utf8Len(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s);
}

function utf8Sub(string $s, int $max): string
{
    if (function_exists('mb_substr')) {
        return mb_substr($s, 0, $max, 'UTF-8');
    }
    return substr($s, 0, $max);
}

function stripCrLf(string $s): string
{
    return str_replace(["\r", "\n", "\0"], ' ', $s);
}

function normalizeHost(?string $raw): string
{
    if ($raw === null || $raw === '') {
        return '';
    }
    $host = strtolower(trim($raw));
    if (str_contains($host, '://')) {
        $parsed = parse_url($host, PHP_URL_HOST);
        $host = is_string($parsed) ? strtolower($parsed) : '';
    } else {
        $host = explode(':', $host)[0];
    }
    if (str_starts_with($host, 'www.')) {
        $host = substr($host, 4);
    }
    return $host;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    respondJson(405, ['ok' => false, 'error' => 'Method Not Allowed']);
}

$httpHost = normalizeHost((string)($_SERVER['HTTP_HOST'] ?? ''));
$allowedHosts = array_values(array_filter([
    $httpHost,
    'xn--1--8kca8bgsjrgdm.xn--p1ai',
    'xn--1--8kcl0axamikcgko.xn--p1ai',
    '1с-настройка.рф',
    '1с-программист.рф',
]));

$originHost = normalizeHost($_SERVER['HTTP_ORIGIN'] ?? null);
$refererHost = normalizeHost($_SERVER['HTTP_REFERER'] ?? null);
if ($originHost !== '' && !in_array($originHost, $allowedHosts, true)) {
    respondJson(403, ['ok' => false, 'error' => 'Запрос с постороннего источника отклонён.']);
}
if ($originHost === '' && $refererHost !== '' && !in_array($refererHost, $allowedHosts, true)) {
    respondJson(403, ['ok' => false, 'error' => 'Запрос с постороннего источника отклонён.']);
}
$wantsJson = $isAjax || (isset($_SERVER['HTTP_ACCEPT']) && str_contains((string)$_SERVER['HTTP_ACCEPT'], 'application/json'));
if ($wantsJson && $originHost === '' && $refererHost === '') {
    respondJson(403, ['ok' => false, 'error' => 'Запрос без источника отклонён.']);
}

$envDir = getenv('LEAD_PRIVATE_DIR');
if (is_string($envDir) && $envDir !== '') {
    $privateDir = rtrim($envDir, "/\\");
} elseif (str_contains($httpHost, 'xn--1--8kca8bgsjrgdm') || str_contains(__DIR__, 'xn--1--8kca8bgsjrgdm')) {
    $privateDir = '/var/www/karandash/data/privat/1c-nastroyka';
} else {
    $privateDir = '/var/www/karandash/data/privat/1c-programmist';
}

$config = [
    'smtp_host'   => 'smtp.mail.ru',
    'smtp_port'   => 465,
    'smtp_secure' => 'ssl',
    'smtp_user'   => '1sregion@mail.ru',
    'smtp_pass'   => '',
    'mail_from'   => '1sregion@mail.ru',
    'mail_to'     => '1sregion@mail.ru',
];

$configFile = $privateDir . '/lead-config.php';
if (is_file($configFile) && is_readable($configFile)) {
    $loaded = require $configFile;
    if (is_array($loaded)) {
        $config = array_merge($config, $loaded);
    }
}

$envMap = [
    'SMTP_HOST'   => 'smtp_host',
    'SMTP_PORT'   => 'smtp_port',
    'SMTP_SECURE' => 'smtp_secure',
    'SMTP_USER'   => 'smtp_user',
    'SMTP_PASS'   => 'smtp_pass',
    'MAIL_FROM'   => 'mail_from',
    'MAIL_TO'     => 'mail_to',
];
foreach ($envMap as $envKey => $cfgKey) {
    $val = getenv($envKey);
    if (is_string($val) && $val !== '') {
        $config[$cfgKey] = ($cfgKey === 'smtp_port') ? (int)$val : $val;
    }
}

$page = utf8Sub(stripCrLf(trim((string)($_POST['page'] ?? '/'))), 120);
if ($page === '' || !str_starts_with($page, '/') || str_starts_with($page, '//')) {
    $page = '/';
}

// 1. Honeypot check
$honeypot = trim((string)($_POST['website'] ?? ''));
if ($honeypot !== '') {
    respondRedirectOrJson($isAjax, 200, ['ok' => true, 'message' => 'Заявка принята.'], $page, '?sent=1');
}

// 2. Time-trap anti-spam (>= 3s and <= 24h between form render and submit)
$renderedAtRaw = trim((string)($_POST['form_rendered_at'] ?? ''));
if ($wantsJson && ($renderedAtRaw === '' || !ctype_digit($renderedAtRaw))) {
    respondRedirectOrJson(
        $isAjax,
        400,
        ['ok' => false, 'error' => 'Обновите страницу и отправьте форму повторно.'],
        $page,
        '?error=1'
    );
}
if ($renderedAtRaw !== '' && ctype_digit($renderedAtRaw)) {
    $nowMs = (int)round(microtime(true) * 1000);
    $elapsedMs = $nowMs - (int)$renderedAtRaw;
    if ($elapsedMs < 3000 || $elapsedMs > 86400000) {
        respondRedirectOrJson(
            $isAjax,
            400,
            ['ok' => false, 'error' => 'Слишком быстрая или устаревшая отправка формы. Обновите страницу и повторите.'],
            $page,
            '?error=1'
        );
    }
}

// 3. Per-IP rate limit (max 3 requests per 600s and max 10 per 86400s)
$clientIp = stripCrLf(trim((string)($_SERVER['REMOTE_ADDR'] ?? 'unknown')));
$rateFile = (is_dir($privateDir) && is_writable($privateDir))
    ? ($privateDir . '/ratelimit.json')
    : (sys_get_temp_dir() . '/lead_ratelimit_' . md5(__DIR__) . '.json');

$rateExceeded = false;
$rfh = @fopen($rateFile, 'c+');
if ($rfh !== false) {
    if (flock($rfh, LOCK_EX)) {
        $rawRate = stream_get_contents($rfh);
        $rateData = ($rawRate !== false && $rawRate !== '') ? json_decode($rawRate, true) : [];
        if (!is_array($rateData)) {
            $rateData = [];
        }
        $now = time();
        $cutoffDay = $now - 86400;
        $cutoffShort = $now - 600;
        foreach ($rateData as $k => $hits) {
            if (!is_array($hits)) {
                unset($rateData[$k]);
                continue;
            }
            $filtered = array_values(array_filter($hits, static fn($ts): bool => is_int($ts) && $ts >= $cutoffDay));
            if ($filtered === []) {
                unset($rateData[$k]);
            } else {
                $rateData[$k] = $filtered;
            }
        }
        $ipKey = hash('sha256', $clientIp);
        $ipHits = $rateData[$ipKey] ?? [];
        $shortHits = array_filter($ipHits, static fn($ts): bool => is_int($ts) && $ts >= $cutoffShort);
        if (count($shortHits) >= 3 || count($ipHits) >= 10) {
            $rateExceeded = true;
        } else {
            $ipHits[] = $now;
            $rateData[$ipKey] = $ipHits;
        }
        ftruncate($rfh, 0);
        rewind($rfh);
        fwrite($rfh, (string)json_encode($rateData));
        fflush($rfh);
        flock($rfh, LOCK_UN);
    }
    fclose($rfh);
}

if ($rateExceeded) {
    respondRedirectOrJson(
        $isAjax,
        429,
        ['ok' => false, 'error' => 'Слишком много отправок подряд. Подождите 10 минут или позвоните +7 (999) 454-73-00.'],
        $page,
        '?error=1'
    );
}

// 4. 152-FZ strict input & consent validation
$name = utf8Sub(stripCrLf(trim((string)($_POST['name'] ?? ''))), 80);
$contactRaw = utf8Sub(stripCrLf(trim((string)($_POST['contact'] ?? ''))), 120);
$phone = utf8Sub(stripCrLf(trim((string)($_POST['phone'] ?? ''))), 64);
$email = utf8Sub(stripCrLf(trim((string)($_POST['email'] ?? ''))), 120);
$company = utf8Sub(stripCrLf(trim((string)($_POST['company'] ?? ''))), 160);
$contact = $contactRaw !== '' ? $contactRaw : ($phone !== '' ? $phone : $email);
$task = utf8Sub(trim((string)($_POST['task'] ?? '')), 2000);
$consentRaw = strtolower(trim((string)($_POST['consent'] ?? '')));
$consent = in_array($consentRaw, ['1', 'on', 'true', 'yes'], true);
$defaultSiteId = (str_contains($httpHost, 'xn--1--8kca8bgsjrgdm') || str_contains(__DIR__, 'xn--1--8kca8bgsjrgdm'))
    ? '1c-nastroyka-rf'
    : '1c-programmist-rf';
$siteIdRaw = utf8Sub(stripCrLf(trim((string)($_POST['site_id'] ?? ''))), 64);
$siteId = $siteIdRaw !== '' ? $siteIdRaw : $defaultSiteId;
$consentVersion = utf8Sub(stripCrLf(trim((string)($_POST['consent_version'] ?? '2026-12-07'))), 32);
$consentUrl = utf8Sub(stripCrLf(trim((string)($_POST['consent_url'] ?? '/soglasie-na-obrabotku-pdn/'))), 160);
$policyUrl = utf8Sub(stripCrLf(trim((string)($_POST['policy_url'] ?? '/politika-konfidencialnosti/'))), 160);

if (!$consent) {
    respondRedirectOrJson(
        $isAjax,
        400,
        ['ok' => false, 'error' => 'Отметьте согласие на обработку персональных данных по 152-ФЗ.'],
        $page,
        '?error=1'
    );
}

if (utf8Len($name) < 2) {
    respondRedirectOrJson(
        $isAjax,
        400,
        ['ok' => false, 'error' => 'Укажите, как к вам обратиться (минимум 2 символа).'],
        $page,
        '?error=1'
    );
}

$digits = preg_replace('/\D+/', '', $contact) ?? '';
$looksLikePhone = strlen($digits) >= 7 && !preg_match('/^(\d)\1{6,}$/', $digits);
$looksLikeEmail = (bool)preg_match('/[^\s@]+@[^\s@]+\.[^\s@]{2,}/u', $contact);

if (utf8Len($contact) < 5 || (!$looksLikePhone && !$looksLikeEmail)) {
    respondRedirectOrJson(
        $isAjax,
        400,
        ['ok' => false, 'error' => 'Укажите корректный телефон или email для ответа.'],
        $page,
        '?error=1'
    );
}

// 4b. Content anti-spam filter (silent OK for obvious bots)
$combinedText = $name . "\n" . $company . "\n" . $task;
$urlCountInTask = preg_match_all('#https?://|www\.#i', $task);
$hasSpamMarkup = (bool)preg_match('#<\s*a\s|href\s*=|<\s*script|\[url\s*=|\[link\s*=#i', $combinedText);
$hasUrlInNameOrCompany = (bool)preg_match('#https?://|www\.#i', $name . ' ' . $company);
$hasSpamKeywords = (bool)preg_match('#\b(casino|viagra|cialis|porn|sex\s+dating|crypto\s*bonus|bitcoin\s*profit|loan\s+offer|seo\s+backlink|раскрутка\s+сайта|база\s+email|продвижение\s+в\s+топ)\b#iu', $combinedText);
if ($hasSpamMarkup || $hasUrlInNameOrCompany || ($urlCountInTask !== false && $urlCountInTask >= 2) || $hasSpamKeywords) {
    respondRedirectOrJson($isAjax, 200, ['ok' => true, 'message' => 'Заявка принята.'], $page, '?sent=1');
}

// 5. Record 152-FZ consent & lead journal outside web root
$leadId = bin2hex(random_bytes(8));
$utcNow = gmdate('Y-m-d\TH:i:s\Z');
$omskDt = new DateTimeImmutable('now', new DateTimeZone('Asia/Omsk'));
$omskNow = $omskDt->format('Y-m-d H:i:s P');
$userAgent = utf8Sub(stripCrLf((string)($_SERVER['HTTP_USER_AGENT'] ?? '')), 255);

$journalRecord = [
    'lead_id'         => $leadId,
    'timestamp_utc'   => $utcNow,
    'timestamp_omsk'  => $omskNow,
    'host'            => $httpHost,
    'site_id'         => $siteId,
    'page'            => $page,
    'consent'         => true,
    'consent_version' => $consentVersion !== '' ? $consentVersion : '2026-12-07',
    'consent_url'     => $consentUrl,
    'policy_url'      => $policyUrl,
    'ip'              => $clientIp,
    'user_agent'      => $userAgent,
    'name'            => $name,
    'contact'         => $contact,
    'company'         => $company,
    'task'            => $task,
];
if ($email !== '') {
    $journalRecord['email'] = $email;
}

$journalWritten = false;
if (is_dir($privateDir) && is_writable($privateDir)) {
    $journalLine = json_encode($journalRecord, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n";
    $journalWritten = @file_put_contents($privateDir . '/consents.jsonl', $journalLine, FILE_APPEND | LOCK_EX) !== false;
}

// 6. Dependency-free SMTP client (SSL / STARTTLS)
function smtpReadResponse($fp): array
{
    $code = 0;
    $lines = [];
    while (($line = fgets($fp, 4096)) !== false) {
        $lines[] = rtrim($line, "\r\n");
        if (strlen($line) >= 4 && ctype_digit(substr($line, 0, 3))) {
            $code = (int)substr($line, 0, 3);
            if ($line[3] === ' ') {
                break;
            }
        }
    }
    return [$code, implode("\n", $lines)];
}

function smtpCommand($fp, string $cmd, array $expectedCodes, string &$errorOut): bool
{
    if (@fwrite($fp, $cmd . "\r\n") === false) {
        $errorOut = 'SMTP write failed on command: ' . strtok($cmd, ' ');
        return false;
    }
    [$code, $resp] = smtpReadResponse($fp);
    if (!in_array($code, $expectedCodes, true)) {
        $errorOut = "SMTP unexpected response ({$code}): {$resp}";
        return false;
    }
    return true;
}

function sendSmtpMail(array $cfg, string $subject, string $body, ?string $replyTo, string &$errorOut): bool
{
    $host = (string)($cfg['smtp_host'] ?? '');
    $port = (int)($cfg['smtp_port'] ?? 465);
    $secure = strtolower((string)($cfg['smtp_secure'] ?? 'ssl'));
    $user = (string)($cfg['smtp_user'] ?? '');
    $pass = (string)($cfg['smtp_pass'] ?? '');
    $from = stripCrLf((string)($cfg['mail_from'] ?? $user));
    $to = stripCrLf((string)($cfg['mail_to'] ?? $from));

    if ($host === '' || $port <= 0 || $user === '' || $pass === '' || $from === '' || $to === '') {
        $errorOut = 'SMTP configuration is incomplete (missing credentials or address).';
        return false;
    }

    $transport = ($secure === 'ssl') ? "ssl://{$host}:{$port}" : "tcp://{$host}:{$port}";
    $ctx = stream_context_create([
        'ssl' => [
            'verify_peer'      => true,
            'verify_peer_name' => true,
            'SNI_enabled'      => true,
            'peer_name'        => $host,
        ],
    ]);

    $errno = 0;
    $errstr = '';
    $fp = @stream_socket_client($transport, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $ctx);
    if ($fp === false) {
        $errorOut = "SMTP connect failed ({$errno}): {$errstr}";
        return false;
    }
    stream_set_timeout($fp, 15);

    [$greetCode, $greetResp] = smtpReadResponse($fp);
    if ($greetCode !== 220) {
        $errorOut = "SMTP greeting failed ({$greetCode}): {$greetResp}";
        fclose($fp);
        return false;
    }

    $ehloHost = preg_replace('/[^a-zA-Z0-9.-]/', '', (string)($_SERVER['HTTP_HOST'] ?? 'localhost')) ?: 'localhost';
    if (!smtpCommand($fp, "EHLO {$ehloHost}", [250], $errorOut)) {
        fclose($fp);
        return false;
    }

    if ($secure === 'tls') {
        if (!smtpCommand($fp, 'STARTTLS', [220], $errorOut)) {
            fclose($fp);
            return false;
        }
        $cryptoOk = @stream_socket_enable_crypto(
            $fp,
            true,
            STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT
        );
        if ($cryptoOk !== true) {
            $errorOut = 'SMTP STARTTLS negotiation failed.';
            fclose($fp);
            return false;
        }
        if (!smtpCommand($fp, "EHLO {$ehloHost}", [250], $errorOut)) {
            fclose($fp);
            return false;
        }
    }

    if (!smtpCommand($fp, 'AUTH LOGIN', [334], $errorOut)) {
        fclose($fp);
        return false;
    }
    if (!smtpCommand($fp, base64_encode($user), [334], $errorOut)) {
        fclose($fp);
        return false;
    }
    if (!smtpCommand($fp, base64_encode($pass), [235], $errorOut)) {
        fclose($fp);
        return false;
    }

    if (!smtpCommand($fp, "MAIL FROM:<{$from}>", [250], $errorOut)) {
        fclose($fp);
        return false;
    }
    if (!smtpCommand($fp, "RCPT TO:<{$to}>", [250, 251], $errorOut)) {
        fclose($fp);
        return false;
    }
    if (!smtpCommand($fp, 'DATA', [354], $errorOut)) {
        fclose($fp);
        return false;
    }

    $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $msgIdHost = $ehloHost !== '' ? $ehloHost : 'localhost';
    $headers = [
        'Date: ' . gmdate('r'),
        'Message-ID: <' . bin2hex(random_bytes(8)) . '@' . $msgIdHost . '>',
        "From: {$from}",
        "To: {$to}",
        "Subject: {$encodedSubject}",
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
    ];
    if ($replyTo !== null && $replyTo !== '') {
        $headers[] = 'Reply-To: ' . stripCrLf($replyTo);
    }

    $encodedBody = rtrim(chunk_split(base64_encode($body), 76, "\r\n"), "\r\n");
    $message = implode("\r\n", $headers) . "\r\n\r\n" . $encodedBody;
    // RFC 5321 dot-stuffing
    $message = preg_replace('/^\./m', '..', $message) ?? $message;

    if (@fwrite($fp, $message . "\r\n.\r\n") === false) {
        $errorOut = 'SMTP DATA write failed.';
        fclose($fp);
        return false;
    }
    [$dataCode, $dataResp] = smtpReadResponse($fp);
    if ($dataCode !== 250) {
        $errorOut = "SMTP DATA rejected ({$dataCode}): {$dataResp}";
        fclose($fp);
        return false;
    }

    @fwrite($fp, "QUIT\r\n");
    fclose($fp);
    return true;
}

$displayHost = str_contains($httpHost, 'xn--1--8kca8bgsjrgdm') ? '1с-настройка.рф' : '1с-программист.рф';
$subject = "Заявка #{$leadId} с сайта {$displayHost} ({$page})";
$body = "Новая заявка с сайта {$displayHost}\n"
    . "ID заявки: {$leadId}\n"
    . "Время (Омск): {$omskNow}\n"
    . "Страница: {$page}\n"
    . "Согласие 152-ФЗ: да (версия {$consentVersion})\n"
    . "Журнал согласий: " . ($journalWritten ? 'записан' : 'директория недоступна для записи') . "\n"
    . "----------------------------------------\n"
    . "Обращение: " . ($name !== '' ? $name : 'Не указано') . "\n"
    . "Контакт: {$contact}\n"
    . ($company !== '' ? "Компания / конфигурация 1С: {$company}\n" : '')
    . "Задача / конфигурация:\n" . ($task !== '' ? $task : 'Не указано') . "\n";

$replyTo = null;
if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $replyTo = $email;
} elseif (filter_var($contact, FILTER_VALIDATE_EMAIL)) {
    $replyTo = $contact;
}
$smtpError = '';
$sent = sendSmtpMail($config, $subject, $body, $replyTo, $smtpError);

if (!$sent) {
    if (is_dir($privateDir) && is_writable($privateDir)) {
        $errLine = '[' . $omskNow . '] lead=' . $leadId . ' err=' . stripCrLf($smtpError) . "\n";
        @file_put_contents($privateDir . '/mail-errors.log', $errLine, FILE_APPEND | LOCK_EX);
    }
    respondRedirectOrJson(
        $isAjax,
        500,
        [
            'ok'    => false,
            'error' => 'Не удалось отправить заявку по почте. Позвоните +7 (999) 454-73-00 или напишите на 1sregion@mail.ru.',
        ],
        $page,
        '?error=1'
    );
}

respondRedirectOrJson(
    $isAjax,
    200,
    [
        'ok'      => true,
        'lead_id' => $leadId,
        'message' => 'Заявка отправлена. Отвечу в течение рабочего дня (Пн–Пт, 9:00–19:00, Омск).',
    ],
    $page,
    '?sent=1'
);
