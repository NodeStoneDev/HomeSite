import type {ReactNode} from 'react';
import Layout from '@theme/Layout';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import NodestoneLogo from '@site/src/components/NodestoneLogo';
import styles from './about.module.css';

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
