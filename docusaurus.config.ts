import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/**
 * 开场动画的启动闸门。必须在首帧前于 <head> 内同步执行：
 * - 先按访问频次和性能粗判决定要不要显示，不显示就不让遮罩出现；
 * - 显示时立刻遮住正文，避免首屏闪一下；
 * - 9 秒绝对兜底，保证任何异常下页面都能恢复。
 * 具体的帧率探测与播放由 IntroSplash 接管。
 */
const introBootScript = `(function () {
  try {
    if (window.__nsIntroBoot) return;
    var state = (window.__nsIntroBoot = {show: false});
    var path = location.pathname || '/';
    while (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
    var home = path === '/' || path === '/index.html';

    var ever = false;
    var session = false;
    try { ever = localStorage.getItem('ns-intro-seen-ever') === '1'; } catch (e) {}
    try { session = sessionStorage.getItem('ns-intro-seen-session') === '1'; } catch (e) {}

    var cores = Number(navigator.hardwareConcurrency) || 0;
    var memory = Number(navigator.deviceMemory) || 0;
    var lowEnd =
      cores <= 1 ||
      (memory > 0 && memory <= 1) ||
      (cores > 0 && cores <= 2 && memory > 0 && memory <= 2);

    // 首页：每个浏览器 session 一次；非首页：每个浏览器只播一次。
    // 同一 session 内任何页面播过之后，后面的页面都不再播。
    var allowed = !session && (home || !ever) && !document.hidden;
    var skipForPerf = allowed && lowEnd;
    if (skipForPerf) allowed = false;

    state.home = home;
    state.allowed = allowed;

    if (!allowed) {
      if (skipForPerf) {
        try {
          localStorage.setItem('ns-intro-seen-ever', '1');
          sessionStorage.setItem('ns-intro-seen-session', '1');
        } catch (e) {}
      }
      return;
    }

    // 决定播放时立刻记账：即使随后因卡顿中止或刷新，也不会反复尝试。
    try {
      localStorage.setItem('ns-intro-seen-ever', '1');
      sessionStorage.setItem('ns-intro-seen-session', '1');
    } catch (e) {}

    state.show = true;
    state.startedAt = Date.now();

    var boot = document.createElement('style');
    boot.id = 'ns-intro-boot';
    boot.textContent =
      '[data-ns-splash]{display:flex!important}html{overflow:hidden!important}';
    document.head.appendChild(boot);

    state.fallbackTimer = window.setTimeout(function () {
      state.expired = true;
      var style = document.getElementById('ns-intro-boot');
      if (style) style.remove();
      var app = document.querySelectorAll(
        '.navbar, .main-wrapper, .footer, [class*="announcementBar"]'
      );
      for (var i = 0; i < app.length; i += 1) {
        var el = app[i];
        el.style.removeProperty('opacity');
        el.style.removeProperty('transform');
        el.style.removeProperty('transition');
      }
      var logos = document.querySelectorAll('.navbar__logo');
      for (var j = 0; j < logos.length; j += 1) {
        logos[j].style.removeProperty('opacity');
        logos[j].style.removeProperty('transition');
      }
      if (document.body) document.body.style.removeProperty('overflow');
    }, 9000);
  } catch (e) {}
})();`;

const config: Config = {
  title: 'NodeStone',
  tagline: '把 Minecraft 资源交给节点分发',
  favicon: 'img/favicon.ico',

  // Future flags, see https://docusaurus.io/docs/api/docusaurus-config#future
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },

  // 站点发布在 Cloudflare Pages 项目 nodestone（产物目录 build/）。
  // 对外域名是 nodest.one 区 apex 的 CNAME（摊平）：nodest.one -> nodestone.pages.dev
  // 域名改动要同步：这里 url + Cloudflare DNS 记录 + Pages 项目的 Custom domain
  url: 'https://nodest.one',
  baseUrl: '/',
  organizationName: 'NodeStoneDev',
  projectName: 'HomeSite',
  trailingSlash: false,

  onBrokenLinks: 'throw',

  i18n: {
    defaultLocale: 'zh-Hans',
    locales: ['zh-Hans'],
  },

  // 开场动画需要在首帧之前就给 <html> 打标记，避免正文闪一下再被遮罩盖住
  headTags: [
    {
      tagName: 'script',
      attributes: {},
      innerHTML: introBootScript,
    },
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          routeBasePath: 'docs',
          breadcrumbs: true,
          showLastUpdateTime: false,
        },
        blog: {
          routeBasePath: 'news',
          blogTitle: 'NodeStone 新闻',
          blogDescription: 'NodeStone 发布动态、协议版本与镜像接入公告。',
          postsPerPage: 10,
          blogSidebarTitle: '全部新闻',
          blogSidebarCount: 'ALL',
          showReadingTime: true,
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
            copyright: `Copyright © ${new Date().getFullYear()} NodeStone`,
          },
          onInlineTags: 'warn',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'img/nodestone-social-card.png',
    metadata: [
      {name: 'keywords', content: 'NodeStone, Minecraft, 启动器, BitTorrent v2, P2P, Compass, NCP'},
      {name: 'description', content: "NodeStone 让 Minecraft 文件同时从玩家节点、镜像和官方源下载，每个文件按哈希核对。"},
    ],
    colorMode: {
      defaultMode: 'light',
      disableSwitch: false,
      respectPrefersColorScheme: true,
    },
    announcementBar: {
      id: 'ncp-v012',
      content: 'NodeStone Compass Protocol <b>v0.12.0</b> 与 SDK <b>0.5.0</b> 已发布，<a href="/docs/compass/changelog">查看变更</a>',
      backgroundColor: '#EEF0F6',
      textColor: '#222A35',
      isCloseable: true,
    },
    navbar: {
      hideOnScroll: false,
      // logo 由 src/theme/Logo 用 NodestoneLogo 组件渲染（矢量），
      // 这里不再配置 logo.src/srcDark 位图。
      items: [
        {to: '/docs/sdk', label: '启动器开发', position: 'left'},
        {
          type: 'docSidebar',
          sidebarId: 'guideSidebar',
          position: 'left',
          label: '文档',
        },
        {to: '/news', label: '新闻', position: 'left'},
        {to: '/about', label: '关于', position: 'left'},
        {
          type: 'html',
          position: 'right',
          value:
            '<a class="nav-cta" href="/#start">开始使用</a>',
        },
      ],
    },
    footer: {
      style: 'dark',
      logo: {
        alt: 'NodeStone',
        src: 'brand/svg/nodestone-horizontal-plain-on-dark.svg',
        height: 34,
      },
      links: [
        {
          title: '玩家',
          items: [
            {label: '玩家指南', to: '/docs/players'},
            {label: '常见问题', to: '/docs/faq'},
            {label: '关于 NodeStone', to: '/about'},
          ],
        },
        {
          title: '启动器开发',
          items: [
            {label: 'SDK 总览', to: '/docs/sdk'},
            {label: '启动器接入指南', to: '/docs/sdk/integration'},
            {label: 'C ABI 参考', to: '/docs/sdk/c-api'},
          ],
        },
        {
          title: 'Compass 协议',
          items: [
            {label: 'Compass 总览', to: '/docs/compass'},
            {label: '协议规范', to: '/docs/compass/protocol'},
            {label: '客户端推荐实现', to: '/docs/compass/client'},
            {label: '服务端推荐实现', to: '/docs/compass/server'},
            {label: '变更日志', to: '/docs/compass/changelog'},
          ],
        },
        {
          title: '更多',
          items: [
            {label: '自建 Compass 源', to: '/docs/providers'},
            {label: '新闻', to: '/news'},
            {label: 'GitHub', to: 'https://github.com/NodeStoneDev'},
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} NodeStone. 文档与协议内容以 Apache-2.0 许可发布。`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.oneDark,
      additionalLanguages: ['bash', 'json', 'python', 'rust', 'ini'],
    },
    tableOfContents: {
      minHeadingLevel: 2,
      maxHeadingLevel: 4,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
