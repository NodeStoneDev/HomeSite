import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const sidebars: SidebarsConfig = {
  guideSidebar: [
    {
      type: 'category',
      label: '开始了解',
      collapsible: false,
      items: ['intro', 'players', 'faq'],
    },
    {
      type: 'category',
      label: '启动器开发',
      collapsible: false,
      items: [
        'sdk/index',
        'sdk/integration',
        'sdk/client-guide',
        'sdk/java',
        'sdk/dotnet',
        'sdk/c-api',
        'sdk/async-api',
        'sdk/seeding',
        'sdk/architecture',
        {
          type: 'category',
          label: '设计文档',
          collapsible: true,
          items: [
            'sdk/design/resolution',
            'sdk/design/manifest',
            'sdk/design/protocol-mapping',
            'sdk/design/multi-provider',
            'sdk/design/download-scheduler',
            'sdk/design/http-stack',
            'sdk/design/webseed',
          ],
        },
        {
          type: 'category',
          label: 'SDK 内部',
          collapsible: true,
          items: [
            'sdk/internals/building',
            'sdk/internals/testing',
            'sdk/internals/release-playbook',
            'sdk/internals/reproducible-build',
            'sdk/internals/libtorrent-patch',
            'sdk/internals/openssl-minimal',
            'sdk/internals/real-network-acceptance',
            'sdk/internals/roadmap',
          ],
        },
      ],
    },
    {
      type: 'category',
      label: 'Compass 协议',
      collapsible: false,
      items: [
        'compass/index',
        'compass/overview',
        'compass/protocol',
        'compass/client',
        'compass/server',
        'compass/namespaces',
        'compass/mirrors',
        'compass/deterministic-packaging',
        'compass/pending',
        'compass/changelog',
      ],
    },
    {
      type: 'category',
      label: '自建 Compass 源',
      collapsible: false,
      items: [
        'providers/index',
        'providers/magneticflux',
        'providers/magneticflux-worker',
        'providers/tongstone',
      ],
    },
  ],
};

export default sidebars;
