import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import NodestoneLogo from '@site/src/components/NodestoneLogo';
import ItemIcon, {type ItemName} from '@site/src/components/ItemIcon';
import styles from './index.module.css';

/** 专门加速节点的入口还没定，先指向 GitHub 组织，之后替换这里。 */
const ACCELERATE_LINK = 'https://github.com/NodeStoneDev';

type Feature = {
  item: ItemName;
  title: string;
  body: ReactNode;
};

const features: Feature[] = [
  {
    item: 'redstone',
    title: '多源下载',
    body: (
      <>
        <p>
          同一个文件同时从 BT 节点、HTTP 镜像（主要是 BMCLAPI）和 Mojang
          官方源取。SDK 自己决定每个请求走哪个来源，某个来源变慢就少分给它。
        </p>
        <p>
          没有 BT 节点时，镜像和官方源照样能把文件取完；节点多起来，能用的来源也就多。
          速度取决于网络、文件大小和当时的来源，下面的实测数据只代表一台机器上的一次运行。
        </p>
      </>
    ),
  },
  {
    item: 'bookshelf',
    title: '开放：全链路开源',
    body: (
      <>
        <p>
          从元数据服务 MagneticFlux 到客户端 SDK 都在 GitHub 上开源，代码、建议和镜像都欢迎。
          元数据分发由团队免费提供。
        </p>
        <p>
          网络跑在 BitTorrent 协议上，不需要公网 IP 或固定服务器。上传由启动器决定是否开启。
          想专门提供节点？
          <Link className={styles.textLink} to={ACCELERATE_LINK}>
            到 GitHub 找我们
          </Link>
          。
        </p>
      </>
    ),
  },
  {
    item: 'beacon',
    title: '稳定：去中心化',
    body: (
      <>
        <p>
          节点、镜像和官方源各自都能提供文件。其中一个暂时不可用，其他来源接着下。
        </p>
        <p>
          服务端和客户端代码都在 GitHub 上，可以自行部署。没有 NodeStone 团队，网络也能继续运转。
        </p>
      </>
    ),
  },
  {
    item: 'anvil',
    title: '安全：签名与校验',
    body: (
      <>
        <p>
          元数据用 Ed25519 签名，文件按哈希核对，种子按 BitTorrent 协议逐块校验。
          节点不可信，内容被改动或损坏会在校验时被拦下。
        </p>
        <p>
          不信任团队的话，可以打开额外元数据校验，让 SDK 再用 Mojang 或 BMCLAPI
          的版本元数据核对一遍。
        </p>
      </>
    ),
  },
];

const steps = [
  {
    title: '取清单',
    body: '启动器从 Compass 源取 latest.json，用内置公钥验签。',
  },
  {
    title: '找文件',
    body: '按文件地址在清单里查到哈希和所在的种子。',
  },
  {
    title: '下载',
    body: '同一个文件从其他玩家的节点、镜像站和官方源一起取。',
  },
  {
    title: '核对',
    body: '每个文件按哈希核对，不对的不采用。没有节点时官方源照常可用。',
  },
];

/** 2026-12-29 实测，原始数据和命令在仓库 benchmarks/2026-12-29。单位 MiB/s，每种配置两轮。 */
const MEASURE_SOURCE =
  'https://github.com/NodeStoneDev/HomeSite/tree/main/benchmarks/2026-12-29';

const MEASURE_MAX = 25;

const measureGroups = [
  {
    engine: '普通 HTTP',
    kind: 'plain',
    bars: [
      {threads: 32, best: 7.79, slow: 2.32},
      {threads: 64, best: 14.43, slow: 9.97},
    ],
  },
  {
    engine: 'NodeStone SDK',
    kind: 'sdk',
    bars: [
      {threads: 32, best: 22.97, slow: 19.42},
      {threads: 64, best: 24.25, slow: 23.51},
    ],
  },
];

const technicalLinks = [
  {to: '/docs/compass/protocol', text: 'Compass 协议规范', note: '清单格式、签名、种子与镜像的对应规则'},
  {to: '/docs/sdk/c-api', text: 'SDK C ABI 参考', note: '全部操作、参数、返回值和错误码'},
  {to: '/docs/compass/client', text: '客户端推荐实现', note: '缓存、回退和自愈的处理顺序'},
  {to: '/docs/providers', text: '自建 Compass 源', note: '用 MagneticFlux 生成并发布自己的清单'},
];

type HeadingProps = {
  item: ItemName;
  children: ReactNode;
};

function Heading({item, children}: HeadingProps): ReactNode {
  return (
    <h2 className={styles.heading}>
      <ItemIcon item={item} className={styles.headingIcon} />
      <span>{children}</span>
    </h2>
  );
}

export default function Home(): ReactNode {
  return (
    <Layout
      title="NodeStone | Minecraft 文件的多源下载 SDK"
      description="NodeStone 让 Minecraft 文件同时从玩家节点、镜像和官方源下载，逐个校验。玩家用支持的启动器即可；启动器作者接入 SDK。">
      <main>
        <header id="start" className={styles.hero} data-ns-hero="">
          <div className={styles.heroGrid}>
            <div className={styles.heroName}>
              <h1 className={styles.title}>NodeStone</h1>
            </div>
            <p className={styles.context}>
              高速、自由、去中心化的公益Minecraft资源分发引擎。
            </p>
            <div className={styles.actions}>
              <Link className="ts-button" to="/docs/players">
                <ItemIcon item="pickaxe" className={styles.buttonIcon} />
                玩家指南
              </Link>
              <Link className={`ts-button ${styles.secondaryButton}`} to="/docs/sdk">
                <ItemIcon item="anvil" className={styles.buttonIcon} />
                开发者指南
              </Link>
            </div>
            <div className={styles.work} aria-hidden="true">
              <NodestoneLogo
                layout="mark"
                title="NodeStone 徽标：磁石方块与 NodeStone 字标"
                className={styles.mark}
              />
            </div>
          </div>
        </header>

        <section className={clsx(styles.band, styles.bandAlt)}>
          <div className={styles.bandInner}>
            <Heading item="compass">为什么用 NodeStone</Heading>
            <div className={styles.features}>
              {features.map((f) => (
                <article key={f.title} className={styles.feature}>
                  <h3 className={styles.featureTitle}>
                    <ItemIcon item={f.item} className={styles.featureIcon} />
                    <span>{f.title}</span>
                  </h3>
                  <div className={styles.featureBody}>{f.body}</div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.band}>
          <div className={styles.bandInner}>
            <Heading item="elytra">一次下载是怎么进行的</Heading>
            <ol className={styles.flow}>
              {steps.map((step) => (
                <li key={step.title}>
                  <span className={styles.flowStep}>{step.title}</span>
                  <span>{step.body}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={clsx(styles.band, styles.bandAlt)}>
          <div className={styles.bandInner}>
            <Heading item="beacon">实测数据</Heading>
            <div className={styles.measure}>
              <figure className={styles.shot}>
                <img
                  src="/img/client/nodestone-tui.png"
                  alt="NodeStoneClient 0.5.3 的终端界面：左边是种子列表，右边是 minecraft-1.20-release 的文件列表，下面是消息区"
                  width={1000}
                  height={614}
                  loading="lazy"
                />
                <figcaption>
                  NodeStoneClient 0.5.3 的 <code>nodestone tui</code>，按回车加载
                  minecraft-1.20-release 的文件列表。
                </figcaption>
              </figure>
              <figure className={styles.chart}>
                <div
                  className={styles.chartRows}
                  role="img"
                  aria-label="64 MiB 样本的下载速率，单位 MiB/s：普通 HTTP 32 线程 7.79，64 线程 14.43；NodeStone SDK 32 线程 22.97，64 线程 24.25。">
                  {measureGroups.map((group) => (
                    <div key={group.engine} className={styles.chartGroup}>
                      {group.bars.map((bar) => (
                        <div key={bar.threads} className={styles.chartRow}>
                          <span className={styles.chartLabel}>
                            {group.engine}
                            <span className={styles.chartThreads}>{bar.threads} 线程</span>
                          </span>
                          <span className={styles.chartTrack}>
                            <span
                              className={styles.chartBar}
                              data-engine={group.kind}
                              style={{width: `${(bar.best / MEASURE_MAX) * 100}%`}}
                            />
                            <span
                              className={styles.chartRange}
                              style={{
                                left: `${(bar.slow / MEASURE_MAX) * 100}%`,
                                width: `${((bar.best - bar.slow) / MEASURE_MAX) * 100}%`,
                              }}
                            />
                          </span>
                          <span className={styles.chartValue}>{bar.best.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                  <div className={styles.chartAxis} aria-hidden="true">
                    <span />
                    <span className={styles.chartTicks}>
                      {[0, 5, 10, 15, 20, 25].map((tick) => (
                        <span key={tick}>{tick}</span>
                      ))}
                    </span>
                    <span className={styles.chartUnit}>MiB/s</span>
                  </div>
                </div>
                <figcaption className={styles.chartCaption}>
                  64 MiB 样本（minecraft-1.20-release，81 个文件），2026-12-29，中国电信宽带直连官方源，
                  NodeStoneClient 0.5.3。柱长取两轮里较快的一轮，细线标出两轮的范围；同一配置两轮之间最多差到
                  3.4 倍，只适合同批比较。另跑一次完整下载（948.9 MiB，4143 个文件）：25.1 秒，0
                  失败。原始数据和命令在
                  <Link className={styles.textLink} to={MEASURE_SOURCE}>
                    GitHub
                  </Link>
                  。
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section className={styles.band}>
          <div className={styles.bandInner}>
            <Heading item="bookshelf">技术细节</Heading>
            <p className={styles.lead}>
              协议字段、接口定义和自建源的步骤都在文档里。
            </p>
            <ul className={styles.docLinks}>
              {technicalLinks.map((l) => (
                <li key={l.to}>
                  <Link className={styles.textLink} to={l.to}>{l.text}</Link>
                  <span className={styles.docNote}>{l.note}</span>
                </li>
              ))}
            </ul>
            <div className={styles.lastActions}>
              <Link className={styles.textLink} to="/docs/intro">浏览全部文档</Link>
              <Link className={styles.textLink} to="/docs/faq">常见问题</Link>
            </div>
          </div>
        </section>

        <section className={clsx(styles.band, styles.bandAlt)}>
          <div className={styles.bandInner}>
            <Heading item="chest">关于上传与合规</Heading>
            <p className={styles.note}>
              把 Mojang 的文件再分发给其他玩家，和 Mojang EULA 的条款有冲突。社区里的第三方镜像长期存在，但条款没有因此改变。是否开启上传、是否默认做种，由启动器作者和玩家自己决定。
            </p>
            <div className={styles.lastActions}>
              <Link className={styles.textLink} to="/partner">合作伙伴计划</Link>
              <Link className={styles.textLink} to="/docs/compass/changelog">协议变更日志</Link>
              <Link className={styles.textLink} to="/about">关于 NodeStone</Link>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
