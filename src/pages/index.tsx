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
    title: '高速下载',
    body: (
      <>
        <p>
          同一个文件会同时从 BT 节点、HTTP 镜像（主要是 BMCLAPI）和 Mojang
          官方源获取。SDK 内置自研的高线程调度引擎，使用 EWMA 速率估计、在途预算和动态 lane
          等成熟算法，把请求分给更快的来源。
        </p>
        <p>
          即使 BT 网络还没形成，速度通常也快于大多数下载器与启动器；节点多起来后，可以跑满带宽。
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
          从元数据生成服务 MagneticFlux 到客户端 SDK
          全链路开源，欢迎所有人贡献代码、建议与镜像。NodeStone 团队的元数据分发是一项纯公益免费服务。
        </p>
        <p>
          网络基于成熟、经过大规模验证的 BitTorrent
          协议，不要求公网 IP 或稳定服务器，下载时开着客户端就能参与上传。愿意提供专门的加速节点？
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
          节点、镜像与官方源共同供源，去中心化结构与多个镜像联合分发，极难出现单点故障。
        </p>
        <p>
          节点、服务端等相关代码全部开源，任何人都能自行部署。即使没有 NodeStone
          团队，网络也完全可以继续运行。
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
          元数据用 Ed25519（EdDSA）签名，文件按哈希核对，种子由 BitTorrent
          协议逐块校验。节点不可信，内容被动手脚或损坏也会被拦下。
        </p>
        <p>
          如果连 NodeStone 团队也不完全信任，可以开启额外元数据校验开关，让 SDK 用 Mojang /
          BMCLAPI 的版本元数据再做一次核对。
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
    body: '按文件地址在清单里查到目标哈希和所在的种子。',
  },
  {
    title: '下载',
    body: '同一个文件从其他玩家的节点、镜像站和官方源一起取，哪边快用哪边。',
  },
  {
    title: '核对',
    body: '每个文件按哈希核对，不对的不采用。没有节点时官方源照常可用。',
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
        <header className={styles.hero} data-ns-hero="">
          <div className={styles.heroGrid}>
            <div className={styles.heroName}>
              <h1 className={styles.title}>NodeStone</h1>
            </div>
            <p className={styles.context}>
              一套给 Minecraft 启动器用的分发方案。启动器读一份签名清单，再从其他玩家、镜像站或官方源取文件，逐项核对 SHA-256。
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

        <section id="start" className={clsx(styles.band, styles.start)}>
          <div className={styles.bandInner}>
            <Heading item="chest">你是哪一种</Heading>
            <div className={styles.audience}>
              <div className={styles.audienceItem}>
                <h3>
                  <ItemIcon item="pickaxe" className={styles.inlineIcon} />
                  用启动器玩游戏
                </h3>
                <p className={styles.audienceText}>
                  不用装别的软件。启动器支持 NodeStone 的话，选版本、点下载，和平时一样。启动器开着的时候，你下好的文件也会提供给其他玩家，上传可以在设置里关掉。
                </p>
                <Link className={clsx(styles.textLink, styles.linkWithIcon)} to="/docs/players">
                  <ItemIcon item="pickaxe" className={styles.linkIcon} />
                  玩家指南
                </Link>
              </div>
              <div className={styles.audienceItem}>
                <h3>
                  <ItemIcon item="anvil" className={styles.inlineIcon} />
                  给自己的启动器接入
                </h3>
                <p className={styles.audienceText}>
                  一个动态库加一份配置。配置里写清单地址和公钥，然后按文件地址请求文件。验签、缓存、下载调度和做种由 SDK 处理，有 Java 和 .NET 绑定。
                </p>
                <Link className={clsx(styles.textLink, styles.linkWithIcon)} to="/docs/sdk/integration">
                  <ItemIcon item="anvil" className={styles.linkIcon} />
                  接入步骤
                </Link>
              </div>
            </div>
          </div>
        </section>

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
            <Heading item="bookshelf">技术细节</Heading>
            <p className={styles.lead}>
              协议字段、接口定义和自建源的步骤都放在文档里，这里不展开。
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

        <section className={styles.band}>
          <div className={styles.bandInner}>
            <Heading item="chest">关于上传与合规</Heading>
            <p className={styles.note}>
              把 Mojang 的文件再分发给其他玩家，和 Mojang EULA 的条款有冲突。社区里的第三方镜像长期存在，但条款没有因此改变。是否开启上传、是否默认做种，由启动器作者和玩家自己决定。
            </p>
            <div className={styles.lastActions}>
              <Link className={styles.textLink} to="/docs/compass/changelog">协议变更日志</Link>
              <Link className={styles.textLink} to="/about">关于 NodeStone</Link>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
