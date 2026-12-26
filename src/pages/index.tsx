import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import NodestoneLogo from '@site/src/components/NodestoneLogo';
import ItemIcon from '@site/src/components/ItemIcon';
import styles from './index.module.css';

type HeadingProps = {
  as?: 'h1' | 'h2' | 'h3';
  item: 'compass' | 'elytra' | 'pickaxe' | 'bookshelf' | 'anvil' | 'beacon' | 'command' | 'chest' | 'redstone';
  className?: string;
  children: ReactNode;
};

function Heading({as: Tag = 'h2', item, className, children}: HeadingProps): ReactNode {
  return (
    <Tag className={className ? `${styles.heading} ${className}` : styles.heading}>
      <ItemIcon item={item} className={styles.headingIcon} />
      <span>{children}</span>
    </Tag>
  );
}

const pillars = [
  {
    item: 'elytra' as const,
    title: '快',
    text: '游戏文件从附近玩家和镜像一起取，不用全靠官方服务器。节点不够时回退官方源，下载不会卡住。',
  },
  {
    item: 'compass' as const,
    title: '自由',
    text: '社区可以自建 Compass 源和镜像，换镜像不用重做种子。启动器自己决定接不接、默认开不开上传。',
  },
  {
    item: 'bookshelf' as const,
    title: '开源',
    text: '协议、SDK、服务端与站点代码按 Apache-2.0 公开。谁都能按规范实现客户端或服务端，不用授权。',
  },
];

export default function Home(): ReactNode {
  return (
    <Layout
      title="NodeStone | 快，自由，开源的 Minecraft 分发网络"
      description="NodeStone 是开源的 Minecraft 分发协议与 SDK。玩家用支持的启动器从节点高速下载，启动器开发者按公开规范接入。">
      <main>
        <header className={styles.hero} data-ns-hero="">
          <div className={styles.heroGrid}>
            <div className={styles.heroName}>
              <Heading as="h1" item="compass" className={styles.title}>NodeStone</Heading>
              <nav className={styles.heroMenu} aria-label="快速导航">
                <Link to="/news/nodestone-for-players">玩家</Link>
                <Link to="/docs/sdk/integration">启动器开发</Link>
                <Link to="/docs/intro">文档</Link>
                <a className="ts-button" href="/docs/sdk/integration">接入 SDK</a>
              </nav>
            </div>
            <p className={styles.context}>
              快，自由，开源。Minecraft 文件从玩家节点和镜像一起分发，签名与哈希逐项校验。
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
            <Heading item="beacon">三个特点</Heading>
            <div className={styles.pillars}>
              {pillars.map((p) => (
                <div key={p.title} className={styles.pillarItem}>
                  <h3><ItemIcon item={p.item} className={styles.pillarIcon} />{p.title}</h3>
                  <p>{p.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.bandAlt}>
          <div className={styles.bandInner}>
            <Heading item="chest">先看你是哪一种</Heading>
            <div className={styles.audience}>
              <div className={styles.audienceItem}>
                <h3><ItemIcon item="pickaxe" className={styles.inlineIcon} />用启动器玩游戏</h3>
                <p>
                  不用装额外软件，也不用管节点和清单。换一个支持 NodeStone 的启动器，下载照常开始。启动器开着，别人也能从你这里拿到文件。
                </p>
                <Link className={styles.textLink} to="/news/nodestone-for-players">玩家版说明</Link>
              </div>
              <div className={styles.audienceItem}>
                <h3><ItemIcon item="anvil" className={styles.inlineIcon} />给启动器接 NodeStone</h3>
                <p>
                  一个动态库就能接进来。配置官方源和校验公钥，按路径取版本清单、游戏文件和 ModLoader 文件，下载验签与做种交给 SDK。
                </p>
                <Link className={styles.textLink} to="/docs/sdk/integration">SDK 接入指南</Link>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.band}>
          <div className={styles.bandInner}>
            <Heading item="elytra">玩家拿到的是什么</Heading>
            <div className={styles.split}>
              <div>
                <p className={styles.lead}>
                  启动器照常列出版本和模组。文件从节点、镜像或官方源取回，每份都要过 SHA-256。你不用在界面里挑节点，也不用手动切下载源。
                </p>
                <p className={styles.lead}>
                  启动器开着的时候，已经下好的文件会继续供其他玩家下载。上传带宽和每日配额由启动器按设置控制。
                </p>
                <Link className={styles.textLink} to="/docs/faq">常见问题</Link>
              </div>
              <dl className={styles.facts}>
                <div>
                  <dt>要不要自己装软件</dt>
                  <dd>不用。支持 NodeStone 的启动器已经带好了接入部分。</dd>
                </div>
                <div>
                  <dt>文件从哪来</dt>
                  <dd>其他玩家的节点、自建镜像或官方源，由启动器挑可用的取。</dd>
                </div>
                <div>
                  <dt>文件对不对</dt>
                  <dd>签名清单先验签，每个文件再按 SHA-256 核对。</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className={styles.bandAlt}>
          <div className={styles.bandInner}>
            <Heading item="command">开发者接入多快</Heading>
            <p className={styles.lead}>
              SDK 0.5.0 把清单同步、缓存、索引查询和下载调度收在一个动态库里。填入 Provider 的命名空间、地址和公钥，再按文件路径请求文件。
            </p>
            <pre className={styles.codeSample}><code>{`nodestone_client_open(config_json, &error_json)
nodestone_client_call(client,
  {"op": "sync_latest", "namespace": "minecraft"},
  NULL, NULL, NULL, NULL, &out)
nodestone_client_call(client,
  {"op": "download_files", "args": {"requests": [
    {"nsfid_or_url": "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json",
     "target_path": "version_manifest_v2.json"}
  ]}},
  on_progress, log_cb, user, cancel, &out)`}</code></pre>
            <p className={styles.codeNote}>
              C ABI 0 提供 nodestone.dll、libnodestone.so.0 和 libnodestone.0.dylib，另有 Java JNI、.NET 绑定与 Rust crate。下载结果需要逐项检查 ok，JSON 信封带 schema_version 1。
            </p>
            <div className={styles.lastActions}>
              <Link className="ts-button" to="/docs/sdk/integration">读接入步骤</Link>
              <Link className={styles.textLink} to="/docs/intro">浏览文档</Link>
            </div>
          </div>
        </section>

        <section className={styles.band}>
          <div className={styles.bandInner}>
            <Heading item="chest">一份清单，四个命名空间</Heading>
            <p className={styles.lead}>
              Compass v0.12.0 用一份签名清单 NSCL 加一份哈希索引 NSCI，把文件 URL 映射到 SHA-256 与 BT v2 InfoHash。四类资源分开维护，启动器只同步自己需要的命名空间。
            </p>
            <dl className={styles.namespaces}>
              <div><dt>minecraft</dt><dd>版本清单、客户端 JAR、libraries 与 assets</dd></div>
              <div><dt>modloader_fabric</dt><dd>Fabric Loader 及其依赖</dd></div>
              <div><dt>modloader_forge</dt><dd>Forge 安装器与运行时文件</dd></div>
              <div><dt>modloader_neoforge</dt><dd>NeoForge 安装器与运行时文件</dd></div>
            </dl>
          </div>
        </section>

        <section className={styles.bandAlt}>
          <div className={styles.bandInner}>
            <Heading item="redstone">一次下载怎么走完</Heading>
            <ol className={styles.flow}>
              <li><span className={styles.flowStep}>取清单</span><span>拉取 latest.json 与按 revision 命名的 minisign 签名，先验签再使用。</span></li>
              <li><span className={styles.flowStep}>查索引</span><span>按规范化的文件 URL 算出 NSFID，在 latest.nsci 里查到目标哈希和 InfoHash。</span></li>
              <li><span className={styles.flowStep}>取文件</span><span>从 BT v2 节点、镜像 WebSeed 或官方源取文件，逐块按 SHA-256 核对后交给启动器。</span></li>
              <li><span className={styles.flowStep}>兜底</span><span>节点和镜像都拿不到时回退官方源，同一份文件仍然按哈希验收。</span></li>
            </ol>
          </div>
        </section>

        <section className={styles.band}>
          <div className={styles.bandInner}>
            <Heading item="bookshelf">技术细节单独放在这里</Heading>
            <p className={styles.lead}>
              前面只说接入和使用。协议字段、打包规则、镜像挂载与缓存策略都在文档里，按需要查。
            </p>
            <div className={styles.technical}>
              <div className={styles.technicalItem}>
                <h3>协议与校验</h3>
                <p>minisign 公钥钉在客户端里，验签后再读 revision 与索引，种子以 BT v2 InfoHash 标识。</p>
                <Link className={styles.textLink} to="/docs/compass/protocol">协议规范</Link>
              </div>
              <div className={styles.technicalItem}>
                <h3>客户端与回退</h3>
                <p>web_seed_mirrors 按最长前缀挂载，换镜像不改 InfoHash。SQLite 缓存与四步自愈见推荐实现。</p>
                <Link className={styles.textLink} to="/docs/compass/client">客户端推荐实现</Link>
              </div>
              <div className={styles.technicalItem}>
                <h3>打包与自建源</h3>
                <p>按目录布局发布 latest.json、索引和种子，ncp-pack-policy 1 让不同实现产出一致的 .torrent。</p>
                <Link className={styles.textLink} to="/docs/guides/self-hosted-mirror">自建镜像源</Link>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.bandAlt}>
          <div className={styles.bandInner}>
            <Heading item="anvil">接入前先看清楚</Heading>
            <p className={styles.note}>
              在客户端开启上传、把官方文件分发给别人，严格来说与 Mojang EULA 条款有冲突。运维上已有长期存在的第三方镜像，但这不改变条款本身。是否接入、是否默认做种，请启动器作者自行评估。
            </p>
            <div className={styles.lastActions}>
              <Link className={styles.textLink} to="/docs/compass/changelog">版本变更</Link>
              <Link className={styles.textLink} to="/about">关于开发组</Link>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
