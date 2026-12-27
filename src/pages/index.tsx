import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import NodestoneLogo from '@site/src/components/NodestoneLogo';
import ItemIcon from '@site/src/components/ItemIcon';
import styles from './index.module.css';

type HeadingProps = {
  item: 'elytra' | 'pickaxe' | 'bookshelf' | 'anvil' | 'redstone';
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

const technicalLinks = [
  {to: '/docs/sdk/c-api', text: 'C ABI 0 参考', note: '全部操作、参数、返回值和错误码'},
  {to: '/docs/sdk/architecture', text: '架构', note: '核心的模块划分和各部分怎么配合'},
  {to: '/docs/sdk/design/manifest', text: '清单格式、签名与刷新', note: '清单里有哪些字段，怎么验签，多久刷新'},
  {to: '/docs/providers', text: '自建源', note: '用 MagneticFlux 生成并发布自己的清单'},
];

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

        <section className={styles.band}>
          <div className={styles.bandInner}>
            <Heading item="elytra">一次下载是怎么进行的</Heading>
            <ol className={styles.flow}>
              <li><span className={styles.flowStep}>取清单</span><span>启动器从源取 latest.json，用内置公钥验签。</span></li>
              <li><span className={styles.flowStep}>找文件</span><span>按文件地址在清单里查到目标哈希和所在的种子。</span></li>
              <li><span className={styles.flowStep}>下载</span><span>同一个文件从其他玩家的节点、镜像站和官方源一起取，哪边快用哪边。</span></li>
              <li><span className={styles.flowStep}>核对</span><span>每个文件按 SHA-256 核对，不对的不采用。没有节点时官方源照常可用。</span></li>
            </ol>
          </div>
        </section>

        <section className={styles.bandAlt}>
          <div className={styles.bandInner}>
            <Heading item="bookshelf">技术细节</Heading>
            <p className={styles.lead}>
              接口定义、清单字段和自建源的步骤都在文档里，这里不展开。
            </p>
            <ul className={styles.docLinks}>
              {technicalLinks.map((l) => (
                <li key={l.to}>
                  <Link className={styles.textLink} to={l.to}>{l.text}</Link>
                  <span className={styles.docNote}>{l.note}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={styles.band}>
          <div className={styles.bandInner}>
            <Heading item="redstone">接入前要知道的一件事</Heading>
            <p className={styles.note}>
              把 Mojang 的文件再分发给其他玩家，和 Mojang EULA 的条款有冲突。社区里的第三方镜像长期存在，但条款没有因此改变。是否开启上传、是否默认做种，由启动器作者和玩家自己决定。
            </p>
            <Link className={styles.textLink} to="/about">关于开发组</Link>
          </div>
        </section>
      </main>
    </Layout>
  );
}
