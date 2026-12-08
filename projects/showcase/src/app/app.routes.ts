import { Routes } from '@angular/router';
import { TABS } from './catalog';

const pending = TABS.filter((t) => t.progress === 'pending').map((t) => ({
  path: t.id,
  title: `${t.label} · Naif`,
  data: { tabId: t.id },
  loadComponent: () => import('./pages/pending.page').then((m) => m.PendingPage),
}));

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Naif',
    loadComponent: () => import('./pages/home.page').then((m) => m.HomePage),
  },
  {
    path: 'durum',
    title: 'Durum · Naif',
    loadComponent: () => import('./pages/status.page').then((m) => m.StatusPage),
  },
  {
    path: 'temel',
    title: 'Temel · Naif',
    loadComponent: () => import('./pages/temel.page').then((m) => m.TemelPage),
  },
  {
    path: 'ikonlar',
    title: 'İkonlar · Naif',
    loadComponent: () => import('./pages/icons.page').then((m) => m.IconsPage),
  },
  {
    path: 'kontroller',
    title: 'Kontroller · Naif',
    loadComponent: () => import('./pages/controls.page').then((m) => m.ControlsPage),
  },
  {
    path: 'katmanlar',
    title: 'Katmanlar · Naif',
    loadComponent: () => import('./pages/layers.page').then((m) => m.LayersPage),
  },
  {
    path: 'kabuk',
    title: 'Kabuk · Naif',
    loadComponent: () => import('./pages/shell.page').then((m) => m.ShellPage),
  },
  {
    path: 'kartlar',
    title: 'Nesne kartları · Naif',
    loadComponent: () => import('./pages/cards.page').then((m) => m.CardsPage),
  },
  {
    path: 'datagrid',
    title: 'Datagrid · Naif',
    loadComponent: () => import('./pages/datagrid.page').then((m) => m.DatagridPage),
  },
  {
    path: 'agac',
    title: 'Ağaç · Naif',
    loadComponent: () => import('./pages/tree.page').then((m) => m.TreePage),
  },
  {
    path: 'durumlar',
    title: 'Durumlar · Naif',
    loadComponent: () => import('./pages/states.page').then((m) => m.StatesPage),
  },
  {
    path: 'grafikler',
    title: 'Grafikler · Naif',
    loadComponent: () => import('./pages/charts.page').then((m) => m.ChartsPage),
  },
  {
    path: 'ornekler',
    title: 'Örnekler · Naif',
    loadComponent: () => import('./pages/examples.page').then((m) => m.ExamplesPage),
  },
  ...pending,
  { path: '**', redirectTo: '' },
];
