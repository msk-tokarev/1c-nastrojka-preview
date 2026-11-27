export type CalcMode = 'general' | 'support' | 'update' | 'erp' | 'migration' | 'marking' | 'kkt';

export interface TableBlock {
  caption: string;
  headers: string[];
  rows: (string | { text: string; href?: string })[][];
}

export interface Crumb {
  name: string;
  href: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface DiagramStep {
  title: string;
  detail: string;
}
