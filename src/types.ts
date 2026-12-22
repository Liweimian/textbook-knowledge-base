export const stages = ['小学', '初中', '高中'] as const
export const courseTypes = ['必修', '选修'] as const
export const bookStatuses = ['上线', '草稿'] as const
export const terms = ['上册', '下册'] as const

export type Stage = (typeof stages)[number]
export type CourseType = (typeof courseTypes)[number]
export type BookStatus = (typeof bookStatuses)[number]
export type Term = (typeof terms)[number]

export const subjectsByStage: Record<Stage, string[]> = {
  小学: ['数学', '语文', '英语', '科学', '道德与法治'],
  初中: ['数学', '语文', '英语', '物理', '化学', '生物', '地理', '历史', '道德与法治'],
  高中: ['数学', '物理', '化学', '英语', '语文', '生物', '历史', '地理', '思想政治', '信息技术', '通用技术'],
}

export const resourceKinds = ['知识点', '试卷', '题单', '题目', '印刷品'] as const
export type ResourceKind = (typeof resourceKinds)[number]
export interface ResourceItem { id: string; name: string; status?: BookStatus }
export type NodeLinks = Partial<Record<ResourceKind, ResourceItem[]>>
export interface NodeFields {
  type?: '正式章节' | '补充章节'
  hours?: number
  status?: BookStatus
  entryOrder?: number
  links?: NodeLinks
}

export interface Edition {
  id: string
  stage: Stage
  subject: string
  name: string
  year: number
}

export interface Section extends NodeFields {
  id: string
  title: string
}

export interface Chapter extends NodeFields {
  id: string
  title: string
  sections: Section[]
}

export interface Book {
  id: string
  editionId: string
  stage: Stage
  subject: string
  courseType?: CourseType
  /** 高中填写完整册数名称，如“必修第一册”“选择性必修第二册”“选修1-1”。 */
  volume: string
  grade?: string
  term?: Term
  /** 保留旧版教材的原有册名，年级和上下册继续使用规范字段筛选。 */
  sourceTitle?: string
  status: BookStatus
  updatedAt: string
  chapters: Chapter[]
}

export interface CatalogData {
  editions: Edition[]
  books: Book[]
}
