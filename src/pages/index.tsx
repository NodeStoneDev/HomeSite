import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import NodestoneLogo from '@site/src/components/NodestoneLogo';
import styles from './index.module.css';

export default function Home(): ReactNode {
  return (
    <Layout
      title="NodeStone | 把 Minecraft 资源交给节点分发"
      description="NodeStone 是面向玩家与启动器开发者的开源 Minecraft 分发网络：玩家用支持 NodeStone 的启动器下载，开发者通过 SDK 接入。">
      <main>
        <header className={styles.hero}>
          <div className={styles.heroGrid}>
            <div className={styles.heroName}>
              <h1 className={styles.title}>NodeStone</h1>
              <nav className={styles.heroMenu} aria-label="快速导航">
                <Link to="/news/nodestone-for-players">玩家</Link>
                <Link to="/docs/sdk/integration">启动器开发</Link>
                <Link to="/docs/intro">文档</Link>
                <a className="ts-button" href="/docs/sdk/integration">接入 SDK</a>
              </nav>
            </div>
            <p className={styles.context}>
              Minecraft 资源由节点分发。换一个接入 NodeStone 的启动器，下载照常开始；启动器开着，别人也能从你这里取到文件。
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
            <h2 className={styles.heading}>你是来下载游戏的，还是来接启动器的</h2>
            <div className={styles.audience}>
              <div className={styles.audienceItem}>
                <h3 className={styles.audienceLabel}>用启动器玩游戏</h3>
                <p className={styles.audienceText}>
                  不用装额外软件，也不用管节点和清单。换一个支持 NodeStone 的启动器，下载照常开始；启动器开着，别人也能从你这里拿到文件。
                </p>
                <Link className={styles.textLink} to="/news/nodestone-for-players">玩家版说明</Link>
              </div>
              <div className={styles.audienceItem}>
                <h3 className={styles.audienceLabel}>给启动器接 NodeStone</h3>
                <p className={styles.audienceText}>
                  一个动态库就能接进来。配置好官方源和校验公钥，按路径取版本清单、游戏文件和 ModLoader 文件；下载、验签和做种交给 SDK。
                </p>
                <Link className={styles.textLink} to="/docs/sdk/integration">SDK 接入指南</Link>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.bandAlt}>
          <div className={styles.bandInner}>
            <h2 className={styles.heading}>玩家这边会发生什么</h2>
            <div className={styles.split}>
              <div>
                <p className={styles.lead}>
                  启动器照常列出版本和模组，文件从节点、镜像或官方源取回，每份文件都要过 SHA-256。你不需要在界面里选节点，也不需要手动切换下载源。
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

        <section className={styles.band}>
          <div className={styles.bandInner}>
            <h2 className={styles.heading}>开发者这边要做什么</h2>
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
              C ABI 0 提供 `nodestone.dll`、`libnodestone.so.0` 和 `libnodestone.0.dylib`；另有 Java JNI、.NET 绑定与 Rust crate。下载结果需要逐项检查 `ok`，JSON 信封带 `schema_version: 1`。
            </p>
            <div className={styles.lastActions}>
              <Link className="ts-button" to="/docs/sdk/integration">读接入步骤</Link>
              <Link className={styles.textLink} to="/docs/intro">浏览文档</Link>
            </div>
          </div>
        </section>

        <section className={styles.bandAlt}>
          <div className={styles.bandInner}>
            <h2 className={styles.heading}>一份清单，四个命名空间</h2>
            <p className={styles.lead}>
              Compass v0.12.0 用一份签名清单（NSCL）加一份哈希索引（NSCI），把文件 URL 映射到 SHA-256 与 BT v2 InfoHash。四类资源分开维护，启动器只同步自己需要的命名空间。
            </p>
            <dl className={styles.namespaces}>
              <div><dt>minecraft</dt><dd>版本清单、客户端 JAR、libraries 与 assets</dd></div>
              <div><dt>modloader_fabric</dt><dd>Fabric Loader 及其依赖</dd></div>
              <div><dt>modloader_forge</dt><dd>Forge 安装器与运行时文件</dd></div>
              <div><dt>modloader_neoforge</dt><dd>NeoForge 安装器与运行时文件</dd></div>
            </dl>
          </div>
        </section>

        <section className={styles.band}>
          <div className={styles.bandInner}>
            <h2 className={styles.heading}>一次下载怎么走完</h2>
            <ol className={styles.flow}>
              <li><span className={styles.flowStep}>取清单</span><span>拉取 <code>latest.json</code> 与按 <code>revision</code> 命名的 minisign 签名，先验签再使用。</span></li>
              <li><span className={styles.flowStep}>查索引</span><span>按规范化的文件 URL 算出 NSFID，在 <code>latest.nsci</code> 里查到目标哈希和 InfoHash。</span></li>
              <li><span className={styles.flowStep}>取文件</span><span>从 BT v2 节点、镜像 WebSeed 或官方源取文件，逐块按 SHA-256 核对后交给启动器。</span></li>
              <li><span className={styles.flowStep}>兜底</span><span>节点和镜像都拿不到时回退官方源；同一份文件仍然按哈希验收。</span></li>
            </ol>
          </div>
        </section>

        <section className={styles.bandAlt}>
          <div className={styles.bandInner}>
            <h2 className={styles.heading}>技术细节单独放在这里</h2>
            <p className={styles.lead}>
              前面只说接入和使用。协议字段、打包规则、镜像挂载与缓存策略都在文档里，按需要查。
            </p>
            <div className={styles.technical}>
              <div className={styles.technicalItem}>
                <h3>协议与校验</h3>
                <p>minisign 公钥钉在客户端里，验签后再读 revision 与索引；种子以 BT v2 InfoHash 标识。</p>
                <Link className={styles.textLink} to="/docs/compass/protocol">协议规范</Link>
              </div>
              <div className={styles.technicalItem}>
                <h3>客户端与回退</h3>
                <p><code>web_seed_mirrors</code> 按最长前缀挂载，换镜像不改 InfoHash；SQLite 缓存与四步自愈见推荐实现。</p>
                <Link className={styles.textLink} to="/docs/compass/client">客户端推荐实现</Link>
              </div>
              <div className={styles.technicalItem}>
                <h3>打包与自建源</h3>
                <p>按目录布局发布 <code>latest.json</code>、索引和种子；<code>ncp-pack-policy/1</code> 让不同实现产出一致的 <code>.torrent</code>。</p>
                <Link className={styles.textLink} to="/docs/guides/self-hosted-mirror">自建镜像源</Link>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.band}>
          <div className={styles.bandInner}>
            <h2 className={styles.heading}>接入前先看清楚</h2>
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
