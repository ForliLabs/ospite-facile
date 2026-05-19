import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const config: Config = {
  title: 'Ospite Facile',
  tagline: 'Italian short-term rental management — compliant, automated, calm.',
  favicon: 'img/favicon.svg',

  future: {
    v4: true,
  },

  url: 'https://ospitefacile.it',
  baseUrl: '/',

  organizationName: 'ForliLabs',
  projectName: 'ospite-facile',

  onBrokenLinks: 'warn',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          routeBasePath: 'docs',
          editUrl:
            'https://github.com/ForliLabs/ospite-facile/tree/main/website/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        indexBlog: false,
        docsRouteBasePath: '/docs',
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
      },
    ],
  ],

  themeConfig: {
    image: 'img/social-card.svg',
    colorMode: {
      defaultMode: 'dark',
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'Ospite Facile',
      logo: {
        alt: 'Ospite Facile',
        src: 'img/logo.svg',
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'docsSidebar',
          position: 'left',
          label: 'Docs',
        },
        {to: '/docs/getting-started', label: 'Quick Start', position: 'left'},
        {to: '/docs/api/overview', label: 'API', position: 'left'},
        {to: '/docs/compliance/overview', label: 'Compliance', position: 'left'},
        {to: '/docs/changelog', label: 'Changelog', position: 'right'},
        {
          href: 'https://github.com/ForliLabs/ospite-facile',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Product',
          items: [
            {label: 'Quick Start', to: '/docs/getting-started'},
            {label: 'Core Concepts', to: '/docs/concepts/architecture'},
            {label: 'Guides', to: '/docs/guides/connect-airbnb'},
            {label: 'API Reference', to: '/docs/api/overview'},
          ],
        },
        {
          title: 'Compliance',
          items: [
            {label: 'Alloggiati Web', to: '/docs/compliance/alloggiati-web'},
            {label: 'CIN', to: '/docs/compliance/cin'},
            {label: 'Tassa di Soggiorno', to: '/docs/compliance/tourist-tax'},
            {label: 'ISTAT C/59', to: '/docs/compliance/istat'},
          ],
        },
        {
          title: 'Community',
          items: [
            {label: 'GitHub', href: 'https://github.com/ForliLabs/ospite-facile'},
            {label: 'Discussions', href: 'https://github.com/ForliLabs/ospite-facile/discussions'},
            {label: 'Issues', href: 'https://github.com/ForliLabs/ospite-facile/issues'},
            {label: 'Contributing', to: '/docs/community/contributing'},
          ],
        },
        {
          title: 'More',
          items: [
            {label: 'Changelog', to: '/docs/changelog'},
            {label: 'FAQ', to: '/docs/faq'},
            {label: 'Troubleshooting', to: '/docs/troubleshooting'},
            {label: 'Roadmap', to: '/docs/roadmap'},
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} ForliLabs · Ospite Facile is built in Romagna 🇮🇹`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash', 'json', 'typescript', 'tsx', 'sql', 'yaml', 'docker'],
    },
    mermaid: {
      theme: {light: 'neutral', dark: 'dark'},
    },
  } satisfies Preset.ThemeConfig,

  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },
  themes: ['@docusaurus/theme-mermaid'],
};

export default config;
