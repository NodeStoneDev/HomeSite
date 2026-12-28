import {useEffect, useState, type ReactNode} from 'react';
import Layout from '@theme/Layout';
import styles from './status.module.css';

const SIGNATURES_URL = 'https://flux.nodest.one/public/v1/signatures?limit=30';
const MAX_NAMESPACES = 32;
const MAX_SIGNATURES = 30;
// 与 Worker 写入命名空间的规则一致；不含路径分隔符和百分号，可安全用于 URL 路径。
const NAMESPACE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const UTC_TIMESTAMP_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?Z$/;
const SHA256_PATTERN = /^[0-9a-fA-F]{64}$/;

type CompassItem =
  | {namespace: string; ok: true; revision: number; updatedAt: string}
  | {namespace: string; ok: false; revision: null; updatedAt: null};

type CompassData = {
  items: CompassItem[];
  fetchedAt: string;
};

type Signature = {
  id: number;
  signedAt: string | null;
  namespace: string | null;
  revision: number | null;
  protocol: string | null;
  generatedBy: string | null;
  generateDate: string | null;
  nsclSha256: string | null;
  success: boolean;
};

type LoadState<T> =
  | {status: 'loading'}
  | {status: 'success'; data: T}
  | {status: 'error'};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBoundedString(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

function isNamespace(value: unknown): value is string {
  return typeof value === 'string' && NAMESPACE_PATTERN.test(value);
}

function isNullableNamespace(value: unknown): value is string | null {
  return value === null || isNamespace(value);
}

function isUtcTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = UTC_TIMESTAMP_PATTERN.exec(value);
  if (!match) return false;

  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return false;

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

function isNullableUtcTimestamp(value: unknown): value is string | null {
  return value === null || isUtcTimestamp(value);
}

function isNullableBoundedString(value: unknown, maxLength: number): value is string | null {
  return value === null || isBoundedString(value, maxLength);
}

function isNullableRevision(value: unknown): value is number | null {
  return (
    value === null ||
    (typeof value === 'number' && Number.isSafeInteger(value) && value > 0)
  );
}

function isNullableSha256(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && SHA256_PATTERN.test(value));
}

function parseCompassPayload(value: unknown): CompassData | null {
  if (!isRecord(value) || !Array.isArray(value.items)) return null;
  if (value.items.length > MAX_NAMESPACES || !isUtcTimestamp(value.fetchedAt)) return null;

  const seen = new Set<string>();
  const items: CompassItem[] = [];
  for (const raw of value.items) {
    if (
      !isRecord(raw) ||
      !isNamespace(raw.namespace) ||
      seen.has(raw.namespace) ||
      typeof raw.ok !== 'boolean'
    ) {
      return null;
    }
    seen.add(raw.namespace);

    if (raw.ok) {
      if (
        typeof raw.revision !== 'number' ||
        !Number.isSafeInteger(raw.revision) ||
        raw.revision <= 0 ||
        !isUtcTimestamp(raw.updatedAt)
      ) {
        return null;
      }
      items.push({
        namespace: raw.namespace,
        ok: true,
        revision: raw.revision,
        updatedAt: raw.updatedAt,
      });
    } else {
      if (raw.revision !== null || raw.updatedAt !== null) return null;
      items.push({namespace: raw.namespace, ok: false, revision: null, updatedAt: null});
    }
  }

  items.sort((left, right) =>
    left.namespace < right.namespace ? -1 : left.namespace > right.namespace ? 1 : 0,
  );
  return {items, fetchedAt: value.fetchedAt};
}

function parseSignaturesPayload(value: unknown): Signature[] | null {
  if (!isRecord(value) || !Array.isArray(value.items)) return null;

  // 接口约定最多返回 30 条；超出部分不展示，已展示的每条都做完整校验。
  const rawItems = value.items.slice(0, MAX_SIGNATURES);
  const items: Signature[] = [];
  for (const raw of rawItems) {
    if (!isRecord(raw)) return null;
    const {
      id,
      signedAt,
      namespace,
      revision,
      protocol,
      generatedBy,
      generateDate,
      nsclSha256,
      success,
    } = raw;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 0) return null;
    // 公开记录允许任一字段显式为 null（未知），但缺失或类型错误仍然整表拒绝。
    if (!isNullableUtcTimestamp(signedAt)) return null;
    if (!isNullableNamespace(namespace)) return null;
    if (!isNullableRevision(revision)) return null;
    if (!isNullableBoundedString(protocol, 64) || !isNullableBoundedString(generatedBy, 256)) {
      return null;
    }
    if (!isNullableUtcTimestamp(generateDate)) return null;
    if (!isNullableSha256(nsclSha256)) return null;
    if (typeof success !== 'boolean') return null;

    items.push({
      id,
      signedAt,
      namespace,
      revision,
      protocol,
      generatedBy,
      generateDate,
      nsclSha256,
      success,
    });
  }
  return items;
}

function padNumber(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

function formatUtcTimestamp(value: string, includeMilliseconds = false): string {
  const date = new Date(value);
  const base = `${padNumber(date.getUTCFullYear(), 4)}-${padNumber(date.getUTCMonth() + 1)}-${padNumber(
    date.getUTCDate(),
  )} ${padNumber(date.getUTCHours())}:${padNumber(date.getUTCMinutes())}:${padNumber(
    date.getUTCSeconds(),
  )}`;
  if (!includeMilliseconds) return `${base} UTC`;
  return `${base}.${padNumber(date.getUTCMilliseconds(), 3)} UTC`;
}

async function loadCompass(signal: AbortSignal): Promise<CompassData> {
  const response = await fetch('/api/v1/compass', {signal, cache: 'no-store'});
  if (!response.ok) throw new Error('Compass status request failed');
  const data = parseCompassPayload(await response.json());
  if (!data) throw new Error('Invalid Compass status response');
  return data;
}

async function loadSignatures(signal: AbortSignal): Promise<Signature[]> {
  // 公开接口只接受简单跨域 GET，不添加自定义请求头。
  const response = await fetch(SIGNATURES_URL, {signal});
  if (!response.ok) throw new Error('Signature request failed');
  const data = parseSignaturesPayload(await response.json());
  if (!data) throw new Error('Invalid signature response');
  return data;
}

function useLoad<T>(load: (signal: AbortSignal) => Promise<T>): {
  state: LoadState<T>;
  reload: () => void;
} {
  const [state, setState] = useState<LoadState<T>>({status: 'loading'});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({status: 'success', data});
      },
      () => {
        if (!controller.signal.aborted) setState({status: 'error'});
      },
    );

    return () => controller.abort();
  }, [attempt, load]);

  const reload = (): void => {
    setState({status: 'loading'});
    setAttempt((value) => value + 1);
  };

  return {state, reload};
}

function RefreshButton({
  state,
  onClick,
  label,
}: {
  state: LoadState<unknown>;
  onClick: () => void;
  label: string;
}): ReactNode {
  const loading = state.status === 'loading';
  const action = loading ? '正在刷新' : state.status === 'error' ? '重试' : '刷新';
  return (
    <button
      type="button"
      className={styles.refreshButton}
      aria-label={`${action} ${label}`}
      onClick={onClick}
      disabled={loading}>
      {loading ? '刷新中…' : state.status === 'error' ? '重试' : '刷新'}
    </button>
  );
}

function StateMessage({alert = false, children}: {alert?: boolean; children: ReactNode}): ReactNode {
  return (
    <div className={styles.stateBox} role={alert ? 'alert' : 'status'}>
      <p className={styles.stateText}>{children}</p>
    </div>
  );
}

function UnknownValue({label}: {label: string}): ReactNode {
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className={styles.srOnly}>{label}</span>
    </>
  );
}

function CompassContent({state}: {state: LoadState<CompassData>}): ReactNode {
  if (state.status === 'loading') {
    return <StateMessage>正在读取…</StateMessage>;
  }
  if (state.status === 'error') {
    return <StateMessage alert>暂时无法获取 Compass 清单状态，请稍后重试。</StateMessage>;
  }
  if (state.data.items.length === 0) {
    return <StateMessage>暂无已发布的命名空间</StateMessage>;
  }

  return (
    <ul className={styles.namespaceList}>
      {state.data.items.map((item) => (
        <li key={item.namespace} className={styles.namespaceRow}>
          <span className={styles.namespaceHeading}>
            <code className={styles.namespaceName}>{item.namespace}</code>
            <span className={styles.namespaceDash} aria-hidden="true">
              —
            </span>
          </span>
          {item.ok ? (
            <time className={styles.namespaceTime} dateTime={item.updatedAt}>
              {formatUtcTimestamp(item.updatedAt)}
            </time>
          ) : (
            <span className={styles.namespaceUnavailable}>暂时无法获取</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function SignatureContent({state}: {state: LoadState<Signature[]>}): ReactNode {
  if (state.status === 'loading') {
    return <StateMessage>正在读取…</StateMessage>;
  }
  if (state.status === 'error') {
    return <StateMessage alert>暂时无法获取签名记录，请稍后重试。</StateMessage>;
  }
  if (state.data.length === 0) {
    return <StateMessage>暂无签名记录</StateMessage>;
  }

  return (
    <div className={styles.tableWrap} role="region" aria-label="最近 30 次签名记录" tabIndex={0}>
      <table className={styles.table}>
        <caption className={styles.srOnly}>最近 30 次签名记录</caption>
        <thead>
          <tr>
            <th scope="col">签名时间</th>
            <th scope="col">命名空间</th>
            <th scope="col">修订</th>
            <th scope="col">协议</th>
            <th scope="col">签名者</th>
            <th scope="col">清单 SHA-256</th>
          </tr>
        </thead>
        <tbody>
          {state.data.map((item, index) => (
            <tr key={`${item.id}-${index}`}>
              <td className={styles.timeCell}>
                {item.signedAt === null ? (
                  <UnknownValue label="签名时间未知" />
                ) : (
                  <time dateTime={item.signedAt}>{formatUtcTimestamp(item.signedAt, true)}</time>
                )}
                {!item.success && <span className={styles.failureBadge}>失败</span>}
              </td>
              <td>
                {item.namespace === null ? (
                  <UnknownValue label="命名空间未知" />
                ) : (
                  <code className={styles.monoCell}>{item.namespace}</code>
                )}
              </td>
              <td className={styles.numberCell}>
                {item.revision === null ? (
                  <UnknownValue label="修订未知" />
                ) : (
                  item.revision
                )}
              </td>
              <td>
                {item.protocol === null ? (
                  <UnknownValue label="协议未知" />
                ) : (
                  <code className={styles.monoCell}>{item.protocol}</code>
                )}
              </td>
              <td className={styles.signerCell}>
                {item.generatedBy === null ? (
                  <UnknownValue label="签名者未知" />
                ) : (
                  item.generatedBy
                )}
              </td>
              <td>
                {item.nsclSha256 === null ? (
                  <UnknownValue label="清单 SHA-256 未知" />
                ) : (
                  <code className={styles.shaCell} title={item.nsclSha256}>
                    {item.nsclSha256.slice(0, 16)}
                    <span className={styles.srOnly}>{`（完整值：${item.nsclSha256}）`}</span>
                  </code>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function StatusPage(): ReactNode {
  const compass = useLoad(loadCompass);
  const signatures = useLoad(loadSignatures);

  return (
    <Layout
      title="状态"
      description="查看各命名空间 Compass 清单的最新生成时间，以及最近 30 次签名记录。">
      <main className={styles.main}>
        <header className={styles.pageHeader}>
          <h1 className={styles.title}>状态</h1>
          <p className={styles.lead}>
            这里展示 Compass 清单的最近生成时间，以及最近 30 次签名记录。
          </p>
        </header>

        <div className={styles.panels}>
          <section
            className={styles.section}
            aria-labelledby="compass-status-title"
            aria-busy={compass.state.status === 'loading'}>
            <div className={styles.sectionHead}>
              <div className={styles.sectionTitleGroup}>
                <h2 id="compass-status-title" className={styles.h2}>
                  Compass 清单
                </h2>
                <p className={styles.sectionLead}>各命名空间最新清单的生成时间，均为 UTC。</p>
              </div>
              <RefreshButton state={compass.state} onClick={compass.reload} label="Compass 清单" />
            </div>
            <CompassContent state={compass.state} />
          </section>

          <section
            className={styles.section}
            aria-labelledby="signature-transparency-title"
            aria-busy={signatures.state.status === 'loading'}>
            <div className={styles.sectionHead}>
              <div className={styles.sectionTitleGroup}>
                <h2 id="signature-transparency-title" className={styles.h2}>
                  Signature Transparency
                </h2>
                <p className={styles.sectionLead}>最近 30 次签名</p>
              </div>
              <RefreshButton
                state={signatures.state}
                onClick={signatures.reload}
                label="Signature Transparency"
              />
            </div>
            <SignatureContent state={signatures.state} />
          </section>
        </div>
      </main>
    </Layout>
  );
}
