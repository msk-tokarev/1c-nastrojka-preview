import type { ImageMetadata } from 'astro';

import kipkaevPlatform from '../assets/certificates/1c-prof-kipkaev-platforma-83.jpg';
import pilyushenkoSpec from '../assets/certificates/1c-spec-pilyushenko-platforma-8.png';
import pilyushenkoPlatform from '../assets/certificates/1c-prof-pilyushenko-platforma-83.png';
import pilyushenkoSkd from '../assets/certificates/1c-edu-pilyushenko-skd.png';
import pilyushenkoBsp from '../assets/certificates/1c-edu-pilyushenko-bsp.png';
import pilyushenkoExt from '../assets/certificates/1c-edu-pilyushenko-rasshireniya.png';
import pilyushenkoZupDev from '../assets/certificates/1c-edu-pilyushenko-zup-dev.png';
import pilyushenkoZupCalc from '../assets/certificates/1c-edu-pilyushenko-zup-calc.png';

export interface CertificateItem {
  id: string;
  image: ImageMetadata;
  level: string;
  isHighlight?: boolean;
  title: string;
  holder: string;
  regNumber: string;
  date: string;
  issuer: string;
  alt: string;
}

export const CERTIFICATES: CertificateItem[] = [
  {
    id: 'kipkaev-prof-83',
    image: kipkaevPlatform,
    level: '1С:Профессионал',
    isHighlight: true,
    title: 'Знание основных механизмов платформы «1С:Предприятие 8.3»',
    holder: 'Кипкаев Ринат Тагирович',
    regNumber: 'ПП880118407',
    date: '09.12.2019',
    issuer: 'ООО «1С»',
    alt: 'Сертификат 1С:Профессионал Кипкаева Рината Тагировича по платформе 1С:Предприятие 8.3, № ПП880118407',
  },
  {
    id: 'pilyushenko-spec-8',
    image: pilyushenkoSpec,
    level: '1С:Специалист',
    isHighlight: true,
    title: 'Разработка и модификация прикладных решений на платформе «1С:Предприятие 8»',
    holder: 'Пилюшенко Святослав Святославович',
    regNumber: 'CS73176',
    date: '27.09.2021',
    issuer: 'ООО «1С»',
    alt: 'Сертификат 1С:Специалист Пилюшенко Святослава Святославовича по разработке на платформе 1С:Предприятие 8, № CS73176',
  },
  {
    id: 'pilyushenko-prof-83',
    image: pilyushenkoPlatform,
    level: '1С:Профессионал',
    isHighlight: true,
    title: 'Знание основных механизмов платформы «1С:Предприятие 8.3»',
    holder: 'Пилюшенко Святослав Святославович',
    regNumber: 'ПП880118408',
    date: '07.12.2019',
    issuer: 'ООО «1С»',
    alt: 'Сертификат 1С:Профессионал Пилюшенко Святослава Святославовича по платформе 1С:Предприятие 8.3, № ПП880118408',
  },
  {
    id: 'pilyushenko-skd',
    image: pilyushenkoSkd,
    level: 'Повышение квалификации',
    title: '«1С:Предприятие 8.3». Механизм системы компоновки данных (СКД), 40 ч',
    holder: 'Пилюшенко Святослав Святославович',
    regNumber: 'DK318057',
    date: '28.02.2025',
    issuer: 'ЧОУ ДПО «1С-Образование»',
    alt: 'Удостоверение 1С-Образование по СКД Пилюшенко Святослава Святославовича, № DK318057',
  },
  {
    id: 'pilyushenko-bsp',
    image: pilyushenkoBsp,
    level: 'Свидетельство 1С',
    title: 'Использование библиотеки стандартных подсистем (БСП) при разработке, 12 ч',
    holder: 'Пилюшенко Святослав Святославович',
    regNumber: 'DK324280',
    date: '03.04.2025',
    issuer: 'ЧОУ ДПО «1С-Образование»',
    alt: 'Свидетельство 1С-Образование по БСП Пилюшенко Святослава Святославовича, № DK324280',
  },
  {
    id: 'pilyushenko-ext',
    image: pilyushenkoExt,
    level: 'Свидетельство 1С',
    title: 'Механизм расширений в системе «1С:Предприятие 8», 8 ч',
    holder: 'Пилюшенко Святослав Святославович',
    regNumber: 'DK63384',
    date: '17.10.2021',
    issuer: 'ЧОУ ДПО «1С-Образование»',
    alt: 'Свидетельство 1С-Образование по механизму расширений Пилюшенко Святослава Святославовича, № DK63384',
  },
  {
    id: 'pilyushenko-zup-dev',
    image: pilyushenkoZupDev,
    level: 'Повышение квалификации',
    title: 'Конфигурирование подсистем расчёта зарплаты и управления персоналом в 1С 8, 24 ч',
    holder: 'Пилюшенко Святослав Святославович',
    regNumber: 'DK138981',
    date: '14.04.2023',
    issuer: 'ЧОУ ДПО «1С-Образование»',
    alt: 'Удостоверение 1С-Образование по конфигурированию ЗУП Пилюшенко Святослава Святославовича, № DK138981',
  },
  {
    id: 'pilyushenko-zup-calc',
    image: pilyushenkoZupCalc,
    level: 'Повышение квалификации',
    title: 'Рассчитываем зарплату в программе «1С:Зарплата и управление персоналом», 32 ч',
    holder: 'Пилюшенко Святослав Святославович',
    regNumber: 'DK129600',
    date: '12.03.2023',
    issuer: 'ЧОУ ДПО «1С-Образование»',
    alt: 'Удостоверение 1С-Образование по расчёту зарплаты в 1С:ЗУП Пилюшенко Святослава Святославовича, № DK129600',
  },
];
