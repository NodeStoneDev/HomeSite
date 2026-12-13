import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import NodestoneLogo from '@site/src/components/NodestoneLogo';
import styles from './index.module.css';

type Feature = {
  title: string;
  body: string;
  to: string;
  cta: string;
};

const features: Feature[] = [
  {
    title: '兜底回退 只快不慢',
    body: 'BT 与 HTTP 多源并发下载。BT 下载失败时自动回退到 Mojang 官方源 + BMCLAPI 双源并发，这样速率只会比纯 HTTP 方式快。',
    to: '/docs/architecture',
    cta: '总体架构',
  },
  {
    title: '去中心化 支持自建',
    body: '元数据生成服务 MagneticFlux 也开源，完全可以自己部署一套，即使 Nodestone 官方没了也可以提供下载索引。',
    to: '/docs/guides/self-hosted-mirror',
    cta: '自建镜像源',
  },
  {
    title: '校验到位 防投毒',
    body: '节点不可信也能用：元数据有 EdDSA（minisign）签名，BT 自带分块校验，还可以开启强制额外 MOJANG / BMCLAPI 文件校验。',
    to: '/docs/compass/protocol',
    cta: '看协议规范',
  },
  {
    title: '低门槛 纯公益',
    body: '元数据分发是完全公益的服务，普通玩家最好的支持方式就是做种。不要求公网 IP 或稳定服务器，启动器开着就能参与做种。',
    to: '/news/nodestone-for-players',
    cta: '玩家版介绍',
  },
];

const layers = [
  {
    tag: 'Compass',
    title: '元数据源',
    body: '官方基于协议维护的元数据源，提供全版本 Minecraft 的下载索引。',
    to: '/docs/compass/overview',
  },
  {
    tag: 'NCP',
    title: '开放协议',
    body: 'NodeStone Compass Protocol 是对于清单格式、NSFID 文件标识、种子打包规范与校验规则的公开约定。',
    to: '/docs/compass/protocol',
  },
  {
    tag: 'SDK',
    title: 'NodeStone SDK',
    body: '提供给启动器开发者的 SDK，批量下载、校验、做种、配置等功能都封装好了，开箱即用。',
    to: '/docs/compass/client',
  },
];

const steps = [
  {
    title: '拉取并校验索引',
    body: '从官方源或任意镜像源拿到元数据索引，校验签名与 revision 后写入本地 NSCI 缓存。',
  },
  {
    title: '组建 Swarm',
    body: '客户端按索引挂载 BitTorrent v2 种子，通过 Tracker / DHT 找到其他节点，下载的人越多，下载速度越快。',
  },
  {
    title: '多源并发下载',
    body: 'BitTorrent 分块下载并逐块校验；下载缓慢或 Peer 无此文件时回退 Mojang 官方源 + BMCLAPI，保证速度下限。',
  },
];

const stats = [
  {value: '≈100 KB', label: '元数据索引大小'},
  {value: 'BitTorrent v2', label: '传输协议'},
  {value: 'EdDSA', label: '元数据签名'},
  {value: 'Apache-2.0', label: '开源许可'},
];

function FeatureCard({feature}: {feature: Feature}): ReactNode {
  return (
    <div className={styles.card}>
      <h3 className={styles.cardTitle}>{feature.title}</h3>
      <p className={styles.cardBody}>{feature.body}</p>
      <Link className={styles.cardLink} to={feature.to}>
        {feature.cta} →
      </Link>
    </div>
  );
}

export default function Home(): ReactNode {
  return (
    <Layout
      title="主页 | NodeStone"
      description="NodeStone 是一个基于签名索引与 BitTorrent 的去中心化 Minecraft 分发网络：元数据只有约 100 KB，客户端据此组建 Swarm，并在节点不足时自动回退 Mojang 官方源 + BMCLAPI。">
      <header className={styles.hero} data-ns-hero="">
        <div className={styles.heroInner}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>
              <span className={styles.dot} />
              Apache-2.0 license
            </p>
            <h1 className={styles.title}>
              基于<span className={styles.accent}>去中心化</span>分发的
              <br /> Minecraft 下载网络
            </h1>
            <p className={styles.subtitle}>
              启动器只需约 100 KB 的签名元数据索引，就能组建
              BitTorrent Swarm 搬运游戏文件，并在节点不足时自动回退 Mojang 官方源 + BMCLAPI。
            </p>
            <blockquote>
              自由，平等，高效，开放。
              人人为我，我为人人。
              致自由互联网精神与 Minecraft 社区精神。
            </blockquote>    
            <div className={styles.actions}>
              <Link className="button button--primary button--lg" to="/docs/intro">
                NodeStone 介绍
              </Link>
              <Link className="button button--outline button--lg" to="/docs/compass/client">
                启动器接入
              </Link>
            </div>
            <dl className={styles.stats}>
              {stats.map((s) => (
                <div key={s.label} className={styles.stat}>
                  <dt className={styles.statLabel}>{s.label}</dt>
                  <dd className={styles.statValue}>{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className={styles.heroArt}>
            <NodestoneLogo
              layout="mark"
              title="NodeStone 徽标：磁石方块与 NodeStone 字标"
              className={styles.mark}
            />
          </div>
        </div>
      </header>

      <main>
        <section className={styles.section}>
          <div className="container">
            <p className={styles.sectionLabel}>NodeStone 好处都有啥，谁说对了就给他</p>
       
            <h2 className={styles.sectionTitle}>优点</h2>
            <div className={styles.cards}>
              {features.map((f) => (
                <FeatureCard key={f.title} feature={f} />
              ))}
            </div>
          </div>
        </section>

        <section className={clsx(styles.section, styles.sectionAlt)}>
          <div className="container">
            <p className={styles.sectionLabel}>这就是我们热血沸腾的组合技</p>
            <h2 className={styles.sectionTitle}>架构</h2>
            <div className={styles.layers}>
              {layers.map((l, i) => (
                <Link key={l.title} className={styles.layer} to={l.to}>
                  <span className={styles.layerIndex}>{`0${i + 1}`}</span>
                  <span className={styles.layerTag}>{l.tag}</span>
                  <h3 className={styles.layerTitle}>{l.title}</h3>
                  <p className={styles.layerBody}>{l.body}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className="container">
            <p className={styles.sectionLabel}>下载，轻而易举啊</p>
            <h2 className={styles.sectionTitle}>流程</h2>
            <div className={styles.steps}>
              {steps.map((s, i) => (
                <div key={s.title} className={styles.step}>
                  <span className={styles.stepNum}>{`STEP 0${i + 1}`}</span>
                  <h3 className={styles.stepTitle}>{s.title}</h3>
                  <p className={styles.stepBody}>{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={clsx(styles.section, styles.sectionAlt)}>
          <div className="container">
            <div className={styles.quote}>
              <p className={styles.sectionLabel}>警告</p>
              <p className={styles.note}>
                <strong>关于合规性：</strong>严格来讲，在客户端开启上传（做种分发官方文件）在条款上违反 Mojang
                EULA；作为客观事实供参考，Mojang 已经 9 年没有管过 BMCLAPI。是否接入、是否默认开启上传，建议启动器作者结合自身情况自行评估。
              </p>
              <div className={styles.quoteLinks}>
                <Link className="button button--primary" to="/docs/compass/protocol">
                  阅读协议规范
                </Link>
                <Link className="button button--outline" to="/news/nodestone-intro">
                  开发者版介绍
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
