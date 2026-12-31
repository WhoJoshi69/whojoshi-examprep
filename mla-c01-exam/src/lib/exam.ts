import catalog from "@/data/catalog.json"

export type Question = {
  id: number
  type: "choice" | "match"
  text: string
  /** Shown in place of each //IMG// marker in the text. */
  images: string[]
  explanation: string
  url: string
  options: { key: string; text: string }[]
  slots?: string[]
  /** Option keys. Order matters only for "match" questions (one per slot). */
  answer: string[]
  votes: { answer: string; percent: number }[]
  comments: { text: string; upvotes: number }[]
}

export type ExamInfo = {
  slug: string
  provider: string
  name: string
  /** Friendly title for exams the source only names by code. */
  title?: string
  questions: number
  /** Questions left out because the source has no gradable options. */
  skipped: number
  format?: { questions: number; minutes: number; pass: number }
}

export type Exam = ExamInfo & {
  list: Question[]
  byId: Map<number, Question>
}

export type Mode = "exam" | "practice"

export type Session = {
  id: string
  mode: Mode
  questionIds: number[]
  answers: Record<number, string[]>
  flagged: number[]
  /** Practice mode: questions whose answer has been revealed. */
  checked: number[]
  index: number
  elapsed: number
  limit: number | null
  finished: boolean
}

export type Attempt = {
  id: string
  exam: string
  mode: Mode
  date: string
  correct: number
  total: number
  elapsed: number
}

export const EXAMS = catalog as ExamInfo[]
const infoBySlug = new Map(EXAMS.map((exam) => [exam.slug, exam]))
export const getExamInfo = (slug: string) => infoBySlug.get(slug)

export const examTitle = (exam: ExamInfo) =>
  exam.title ? `${exam.title} (${exam.name})` : exam.name

export async function fetchExam(info: ExamInfo, signal: AbortSignal) {
  const response = await fetch(
    `${import.meta.env.BASE_URL}exams/${info.slug}.json`,
    { signal }
  )
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const list = (await response.json()) as Question[]
  return { ...info, list, byId: new Map(list.map((q) => [q.id, q])) } as Exam
}

const DEFAULT_PACE = 120

export const secondsPerQuestion = ({ format }: ExamInfo) =>
  format ? (format.minutes * 60) / format.questions : DEFAULT_PACE

function shuffled<T>(items: T[]) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function createSession(
  exam: Exam,
  options: {
    mode: Mode
    count: number
    shuffle: boolean
    from?: number[]
  }
): Session {
  const pool = options.from ?? exam.list.map((q) => q.id)
  const questionIds = (options.shuffle ? shuffled(pool) : pool).slice(
    0,
    options.count
  )
  return {
    id: String(Date.now()),
    mode: options.mode,
    questionIds,
    answers: {},
    flagged: [],
    checked: [],
    index: 0,
    elapsed: 0,
    limit:
      options.mode === "exam"
        ? Math.round(questionIds.length * secondsPerQuestion(exam))
        : null,
    finished: false,
  }
}

export function isAnswered(q: Question, given: string[] = []) {
  return given.filter(Boolean).length === q.answer.length
}

export function isCorrect(q: Question, given: string[] = []) {
  if (!isAnswered(q, given)) return false
  return q.type === "match"
    ? q.answer.every((key, i) => given[i] === key)
    : q.answer.every((key) => given.includes(key))
}

export function countCorrect(exam: Exam, session: Session) {
  return session.questionIds.filter((id) =>
    isCorrect(exam.byId.get(id)!, session.answers[id])
  ).length
}

const PERCENT_TARGET = 70

/**
 * AWS exams use a linear estimate on the 100-1000 scale (the real conversion
 * is unpublished). Every other exam is a plain percentage against 70%.
 */
export function grade(exam: ExamInfo, correct: number, total: number) {
  const ratio = total ? correct / total : 0
  const scale = exam.format
    ? { min: 100, max: 1000, target: exam.format.pass, unit: "" }
    : { min: 0, max: 100, target: PERCENT_TARGET, unit: "%" }
  // Rounded down so a score just short of the target never displays as a pass.
  const score = Math.floor(scale.min + (scale.max - scale.min) * ratio + 1e-9)
  return { ...scale, score, passed: score >= scale.target }
}

export function formatClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0")
  const ss = String(s % 60).padStart(2, "0")
  return s >= 3600 ? `${Math.floor(s / 3600)}:${mm}:${ss}` : `${mm}:${ss}`
}

export function load<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? (JSON.parse(value) as T) : fallback
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage may be full or blocked; the exam still works without resume.
  }
}
