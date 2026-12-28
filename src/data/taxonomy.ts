import type { BranchId, FpaTopicId } from '../types/exam'

export interface TopicMeta {
  id: FpaTopicId
  title: string
  shortTitle: string
  description: string
}

export interface BranchMeta {
  id: BranchId
  title: string
  shortTitle: string
}

export const FPA_TOPICS: TopicMeta[] = [
  {
    id: 'basics-status',
    title: 'Основы адвокатуры и статус адвоката',
    shortTitle: 'Статус адвоката',
    description: 'Цели, принципы, приобретение, приостановление, прекращение статуса, присяга, стажёр и помощник',
  },
  {
    id: 'inquiry-powers',
    title: 'Полномочия, адвокатский запрос и опрос',
    shortTitle: 'Запрос и полномочия',
    description: 'Ст. 6 и 6.1 63-ФЗ, Приказ Минюста № 288, Стандарт адвокатских запросов, опрос лиц, привлечение специалиста',
  },
  {
    id: 'secrecy',
    title: 'Адвокатская тайна и гарантии независимости',
    shortTitle: 'Адвокатская тайна',
    description: 'Ст. 8 63-ФЗ, ст. 6 КПЭА, адвокатское производство, обыск/выемка (ст. 450.1 УПК РФ)',
  },
  {
    id: 'forms-org',
    title: 'Формы адвокатских образований',
    shortTitle: 'Формы образований',
    description: 'Кабинет, коллегия, бюро, юридическая консультация, филиалы, партнёрский договор',
  },
  {
    id: 'agreement-fee',
    title: 'Соглашение об оказании помощи и гонорар',
    shortTitle: 'Соглашение и гонорар',
    description: 'Ст. 25 63-ФЗ, ст. 16 КПЭА, существенные условия, гонорар успеха, проф. расходы, ордер',
  },
  {
    id: 'chambers-fpa',
    title: 'Органы адвокатских палат и ФПА РФ',
    shortTitle: 'Палаты и ФПА',
    description: 'Собрание, конференция, Совет, Квалификационная комиссия, Съезд, КЭС, ротация, КИС АР',
  },
  {
    id: 'ethics-kpea',
    title: 'Кодекс профессиональной этики адвоката',
    shortTitle: 'Этика (КПЭА)',
    description: 'Обязанности, запреты, отношения с доверителем, судом, коллегами, информация и реклама',
  },
  {
    id: 'discipline',
    title: 'Дисциплинарное производство',
    shortTitle: 'Дисциплинарка',
    description: 'Поводы, стадии, Квалифкомиссия, Совет, меры ответственности, обжалование в ФПА, сроки хранения',
  },
  {
    id: 'standards-rules',
    title: 'Стандарты ФПА, обучение и поведение в Интернете',
    shortTitle: 'Стандарты ФПА',
    description: 'Стандарт защиты по уголовным делам, Порядок назначения защитников, обучение, БЮП, правила в сети',
  },
  {
    id: 'kes-charter',
    title: 'Разъяснения КЭС ФПА, Хартия и Резолюции',
    shortTitle: 'Разъяснения КЭС',
    description: 'Разъяснения Комиссии по этике и стандартам, Хартия основополагающих принципов, Резолюции Съезда',
  },
]

export const LAW_BRANCHES: BranchMeta[] = [
  { id: 'advocacy-ethics', title: 'Адвокатура, статус и этика', shortTitle: 'Адвокатура' },
  { id: 'civil-law', title: 'Гражданское право', shortTitle: 'Гражданское' },
  { id: 'arbitrazh-process', title: 'Арбитражный процесс', shortTitle: 'АПК РФ' },
  { id: 'civil-process', title: 'Гражданский процесс', shortTitle: 'ГПК РФ' },
  { id: 'criminal-law', title: 'Уголовное право', shortTitle: 'УК РФ' },
  { id: 'criminal-process', title: 'Уголовный процесс', shortTitle: 'УПК РФ' },
  { id: 'bankruptcy', title: 'Банкротство (127-ФЗ)', shortTitle: 'Банкротство' },
  { id: 'labor-law', title: 'Трудовое право', shortTitle: 'Трудовое' },
  { id: 'family-law', title: 'Семейное право', shortTitle: 'Семейное' },
  { id: 'admin-koap-kas', title: 'КоАП РФ и КАС РФ', shortTitle: 'КоАП / КАС' },
  { id: 'tax-law', title: 'Налоговое право', shortTitle: 'Налоги' },
  { id: 'constitutional', title: 'Конституционный Суд РФ', shortTitle: 'КС РФ' },
]

export const FPA_TOPIC_MAP = Object.fromEntries(
  FPA_TOPICS.map((t) => [t.id, t]),
) as Record<FpaTopicId, TopicMeta>

export const LAW_BRANCH_MAP = Object.fromEntries(
  LAW_BRANCHES.map((b) => [b.id, b]),
) as Record<BranchId, BranchMeta>
