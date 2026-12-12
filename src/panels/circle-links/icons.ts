import BackupRestore from 'mdi-material-ui/BackupRestore';
import CloudOutline from 'mdi-material-ui/CloudOutline';
import Cog from 'mdi-material-ui/Cog';
import Console from 'mdi-material-ui/Console';
import Database from 'mdi-material-ui/Database';
import Dns from 'mdi-material-ui/Dns';
import Docker from 'mdi-material-ui/Docker';
import Git from 'mdi-material-ui/Git';
import Lan from 'mdi-material-ui/Lan';
import LinkVariant from 'mdi-material-ui/LinkVariant';
import MonitorDashboard from 'mdi-material-ui/MonitorDashboard';
import Nas from 'mdi-material-ui/Nas';
import Pulse from 'mdi-material-ui/Pulse';
import Router from 'mdi-material-ui/Router';
import Rss from 'mdi-material-ui/Rss';
import Server from 'mdi-material-ui/Server';
import ShieldOutline from 'mdi-material-ui/ShieldOutline';
import ViewDashboardOutline from 'mdi-material-ui/ViewDashboardOutline';
import Web from 'mdi-material-ui/Web';
import Wifi from 'mdi-material-ui/Wifi';

export const linkIcons = {
  server: { label: 'Server', component: Server },
  storage: { label: 'NAS / Storage', component: Nas },
  router: { label: 'Router', component: Router },
  network: { label: 'Network', component: Lan },
  wifi: { label: 'Wi-Fi', component: Wifi },
  container: { label: 'Container', component: Docker },
  monitoring: { label: 'Monitoring', component: MonitorDashboard },
  shield: { label: 'Shield / Security', component: ShieldOutline },
  dns: { label: 'DNS', component: Dns },
  rss: { label: 'RSS', component: Rss },
  database: { label: 'Database', component: Database },
  terminal: { label: 'Terminal', component: Console },
  settings: { label: 'Settings', component: Cog },
  cloud: { label: 'Cloud', component: CloudOutline },
  globe: { label: 'Globe', component: Web },
  activity: { label: 'Activity', component: Pulse },
  dashboard: { label: 'Dashboard', component: ViewDashboardOutline },
  backup: { label: 'Backup', component: BackupRestore },
  git: { label: 'Git', component: Git },
  link: { label: 'Link', component: LinkVariant },
};

export type LinkIcon = keyof typeof linkIcons;
