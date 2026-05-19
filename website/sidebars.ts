import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  docsSidebar: [
    'introduction',
    'getting-started',
    {
      type: 'category',
      label: 'Core Concepts',
      collapsed: false,
      items: [
        'concepts/architecture',
        'concepts/data-model',
        'concepts/booking-lifecycle',
        'concepts/multi-tenancy',
      ],
    },
    {
      type: 'category',
      label: 'Guides',
      items: [
        'guides/connect-airbnb',
        'guides/direct-booking-site',
        'guides/automate-messaging',
        'guides/dynamic-pricing',
        'guides/cleaning-operations',
        'guides/smart-locks',
      ],
    },
    {
      type: 'category',
      label: 'Compliance',
      items: [
        'compliance/overview',
        'compliance/alloggiati-web',
        'compliance/cin',
        'compliance/tourist-tax',
        'compliance/istat',
        'compliance/gdpr',
      ],
    },
    {
      type: 'category',
      label: 'API Reference',
      items: [
        'api/overview',
        'api/authentication',
        'api/bookings',
        'api/properties',
        'api/compliance',
        'api/webhooks',
      ],
    },
    {
      type: 'category',
      label: 'Configuration',
      items: [
        'configuration/environment',
        'configuration/deployment',
        'configuration/integrations',
      ],
    },
    {
      type: 'category',
      label: 'Community',
      items: [
        'community/contributing',
        'community/code-of-conduct',
        'community/support',
      ],
    },
    'comparison',
    'troubleshooting',
    'faq',
    'roadmap',
    'changelog',
  ],
};

export default sidebars;
