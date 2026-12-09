<?php
/**
 * Soukday Same-Origin Customer API Gateway
 *
 * Proxies /_s/* -> https://admin.soukday.ca/customer/* server-side so:
 * - Upstream API host and x-access-key are never shipped in browser bundles
 * - Auth tokens can ride inside an HttpOnly; Secure; SameSite=Lax cookie
 * - Secret keys are defense-in-depth stripped from JSON payloads
 */

declare(strict_types=1);

$rawPath = isset($_GET['p']) ? (string) $_GET['p'] : '';
$path = ltrim(trim($rawPath), '/');

if (
    $path === '' ||
    strpos($path, '..') !== false ||
    strpos($path, '://') !== false ||
    !preg_match('/^[a-zA-Z0-9_\/\.\-]+$/', $path)
) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['status' => 0, 'message' => 'Invalid API endpoint path']);
    exit;
}

$upstreamBase = rtrim(getenv('SOUKDAY_UPSTREAM_URL') ?: 'https://admin.soukday.ca/customer', '/');
$accessKey = getenv('SOUKDAY_ACCESS_KEY') ?: '903361';

$queryParams = $_GET;
unset($queryParams['p']);
$queryString = http_build_query($queryParams);
$targetUrl = $upstreamBase . '/' . $path . ($queryString !== '' ? '?' . $queryString : '');

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if (!in_array($method, ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], true)) {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['status' => 0, 'message' => 'Method not allowed']);
    exit;
}

if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Resolve incoming Authorization header safely across Apache / LiteSpeed / FastCGI
$incomingAuth = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
if ($incomingAuth === '' && function_exists('getallheaders')) {
    foreach (getallheaders() as $hName => $hVal) {
        if (strcasecmp((string) $hName, 'Authorization') === 0) {
            $incomingAuth = (string) $hVal;
            break;
        }
    }
}
if ($incomingAuth === '' && !empty($_COOKIE['sd_auth'])) {
    $incomingAuth = 'Bearer ' . (string) $_COOKIE['sd_auth'];
}

$forwardHeaders = [
    'x-access-key: ' . $accessKey,
    'X-Module-Id: ' . ($_SERVER['HTTP_X_MODULE_ID'] ?? '1'),
    'Accept: ' . ($_SERVER['HTTP_ACCEPT'] ?? 'application/json'),
];

if ($incomingAuth !== '') {
    $forwardHeaders[] = 'Authorization: ' . $incomingAuth;
}
if (!empty($_SERVER['HTTP_CONTENT_LANGUAGE'])) {
    $forwardHeaders[] = 'Content-Language: ' . $_SERVER['HTTP_CONTENT_LANGUAGE'];
}
if (!empty($_SERVER['HTTP_LANG'])) {
    $forwardHeaders[] = 'lang: ' . $_SERVER['HTTP_LANG'];
}
if (!empty($_SERVER['REMOTE_ADDR'])) {
    $forwardHeaders[] = 'X-Forwarded-For: ' . $_SERVER['REMOTE_ADDR'];
}

$ch = curl_init($targetUrl);
curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HEADER, true);
curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 5);
curl_setopt($ch, CURLOPT_TIMEOUT, 20);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 2);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, false);

$contentType = $_SERVER['CONTENT_TYPE'] ?? ($_SERVER['HTTP_CONTENT_TYPE'] ?? '');
if (in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
    if (stripos($contentType, 'multipart/form-data') !== false && (!empty($_POST) || !empty($_FILES))) {
        $postFields = [];
        $flattenPost = static function (array $data, string $prefix = '') use (&$flattenPost, &$postFields): void {
            foreach ($data as $k => $v) {
                $key = $prefix === '' ? (string) $k : $prefix . '[' . $k . ']';
                if (is_array($v)) {
                    $flattenPost($v, $key);
                } else {
                    $postFields[$key] = (string) $v;
                }
            }
        };
        $flattenPost($_POST);

        foreach ($_FILES as $field => $fileInfo) {
            if (!isset($fileInfo['tmp_name'])) {
                continue;
            }
            if (is_array($fileInfo['tmp_name'])) {
                foreach ($fileInfo['tmp_name'] as $idx => $tmp) {
                    if ($tmp !== '' && is_uploaded_file($tmp)) {
                        $postFields[$field . '[' . $idx . ']'] = new CURLFile(
                            $tmp,
                            $fileInfo['type'][$idx] ?? 'application/octet-stream',
                            $fileInfo['name'][$idx] ?? 'upload'
                        );
                    }
                }
            } elseif ($fileInfo['tmp_name'] !== '' && is_uploaded_file($fileInfo['tmp_name'])) {
                $postFields[$field] = new CURLFile(
                    $fileInfo['tmp_name'],
                    $fileInfo['type'] ?? 'application/octet-stream',
                    $fileInfo['name'] ?? 'upload'
                );
            }
        }
        curl_setopt($ch, CURLOPT_POSTFIELDS, $postFields);
    } else {
        $rawBody = file_get_contents('php://input');
        curl_setopt($ch, CURLOPT_POSTFIELDS, $rawBody !== false ? $rawBody : '');
        if ($contentType !== '') {
            $forwardHeaders[] = 'Content-Type: ' . $contentType;
        }
    }
}

curl_setopt($ch, CURLOPT_HTTPHEADER, $forwardHeaders);

$rawResponse = curl_exec($ch);
if ($rawResponse === false) {
    curl_close($ch);
    http_response_code(502);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['status' => 0, 'message' => 'Gateway unable to reach upstream service']);
    exit;
}

$httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
$headerSize = (int) curl_getinfo($ch, CURLINFO_HEADER_SIZE);
$upstreamContentType = (string) (curl_getinfo($ch, CURLINFO_CONTENT_TYPE) ?: 'application/json; charset=utf-8');
curl_close($ch);

$body = substr($rawResponse, $headerSize);
if ($body === false) {
    $body = '';
}

$cookieOptions = static function (int $expires): array {
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    return [
        'expires' => $expires,
        'path' => '/',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ];
};

if ($path === 'logout' || $httpCode === 401) {
    setcookie('sd_auth', '', $cookieOptions(time() - 3600));
}

$shouldInspectJson = stripos($upstreamContentType, 'json') !== false;
if ($shouldInspectJson && $body !== '') {
    $decoded = json_decode($body, true);
    if (is_array($decoded)) {
        $modified = false;

        $token = $decoded['data']['access_token'] ?? ($decoded['access_token'] ?? null);
        if (is_string($token) && $token !== '') {
            setcookie('sd_auth', $token, $cookieOptions(time() + 2592000));
        }

        $isSettingRoute = ($path === 'settings' || $path === 'payment_methods' || strpos($path, 'settings/') === 0);
        if ($isSettingRoute && isset($decoded['data'])) {
            $secretKeys = [
                'stripe_secret_key',
                'razorpay_secret_key',
                'paypal_secret',
                'text_gen_key',
                'paystack_secret_key',
                'cashfree_secret_key',
                'paytabs_secret_key',
                'midtrans_server_key',
                'phonepe_salt_key',
                'easypost_api_key',
            ];
            $stripSecrets = static function (&$arr) use (&$stripSecrets, $secretKeys): bool {
                $changed = false;
                if (!is_array($arr)) {
                    return false;
                }
                foreach ($secretKeys as $sk) {
                    if (array_key_exists($sk, $arr)) {
                        unset($arr[$sk]);
                        $changed = true;
                    }
                }
                foreach ($arr as &$val) {
                    if (is_array($val) && $stripSecrets($val)) {
                        $changed = true;
                    }
                }
                return $changed;
            };

            if (is_array($decoded['data'])) {
                $modified = $stripSecrets($decoded['data']);
            } elseif (is_string($decoded['data'])) {
                $rawB64 = base64_decode($decoded['data'], true);
                if ($rawB64 !== false) {
                    $inner = json_decode($rawB64, true);
                    if (is_array($inner) && $stripSecrets($inner)) {
                        $decoded['data'] = base64_encode((string) json_encode($inner));
                        $modified = true;
                    }
                }
            }
        }

        if ($modified) {
            $reencoded = json_encode($decoded);
            if ($reencoded !== false) {
                $body = $reencoded;
            }
        }
    }
}

http_response_code($httpCode > 0 ? $httpCode : 200);
header('Content-Type: ' . $upstreamContentType);
if ($path === 'settings' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    header('Cache-Control: public, max-age=60');
} else {
    header('Cache-Control: no-store, private');
}
echo $body;
