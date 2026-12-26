import type {ReactNode} from 'react';
import Layout from '@theme/Layout';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import styles from './about.module.css';

type Member = {
  name: string;
  github: string;
  note: string;
};

const MEMBERS: Member[] = [
  {
    name: 'Redstix',
    github: 'Redstix',
    note: 'NodeStone 开发组',
  },
  {
    name: 'Kuinone',
    github: 'Kuinone',
    note: 'NodeStone 开发组',
  },
];

function Avatar({github}: {github: string}): ReactNode {
  return (
    <span className={styles.avatar}>
      <span className={styles.avatarFallback} aria-hidden="true">
        {github.slice(0, 1).toUpperCase()}
      </span>
      <img
        src={`https://github.com/${github}.png?size=240`}
        alt={`${github} 的 GitHub 头像`}
        loading="lazy"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    </span>
  );
}

export default function About(): ReactNode {
  return (
    <Layout
      title="关于"
      description="NodeStone 由 NodeStone 开发组维护，成员：Redstix、Kuinone。">
      <Head>
        <meta name="og:title" content="关于 NodeStone" />
      </Head>

      <header className={styles.hero}>
        <div className={styles.grid} />
        <div className={styles.heroInner}>
          <h1 className={styles.title}>关于 NodeStone</h1>
          <p className={styles.lead}>
            NodeStone 是一个开源项目。它用一份签名的清单描述 Minecraft 文件在哪里、应该是什么哈希，
            文件本身由 BitTorrent v2 节点、镜像站和官方源分发。它不托管内容，也不绑定某个启动器。
            协议、SDK 和这套文档由 NodeStone 开发组维护，按 Apache-2.0 发布。
          </p>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.section}>
          <h2 className={styles.h2}>开发组</h2>
          <p className={styles.sectionLead}>
            目前由两位维护者负责协议设计、参考实现与文档。所有讨论与改动都在 GitHub 上进行。
          </p>
          <ul className={styles.members}>
            {MEMBERS.map((m) => (
              <li key={m.github} className={styles.member}>
                <Avatar github={m.github} />
                <div className={styles.memberBody}>
                  <p className={styles.memberName}>{m.name}</p>
                  <p className={styles.memberNote}>{m.note}</p>
                  <a
                    className={styles.memberLink}
                    href={`https://github.com/${m.github}`}
                    target="_blank"
                    rel="noreferrer noopener">
                    github.com/{m.github}
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>从哪里开始</h2>
          <ul className={styles.links}>
            <li>
              <Link to="/docs/compass/protocol">读协议规范</Link>
              <span>清单格式、签名、种子和镜像的对应规则。</span>
            </li>
            <li>
              <Link to="/docs/sdk/integration">接入 SDK</Link>
              <span>从一份配置到第一次下载成功。</span>
            </li>
            <li>
              <Link to="/docs/providers">自建 Compass 源</Link>
              <span>用 MagneticFlux 生成并发布自己的清单。</span>
            </li>
            <li>
              <a href="https://github.com/NodeStoneDev" target="_blank" rel="noreferrer noopener">
                在 GitHub 上提 issue
              </a>
              <span>协议、SDK 和站点的问题都在对应的仓库里讨论。</span>
            </li>
          </ul>
        </section>
      </main>
    </Layout>
  );
}
