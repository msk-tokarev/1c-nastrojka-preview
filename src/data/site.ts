export const isProd = import.meta.env.SITE?.includes('xn--1--8kca8bgsjrgdm.xn--p1ai') ?? false;
export const isStaging = import.meta.env.SITE?.includes('github.io') ?? false;
export const baseUrl = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

export const SITE = {
  brandName: 'Ринат Кипкаев',
  brandRole: 'Архитектор 1С · 25 лет',
  legalName: 'ИП Кипкаев Ринат Тагирович',
  inn: '550407906450',
  ogrnip: 'указан в договоре и счёте (Омск)',
  prodDomainDisplay: 'https://1с-настройка.рф',
  prodDomainAscii: 'https://xn--1--8kca8bgsjrgdm.xn--p1ai',
  domain: (import.meta.env.SITE || 'https://xn--1--8kca8bgsjrgdm.xn--p1ai').replace(/\/$/, ''),
  phoneDisplay: '+7 (999) 454-73-00',
  phoneRaw: '+79994547300',
  descPrefix: '☎️ +7 999 454 7300.',
  telegramHandle: '@KipkaevRinat',
  telegramUrl: 'https://t.me/KipkaevRinat',
  email: '1c.kipkaev@gmail.com',
  address: {
    city: 'Омск',
    region: 'Омская область',
    street: 'ул. Учебная, д. 155',
    postalCode: '644046',
    country: 'RU',
    lat: 54.974684,
    lon: 73.394885,
  },
  hours: 'Пн–Пт, 9:00–19:00 (Омск, UTC+6)',
  rates: {
    hourly: 2800,
    supportMonthly: 25000,
    supportHours: 10,
    projectFrom: 80000,
  },
} as const;

/**
 * Формирует URL с учётом окружения:
 * - в production (1с-настройка.рф): абсолютный URL вида https://xn--1--8kca8bgsjrgdm.xn--p1ai/uslugi/
 * - в staging (GitHub Pages) и локально: относительный путь с префиксом BASE_URL
 */
export function href(path: string): string {
  if (!path) return baseUrl;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('tel:') || path.startsWith('mailto:') || path.startsWith('#')) {
    return path;
  }
  const clean = path.startsWith('/') ? path.slice(1) : path;
  if (isProd) {
    return `${SITE.prodDomainAscii}/${clean}`;
  }
  return `${baseUrl}${clean}`;
}

export function asset(path: string): string {
  const clean = path.startsWith('/') ? path.slice(1) : path;
  return `${baseUrl}${clean}`;
}

export function canonicalHref(path: string): string {
  const clean = path.startsWith('/') ? path.slice(1) : path;
  if (isProd) {
    return `${SITE.prodDomainAscii}/${clean}`;
  }
  return `${SITE.domain}${baseUrl}${clean}`;
}

export interface NavItem {
  label: string;
  href: string;
  children?: { label: string; href: string; note?: string }[];
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: 'Услуги 1С',
    href: '/uslugi/',
    children: [
      { label: 'Сопровождение и ИТС', href: '/uslugi/soprovozhdenie/', note: 'от 25 000 ₽/мес' },
      { label: 'Доработка и БСП (.cfe)', href: '/uslugi/dorabotka/', note: 'от 2 800 ₽/ч' },
      { label: 'Отчёты СКД и обработки', href: '/uslugi/otchety-obrabotki/', note: 'от 5 600 ₽' },
      { label: 'Обновление 1С', href: '/uslugi/obnovlenie/', note: 'без потери доработок' },
      { label: 'Серверы и администрирование', href: '/uslugi/nastrojka-administrirovanie/', note: 'SQL / PostgreSQL / RLS' },
      { label: '1С-ЭДО и Контур.Диадок', href: '/uslugi/nastrojka-edo/', note: 'УКЭП, МЧД, роуминг' },
      { label: 'Интеграции и REST API', href: '/uslugi/integraciya-obmen/', note: 'сайт, CRM, маркетплейсы' },
      { label: 'Перенос данных и 7.7 → 8.3', href: '/uslugi/perenos-dannyh/', note: 'КД 2.0 и сверка ОСВ' },
      { label: 'Аудит 1С и разработка ТЗ', href: '/uslugi/audit-konsultacii/', note: 'экспресс-аудит 0 ₽' },
    ],
  },
  {
    label: 'Конфигурации',
    href: '/konfiguracii/',
    children: [
      { label: '1С:Бухгалтерия 8 (БП 3.0)', href: '/konfiguracii/1c-buhgalteriya/', note: 'Базовая / ПРОФ / КОРП' },
      { label: '1С:Управление торговлей 11 / 10.3', href: '/konfiguracii/1c-upravlenie-torgovlej/', note: 'опт, склад, интеграции' },
      { label: '1С:ERP Управление предприятием 2.5', href: '/konfiguracii/1c-erp/', note: 'производство и финансы' },
      { label: '1С:Зарплата и управление персоналом 3.1', href: '/konfiguracii/1c-zup/', note: 'ПРОФ / КОРП, СЭДО' },
      { label: '1С:Комплексная автоматизация 2.5', href: '/konfiguracii/1c-kompleksnaya-avtomatizaciya/', note: 'единая база учёта' },
      { label: '1С:Управление автотранспортом', href: '/konfiguracii/1c-uat/', note: 'ГЛОНАСС, ГСМ, ЭПД' },
    ],
  },
  {
    label: 'Решения',
    href: '/resheniya/',
    children: [
      { label: 'Онлайн-кассы 54-ФЗ и ОФД', href: '/resheniya/onlajn-kassy-54fz/', note: 'регистрация и ФФД 1.2' },
      { label: 'Маркировка «Честный ЗНАК»', href: '/resheniya/markirovka-chestnyj-znak/', note: 'DataMatrix, УПД, ТСД' },
      { label: 'Торговое оборудование и ТСД', href: '/resheniya/torgovoe-oborudovanie/', note: 'сканеры, весы, принтеры' },
      { label: 'Внедрение БИТ.Финанс', href: '/resheniya/bit-finans/', note: 'казначейство и БДДС' },
      { label: 'Внедрение БИТ.Строительство', href: '/resheniya/bit-stroitelstvo/', note: 'КС-2, КС-3, М-29' },
    ],
  },
  { label: 'Цены', href: '/ceny/' },
  { label: 'Блог и кейсы', href: '/blog/' },
  { label: 'Контакты', href: '/kontakty/' },
];
