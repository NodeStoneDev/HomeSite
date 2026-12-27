import type {ReactNode} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import NodestoneLogo from '@site/src/components/NodestoneLogo';
import styles from './about.module.css';

type CardIconName = 'github' | 'website';
type CardTone = 'ink' | 'accent';

type AboutCard = {
  icon: CardIconName;
  tone: CardTone;
  label: string;
  title: string;
  description: string;
  href: string;
  displayUrl: string;
};

const cardIcons: Record<CardIconName, ReactNode> = {
  github: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2.02c-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.78 1.2 1.78 1.2 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.42.36.78 1.06.78 2.14v3.18c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  ),
  website: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.7 2.4 4 5.3 4 8.5s-1.3 6.1-4 8.5c-2.7-2.4-4-5.3-4-8.5s1.3-6.1 4-8.5Z" />
    </svg>
  ),
};

/** 新增入口只要往这张表里加一项；卡片栅格会自动换行排布。 */
const aboutCards: AboutCard[] = [
  {
    icon: 'github',
    tone: 'ink',
    label: '代码与协作',
    title: 'GitHub',
    description: 'SDK、Compass、官网与工具的源码都在这里，问题、建议和贡献也在这里讨论。',
    href: 'https://github.com/NodeStoneDev',
    displayUrl: 'github.com/NodeStoneDev',
  },
  {
    icon: 'website',
    tone: 'accent',
    label: '官方网站',
    title: 'NodeStone 官网',
    description: '新闻、文档与玩家指南的官方入口，也是分享给朋友最方便的一站。',
    href: 'https://nodest.one/',
    displayUrl: 'nodest.one',
  },
];

const toneClass: Record<CardTone, string> = {
  ink: styles.cardIconInk,
  accent: styles.cardIconAccent,
};

function ArrowUpRight(): ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

export default function About(): ReactNode {
  return (
    <Layout
      title="关于"
      description="NodeStone 是一个开源、公益的 Minecraft 文件分发项目：Compass 协议、NodeStone SDK 与 MagneticFlux 均在 Apache-2.0 下公开。">
      <Head>
        <meta name="og:title" content="关于 NodeStone" />
      </Head>

      <header className={styles.hero}>
        <div className={styles.grid} />
        <div className={styles.heroInner}>
          <div className={styles.logoWrap}>
            <NodestoneLogo
              layout="header"
              mode="showcase"
              title="NodeStone 徽标：十角星、磁石与 NodeStone 字标"
              className={styles.logo}
            />
          </div>
          <p className={styles.eyebrow}>开源 · 公益 · 不绑定启动器</p>
          <h1 className={styles.title}>关于 NodeStone</h1>
          <p className={styles.lead}>
            NodeStone 是一个开源项目。它用一份签名的清单描述 Minecraft
            文件在哪里、应该是什么哈希，文件本身由 BitTorrent v2 节点、镜像站和官方源分发。它不托管内容，也不绑定某个启动器。协议、SDK
            和这套文档全部公开，按 Apache-2.0 发布。
          </p>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.cardsSection} aria-labelledby="official-cards-title">
          <h2 id="official-cards-title" className={styles.h2}>
            官方入口
          </h2>
          <p className={styles.sectionLead}>代码、协作和官方信息，从这里直达。</p>
          <div className={styles.cards}>
            {aboutCards.map((card) => (
              <a
                key={card.href}
                className={styles.card}
                href={card.href}
                target="_blank"
                rel="noreferrer noopener">
                <span className={styles.cardTop}>
                  <span className={clsx(styles.cardIcon, toneClass[card.tone])}>
                    {cardIcons[card.icon]}
                  </span>
                  <span className={styles.cardGo} aria-hidden="true">
                    <ArrowUpRight />
                  </span>
                </span>
                <span className={styles.cardLabel}>{card.label}</span>
                <h3 className={styles.cardTitle}>{card.title}</h3>
                <p className={styles.cardDesc}>{card.description}</p>
                <span className={styles.cardMeta}>{card.displayUrl}</span>
              </a>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>从哪里开始</h2>
          <ul className={styles.links}>
            <li>
              <Link to="/docs/players">玩家指南</Link>
              <span>下载为什么更快、文件是否可信，以及上传怎么控制。</span>
            </li>
            <li>
              <Link to="/docs/sdk/integration">接入 SDK</Link>
              <span>从一份配置到第一次下载成功。</span>
            </li>
            <li>
              <Link to="/docs/compass/protocol">读协议规范</Link>
              <span>清单格式、签名、种子和镜像的对应规则。</span>
            </li>
            <li>
              <Link to="/docs/providers">自建 Compass 源</Link>
              <span>用 MagneticFlux 生成并发布自己的清单。</span>
            </li>
            <li>
              <a href="https://github.com/NodeStoneDev" target="_blank" rel="noreferrer noopener">
                在 GitHub 上参与
              </a>
              <span>协议、SDK 和站点的问题都在对应的仓库里讨论。</span>
            </li>
          </ul>
        </section>
      </main>
    </Layout>
  );
}
