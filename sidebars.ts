import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const sidebars: SidebarsConfig = {
  guideSidebar: [
    {
      type: 'category',
      label: '开始了解',
      collapsible: false,
      items: ['intro', 'architecture', 'faq'],
    },
    {
      type: 'category',
      label: '启动器开发',
      collapsible: false,
      items: ['sdk/integration'],
    },
    {
      type: 'category',
      label: '自建与镜像',
      collapsible: false,
      items: ['guides/self-hosted-mirror'],
    },
    {
      type: 'category',
      label: 'Compass Protocol (NCP)',
      collapsible: true,
      items: [
        'compass/overview',
        'compass/protocol',
        'compass/client',
        'compass/server',
        'compass/changelog',
      ],
    },
  ],
};

export default sidebars;
