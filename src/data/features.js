// Verified 2026-09-15 directly against hiroshi-007/Compass-Universal-linux-appstore
// (main.js + index.html), not against README claims or release notes, which
// were found to overstate some features. Tiers: implemented | partial | planned.

export const TAGLINE = 'One store. Multiple sources. Any Linux distro.';

export const PACKAGE_MANAGERS = [
  { id: 'apt', label: 'APT', tier: 'implemented' },
  { id: 'dnf', label: 'DNF', tier: 'implemented' },
  { id: 'yum', label: 'YUM', tier: 'implemented' },
  { id: 'pacman', label: 'Pacman', tier: 'implemented' },
  { id: 'zypper', label: 'Zypper', tier: 'implemented' },
  { id: 'apk', label: 'APK', tier: 'implemented' },
  { id: 'xbps', label: 'XBPS', tier: 'implemented' },
  { id: 'flatpak', label: 'Flatpak', tier: 'implemented' },
  { id: 'snap', label: 'Snap', tier: 'partial' }
];

export const FEATURES = [
  {
    id: 'distro-independent',
    title: 'Distro-independent',
    tier: 'implemented',
    description: 'Detects the native package manager across Debian, Ubuntu, Fedora, Arch, openSUSE, Alpine and more, and adapts automatically.'
  },
  {
    id: 'unified-search',
    title: 'Unified search',
    tier: 'implemented',
    description: 'Search once, across every source available on your system, instead of checking each software center separately.'
  },
  {
    id: 'flatpak',
    title: 'Flatpak support',
    tier: 'implemented',
    description: 'Flatpak apps are searched, installed and removed alongside native packages, no separate tool required.'
  },
  {
    id: 'snap',
    title: 'Snap support',
    tier: 'partial',
    description: 'Snap search and installs work today. Deeper integration — automatic snapd setup, menu shortcuts for installed snaps — is still being hardened.'
  },
  {
    id: 'caching',
    title: 'Local caching',
    tier: 'implemented',
    description: 'Package data is cached to disk so browsing and repeat searches start fast instead of re-querying every source each time.'
  },
  {
    id: 'progress',
    title: 'Install progress',
    tier: 'implemented',
    description: 'Live progress with dependency and package counters while an install runs.'
  },
  {
    id: 'library-management',
    title: 'Library & system-package management',
    tier: 'implemented',
    description: 'A dedicated view for installed libraries and system packages, kept separate from your everyday apps.'
  },
  {
    id: 'install-controls',
    title: 'Pause / resume / cancel installs',
    tier: 'planned',
    description: 'Fine-grained control over an in-progress install is on the roadmap; today an install runs to completion or failure.'
  },
  {
    id: 'cleanup',
    title: 'System cleanup tools',
    tier: 'planned',
    description: 'Unused-app detection and cache/temp-file clearing are planned; not present in the app yet.'
  }
];

export const PLANNED = [
  'Better application metadata and icons',
  'Application deduplication',
  'Provider selection when an app is available from multiple sources',
  'AppImage support',
  'Application updates',
  'Ratings and reviews',
  'More accurate categorization',
  'Faster indexing and search',
  'Improved support for immutable Linux distributions'
];

export const LINKS = {
  releases: 'https://github.com/hiroshi-007/Compass-Universal-linux-appstore/releases/latest',
  repo: 'https://github.com/hiroshi-007/Compass-Universal-linux-appstore',
  websiteRepo: 'https://github.com/hiroshi-007/Compass-website'
};
