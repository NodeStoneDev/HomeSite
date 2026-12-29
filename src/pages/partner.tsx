import type {ReactNode} from 'react';
import Layout from '@theme/Layout';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import styles from './partner.module.css';

const GITHUB_ORG = 'https://github.com/NodeStoneDev';
const SDK_REPO = 'https://github.com/NodeStoneDev/NodeStoneSDK';
/** 合作申请走 HomeSite 仓库的 issue 表单，模板在 .github/ISSUE_TEMPLATE/partner.yml。 */
const CONTACT_ISSUE = 'https://github.com/NodeStoneDev/HomeSite/issues/new?template=partner.yml';

type Ability = {
  title: string;
  body: string;
};

const abilities: Ability[] = [
  {
    title: '多源协同下载',
    body: '同一个文件同时从 BitTorrent v2 节点、HTTP 镜像和官方源取。SDK 在几个来源之间调度，某个源变慢或断开时，剩下的源接着把文件补完。',
  },
  {
    title: '不依赖 BT 网络规模',
    body: '没有可用的 P2P 节点时，HTTP 镜像和官方源仍能把文件下完。节点多起来，下载才会变快。',
  },
  {
    title: '完整性验证',
    body: '清单用 Ed25519 签名，文件按清单里的哈希逐个核对，种子按 BitTorrent v2 分块做 Merkle 校验。',
  },
  {
    title: '跨语言 SDK',
    body: 'Rust 核心、C ABI，以及 Java 和 .NET 绑定。启动器用哪种语言写，接的都是同一套下载逻辑。',
  },
];

type Audience = {
  name: string;
  lead: string;
  points?: string[];
};

const audiences: Audience[] = [
  {
    name: 'Minecraft 启动器开发者',
    lead: 'NodeStone 可以作为一个可选的下载后端。原有下载系统不用拆，现有的 HTTP 源也能留着，界面和下载策略都归启动器自己。',
    points: [
      '只让部分文件走 NodeStone，其余照旧',
      '保留现有的 HTTP 下载源',
      '界面怎么展示进度和来源，自己定',
      '是否启用 P2P、怎么限制上传，自己定',
    ],
  },
  {
    name: '开源项目维护者',
    lead: '下载工具、资源管理工具、镜像服务、打包脚本，只要和 Minecraft 文件分发有关，都可以接入，或者提供镜像。',
  },
  {
    name: '节点与基础设施提供者',
    lead: '有服务器、带宽或镜像资源的组织和个人，可以运行做种节点或镜像。这类合作目前需要单独沟通，还没有自助接入的平台。',
  },
];

type Binding = {
  name: string;
  detail: string;
  to: string;
  linkText: string;
};

const bindings: Binding[] = [
  {name: 'Rust 核心', detail: 'nodestone-core，直接作为 crate 依赖', to: '/docs/sdk', linkText: '开发者指南'},
  {name: 'C ABI', detail: 'nodestone.h，ABI 版本 0，任何能调 C 的语言都行', to: '/docs/sdk/c-api', linkText: 'C ABI 参考'},
  {name: 'Java', detail: 'io.nodestone.sdk，JDK 11 以上', to: '/docs/sdk/java', linkText: 'Java 绑定'},
  {name: '.NET', detail: 'Nodestone.Sdk，netstandard2.0', to: '/docs/sdk/dotnet', linkText: '.NET 绑定'},
];

const steps: string[] = [
  '读开发者指南和启动器接入指南，弄清 SDK 的组成部分和调用顺序。',
  '选一种接入方式：Java、.NET、C ABI，或者直接用 Rust 核心。',
  '接上基础下载：填好缓存目录、下载目录和清单源，请求一个文件。',
  '测完下载、取消、进度和异常处理，再决定要不要对外发布。',
];

const compliance: string[] = [
  '下载和上传是两件事。SDK 不会在文件下完之后自动开始做种。',
  '是否启用 P2P、是否上传，由启动器明确配置，也应该在界面上告诉用户。',
  '上传速率和每日上传量都能设上限；计费网络下默认禁止做种。',
  '文件通过校验，只说明它和清单里的哈希一致，不代表拿到了再分发授权。',
  '启动器开发者要自己评估所分发内容的授权情况和当地法律要求。',
  'NodeStone 与 Mojang 无关，没有得到 Mojang 的认可或授权。',
];

type LauncherStatus = 'verified' | 'testing' | 'planned';

const statusText: Record<LauncherStatus, string> = {
  verified: '已验证',
  testing: '测试中',
  planned: '计划接入',
};

/**
 * 只有项目方确认过的启动器才能加进来。字段按下面的类型填，顺序就是卡片上的顺序。
 * 目前还没有条目，页面显示空状态；不要拿示例数据占位。
 */
type LauncherEntry = {
  name: string;
  description: string;
  icon?: string;
  github?: string;
  website?: string;
  language: string;
  platforms: string;
  sdkVersion: string;
  status: LauncherStatus;
  lastVerified: string;
};

const launchers: LauncherEntry[] = [];

function LauncherCard({launcher}: {launcher: LauncherEntry}): ReactNode {
  return (
    <article className={styles.launcherCard}>
      <div className={styles.launcherHead}>
        {launcher.icon ? (
          <img className={styles.launcherIcon} src={launcher.icon} alt="" width={48} height={48} />
        ) : null}
        <div>
          <h3 className={styles.launcherName}>{launcher.name}</h3>
          <p className={styles.launcherDesc}>{launcher.description}</p>
        </div>
      </div>
      <dl className={styles.launcherFacts}>
        <div>
          <dt>语言</dt>
          <dd>{launcher.language}</dd>
        </div>
        <div>
          <dt>平台</dt>
          <dd>{launcher.platforms}</dd>
        </div>
        <div>
          <dt>SDK 版本</dt>
          <dd>{launcher.sdkVersion}</dd>
        </div>
        <div>
          <dt>状态</dt>
          <dd>{statusText[launcher.status]}</dd>
        </div>
        <div>
          <dt>最后验证</dt>
          <dd>{launcher.lastVerified}</dd>
        </div>
      </dl>
      <p className={styles.launcherLinks}>
        {launcher.github ? (
          <a href={launcher.github} target="_blank" rel="noreferrer noopener">
            GitHub
          </a>
        ) : null}
        {launcher.website ? (
          <a href={launcher.website} target="_blank" rel="noreferrer noopener">
            官网
          </a>
        ) : null}
      </p>
    </article>
  );
}

export default function Partner(): ReactNode {
  return (
    <Layout
      title="合作伙伴计划"
      description="NodeStone 合作伙伴计划：面向 Minecraft 启动器开发者、开源项目维护者和节点提供者的接入方式、SDK 绑定、上传合规说明，以及官方兼容启动器目录。">
      <Head>
        <meta property="og:title" content="NodeStone 合作伙伴计划" />
      </Head>

      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <h1 className={styles.title}>让更多启动器拥有去中心化的文件分发能力。</h1>
          <p className={styles.lead}>
            NodeStone 为 Minecraft 生态提供开放的多源文件分发能力。启动器开发者、独立项目和开源社区都可以加入。
          </p>
          <div className={styles.actions}>
            <Link className="ts-button" to="/docs/sdk/quickstart">
              查看接入文档
            </Link>
            <a className={styles.actionLink} href={GITHUB_ORG} target="_blank" rel="noreferrer noopener">
              GitHub 项目
            </a>
            <a className={styles.actionLink} href={CONTACT_ISSUE} target="_blank" rel="noreferrer noopener">
              联系我们
            </a>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.section} aria-labelledby="why-nodestone">
          <h2 id="why-nodestone" className={styles.h2}>
            为什么选择 NodeStone
          </h2>
          <div className={styles.abilities}>
            {abilities.map((ability) => (
              <div key={ability.title} className={styles.ability}>
                <h3 className={styles.h3}>{ability.title}</h3>
                <p className={styles.body}>{ability.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="who">
          <h2 id="who" className={styles.h2}>
            合作对象
          </h2>
          <div className={styles.audiences}>
            {audiences.map((audience) => (
              <div key={audience.name} className={styles.audience}>
                <h3 className={styles.audienceName}>{audience.name}</h3>
                <div>
                  <p className={styles.body}>{audience.lead}</p>
                  {audience.points ? (
                    <ul className={styles.points}>
                      {audience.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="sdk">
          <h2 id="sdk" className={styles.h2}>
            SDK 接入
          </h2>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">方式</th>
                <th scope="col">说明</th>
                <th scope="col">文档</th>
              </tr>
            </thead>
            <tbody>
              {bindings.map((binding) => (
                <tr key={binding.name}>
                  <th scope="row">{binding.name}</th>
                  <td>{binding.detail}</td>
                  <td>
                    <Link to={binding.to}>{binding.linkText}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className={styles.h3}>接入流程</h3>
          <ol className={styles.steps}>
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className={styles.body}>
            接入时容易踩的坑整理在<Link to="/docs/sdk/launcher-notes">启动器接入注意事项</Link>
            里，下载任务的完整流程见<Link to="/docs/sdk/quickstart">五分钟快速开始</Link>。
            试用过程中遇到问题，到 <a href={SDK_REPO} target="_blank" rel="noreferrer noopener">NodeStoneSDK</a> 仓库提 issue。
          </p>
        </section>

        <section className={styles.section} aria-labelledby="compliance">
          <div className={styles.panel}>
            <h2 id="compliance" className={styles.h2}>
              上传与合规
            </h2>
            <ul className={styles.complianceList}>
              {compliance.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className={styles.panelNote}>
              具体的接口和默认值见<Link to="/docs/sdk/seeding">做种与上传控制指南</Link>。
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="launchers">
          <h2 id="launchers" className={styles.h2}>
            兼容启动器
            <span className={styles.h2Sub}>NodeStone Compatible Launchers</span>
          </h2>
          <p className={styles.body}>
            这里只列出已经接入 NodeStone、并且得到项目方确认的启动器。没确认之前不会出现在列表里。
          </p>

          {launchers.length === 0 ? (
            <div className={styles.emptyState}>
              <p className={styles.emptyTitle}>期待第一个合作伙伴</p>
              <p className={styles.emptyBody}>
                目前还没有启动器完成接入并确认公开。你的启动器如果已经用上 NodeStone，或者正在做这件事，可以
                <a href={CONTACT_ISSUE} target="_blank" rel="noreferrer noopener">
                  提交接入信息
                </a>
                。
              </p>
            </div>
          ) : (
            <div className={styles.launchers}>
              {launchers.map((launcher) => (
                <LauncherCard key={launcher.name} launcher={launcher} />
              ))}
            </div>
          )}

          <dl className={styles.statusLegend}>
            <div>
              <dt>已验证</dt>
              <dd>完成集成，并通过兼容性测试。</dd>
            </div>
            <div>
              <dt>测试中</dt>
              <dd>正在实际集成或测试。</dd>
            </div>
            <div>
              <dt>计划接入</dt>
              <dd>双方已确认接入方向。</dd>
            </div>
          </dl>
        </section>
      </main>
    </Layout>
  );
}
