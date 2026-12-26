import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import NodestoneLogo from '@site/src/components/NodestoneLogo';
import ItemIcon from '@site/src/components/ItemIcon';
import styles from './index.module.css';

type HeadingProps = {
  item: 'compass' | 'elytra' | 'pickaxe' | 'bookshelf' | 'anvil' | 'chest' | 'redstone';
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
  {to: '/docs/compass/protocol', text: 'Compass 协议规范', note: '清单格式、签名、种子与镜像的对应规则'},
  {to: '/docs/sdk/c-api', text: 'SDK C ABI 参考', note: '全部操作、参数、返回值和错误码'},
  {to: '/docs/compass/client', text: '客户端推荐实现', note: '缓存、回退和自愈的处理顺序'},
  {to: '/docs/providers', text: '自建 Compass 源', note: '用 MagneticFlux 生成并发布自己的清单'},
];

export default function Home(): ReactNode {
  return (
    <Layout
      title="NodeStone | Minecraft 文件的多源下载协议与 SDK"
      description="NodeStone 让 Minecraft 文件同时从玩家节点、镜像和官方源下载，逐个校验。玩家用支持的启动器即可；启动器作者接入 SDK。">
      <main>
        <header className={styles.hero} data-ns-hero="">
          <div className={styles.heroGrid}>
            <div className={styles.heroName}>
              <h1 className={styles.title}>NodeStone</h1>
              <nav className={styles.heroMenu} aria-label="快速导航">
                <Link to="/docs/players">玩家</Link>
                <Link to="/docs/sdk">启动器开发</Link>
                <Link className="ts-button" to="/docs/intro">
                  <ItemIcon item="bookshelf" className={styles.buttonIcon} />
                  它是什么
                </Link>
              </nav>
            </div>
            <p className={styles.context}>
              Minecraft 的文件同时从其他玩家、镜像站和官方源下载，每个文件按哈希核对。
            </p>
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
            <Heading item="chest">你是哪一种</Heading>
            <div className={styles.audience}>
              <div className={styles.audienceItem}>
                <h3><ItemIcon item="pickaxe" className={styles.inlineIcon} />用启动器玩游戏</h3>
                <p className={styles.audienceText}>
                  不用装别的软件。启动器支持 NodeStone 的话，选版本、点下载，和平时一样。启动器开着的时候，你下好的文件也会提供给其他玩家，上传可以在设置里关掉。
                </p>
                <Link className={`${styles.textLink} ${styles.linkWithIcon}`} to="/docs/players">
                  <ItemIcon item="pickaxe" className={styles.linkIcon} />
                  玩家指南
                </Link>
              </div>
              <div className={styles.audienceItem}>
                <h3><ItemIcon item="anvil" className={styles.inlineIcon} />给自己的启动器接入</h3>
                <p className={styles.audienceText}>
                  一个动态库加一份配置。配置里写清单地址和公钥，然后按文件地址请求文件。验签、缓存、下载调度和做种由 SDK 处理，有 Java 和 .NET 绑定。
                </p>
                <Link className={`${styles.textLink} ${styles.linkWithIcon}`} to="/docs/sdk/integration">
                  <ItemIcon item="anvil" className={styles.linkIcon} />
                  接入步骤
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.bandAlt}>
          <div className={styles.bandInner}>
            <Heading item="elytra">一次下载是怎么进行的</Heading>
            <ol className={styles.flow}>
              <li><span className={styles.flowStep}>取清单</span><span>启动器从 Compass 源取 latest.json，用内置公钥验签。</span></li>
              <li><span className={styles.flowStep}>找文件</span><span>按文件地址在清单里查到目标哈希和所在的种子。</span></li>
              <li><span className={styles.flowStep}>下载</span><span>同一个文件从其他玩家的节点、镜像站和官方源一起取，哪边快用哪边。</span></li>
              <li><span className={styles.flowStep}>核对</span><span>每个文件按 SHA-256 核对，不对的不采用。没有节点时官方源照常可用。</span></li>
            </ol>
          </div>
        </section>

        <section className={styles.band}>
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

        <section className={styles.bandAlt}>
          <div className={styles.bandInner}>
            <Heading item="redstone">接入前要知道的一件事</Heading>
            <p className={styles.note}>
              把 Mojang 的文件再分发给其他玩家，和 Mojang EULA 的条款有冲突。社区里的第三方镜像长期存在，但条款没有因此改变。是否开启上传、是否默认做种，由启动器作者和玩家自己决定。
            </p>
            <div className={styles.lastActions}>
              <Link className={styles.textLink} to="/docs/compass/changelog">协议变更日志</Link>
              <Link className={styles.textLink} to="/about">关于开发组</Link>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
