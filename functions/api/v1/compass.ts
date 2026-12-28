// 状态页的 Pages Function：GET /api/v1/compass，聚合 Compass 清单状态。
const NAMESPACES_URL = 'https://flux.nodest.one/public/v1/namespaces';
const COMPASS_BASE_URL = 'https://compass.nodest.one/v012/';
const REQUEST_TIMEOUT_MS = 5000;
const NAMESPACES_MAX_BYTES = 32 * 1024;
const MANIFEST_MAX_BYTES = 1024 * 1024;
const MAX_NAMESPACES = 32;
// 与 Worker 写入命名空间的规则一致；不含路径分隔符和百分号，可安全用于 URL 路径。
const NAMESPACE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const UTC_TIMESTAMP_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?Z$/;

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'x-content-type-options': 'nosniff',
};
const SUCCESS_CACHE_CONTROL = 'public, max-age=30, stale-while-revalidate=30';
const ERROR_CACHE_CONTROL = 'no-store';

export type NamespaceManifestStatus = {
  namespace: string;
  ok: boolean;
  revision: number | null;
  updatedAt: string | null;
};

export type StatusPayload = {
  items: NamespaceManifestStatus[];
  fetchedAt: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function jsonResponse(body: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...JSON_HEADERS,
      ...headers,
    },
  });
}

/** 校验 RFC3339 UTC 时间戳，要求真实存在且能 Date.parse。 */
export function isUtcTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = UTC_TIMESTAMP_PATTERN.exec(value);
  if (!match) return false;

  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return false;

  // Date.parse 会把 2 月 30 日这类日期顺延到次月，回读字段可将其拦下。
  const date = new Date(Math.floor(timestamp / 1000) * 1000);
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() + 1 === month &&
    date.getUTCDate() === day &&
    date.getUTCHours() === hour &&
    date.getUTCMinutes() === minute &&
    date.getUTCSeconds() === second
  );
}

/** 严格校验命名空间列表，返回去重后的数组；不合法时返回 null。 */
export function parseNamespacesPayload(value: unknown): string[] | null {
  if (!isRecord(value)) return null;
  const keys = Object.keys(value);
  if (keys.length !== 1 || keys[0] !== 'namespaces') return null;

  const namespaces = value.namespaces;
  if (!Array.isArray(namespaces) || namespaces.length > MAX_NAMESPACES) return null;

  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of namespaces) {
    if (typeof item !== 'string' || !NAMESPACE_PATTERN.test(item)) return null;
    if (seen.has(item)) continue;
    seen.add(item);
    result.push(item);
  }
  return result;
}

/** 从清单中只提取状态页需要的白名单字段；不合法时返回 null。 */
export function parseManifestSummary(
  value: unknown,
  expectedNamespace: string,
): {revision: number; updatedAt: string} | null {
  if (!isRecord(value)) return null;
  if (value.filetype !== 'nscl/v0.12') return null;
  if (value.namespace !== expectedNamespace) return null;

  const revision = value.revision;
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision <= 0) {
    return null;
  }
  if (!isUtcTimestamp(value.generateDate)) return null;

  return {revision, updatedAt: value.generateDate};
}

async function discardResponse(response: Response): Promise<void> {
  try {
    await response.body?.cancel();
  } catch {
    // 丢弃响应体失败不影响当前请求的最终结果。
  }
}

async function readLimitedBytes(response: Response, maxBytes: number): Promise<Uint8Array> {
  const contentLength = response.headers.get('content-length');
  if (contentLength !== null) {
    const declaredLength = Number(contentLength);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      await discardResponse(response);
      throw new Error('Upstream response is too large');
    }
  }
  if (!response.body) return new Uint8Array(0);

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // 超限后只需要确保流被取消，继续抛出统一错误。
        }
        throw new Error('Upstream response is too large');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

function parseJsonBytes(bytes: Uint8Array): unknown {
  const text = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
  return JSON.parse(text);
}

async function fetchJson<T>(
  url: string,
  maxBytes: number,
  parse: (value: unknown) => T | null,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
    });
    if (response.status !== 200) {
      await discardResponse(response);
      throw new Error('Upstream returned a non-200 status');
    }

    const value = parseJsonBytes(await readLimitedBytes(response, maxBytes));
    const parsed = parse(value);
    if (parsed === null) throw new Error('Upstream returned an invalid payload');
    return parsed;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchManifestStatus(namespace: string): Promise<NamespaceManifestStatus> {
  const url = `${COMPASS_BASE_URL}${encodeURIComponent(namespace)}/latest.json`;
  try {
    const manifest = await fetchJson(url, MANIFEST_MAX_BYTES, (value) =>
      parseManifestSummary(value, namespace),
    );
    return {
      namespace,
      ok: true,
      revision: manifest.revision,
      updatedAt: manifest.updatedAt,
    };
  } catch {
    return {
      namespace,
      ok: false,
      revision: null,
      updatedAt: null,
    };
  }
}

export const onRequest = async (context: {request: Request}): Promise<Response> => {
  const {request} = context;

  if (request.method !== 'GET') {
    return jsonResponse(
      {error: '仅支持 GET 请求'},
      405,
      {'cache-control': ERROR_CACHE_CONTROL, allow: 'GET'},
    );
  }

  // 这个接口不接受任何参数；? 后即使没有实际内容也按带 query 处理。
  if (request.url.includes('?') || new URL(request.url).search !== '') {
    return jsonResponse({error: '请求无效'}, 400, {'cache-control': ERROR_CACHE_CONTROL});
  }

  try {
    const namespaces = await fetchJson(NAMESPACES_URL, NAMESPACES_MAX_BYTES, parseNamespacesPayload);
    namespaces.sort();
    const items = await Promise.all(namespaces.map((namespace) => fetchManifestStatus(namespace)));
    const payload: StatusPayload = {
      items,
      fetchedAt: new Date().toISOString(),
    };
    return jsonResponse(payload, 200, {'cache-control': SUCCESS_CACHE_CONTROL});
  } catch {
    return jsonResponse({error: '暂时无法获取状态'}, 502, {'cache-control': ERROR_CACHE_CONTROL});
  }
};
