import { useEffect, useState, useSyncExternalStore } from "react"

import { Brand } from "@/components/brand"
import { ExamScreen } from "@/components/exam-screen"
import { PickerScreen } from "@/components/picker-screen"
import { ResultsScreen } from "@/components/results-screen"
import { SetupScreen } from "@/components/setup-screen"
import { Button } from "@/components/ui/button"
import {
  countCorrect,
  fetchExam,
  getExamInfo,
  load,
  save,
  type Attempt,
  type Exam,
  type ExamInfo,
  type Session,
} from "@/lib/exam"

const SESSIONS_KEY = "examprep:sessions"
const ATTEMPTS_KEY = "examprep:attempts"
const ATTEMPTS_PER_EXAM = 10

// Progress saved before the site covered more than one exam.
const MLA_SLUG =
  "amazon-aws-certified-machine-learning-engineer-associate-mla-c01"

function loadSessions(): Record<string, Session> {
  const old = load<Session | null>("mla-c01:session", null)
  const initial: Record<string, Session> = old ? { [MLA_SLUG]: old } : {}
  return load(SESSIONS_KEY, initial)
}

function loadAttempts(): Attempt[] {
  const old = load<Omit<Attempt, "exam">[]>("mla-c01:attempts", [])
  return load(
    ATTEMPTS_KEY,
    old.map((attempt) => ({ ...attempt, exam: MLA_SLUG }))
  )
}

function subscribeToHash(callback: () => void) {
  window.addEventListener("hashchange", callback)
  return () => window.removeEventListener("hashchange", callback)
}

export function App() {
  const slug = useSyncExternalStore(subscribeToHash, () =>
    window.location.hash.slice(1)
  )
  const [sessions, setSessions] = useState(loadSessions)
  const [attempts, setAttempts] = useState(loadAttempts)
  const info = getExamInfo(slug)

  useEffect(() => {
    save(SESSIONS_KEY, sessions)
  }, [sessions])
  useEffect(() => {
    save(ATTEMPTS_KEY, attempts)
  }, [attempts])
  useEffect(() => {
    // Braces matter: newer browsers return a Promise from scrollTo.
    window.scrollTo({ top: 0 })
  }, [slug])

  if (!info) return <PickerScreen sessions={sessions} />

  return (
    <ExamLoader key={slug} info={info}>
      {(exam) => (
        <ExamFlow
          exam={exam}
          session={sessions[slug] ?? null}
          attempts={attempts.filter((attempt) => attempt.exam === slug)}
          onSession={(change) =>
            setSessions((all) => {
              const next = change(all[slug] ?? null)
              return next ? { ...all, [slug]: next } : all
            })
          }
          onAttempt={(attempt) =>
            setAttempts((all) => {
              const mine = all.filter(
                (a) => a.exam === slug && a.id !== attempt.id
              )
              return [
                attempt,
                ...mine.slice(0, ATTEMPTS_PER_EXAM - 1),
                ...all.filter((a) => a.exam !== slug),
              ]
            })
          }
        />
      )}
    </ExamLoader>
  )
}

function ExamLoader({
  info,
  children,
}: {
  info: ExamInfo
  children: (exam: Exam) => React.ReactNode
}) {
  const [exam, setExam] = useState<Exam | null>(null)
  const [failed, setFailed] = useState(false)
  const [tries, setTries] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchExam(info, controller.signal).then(setExam, () => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [info, tries])

  if (exam) return children(exam)

  return (
    <div className="mx-auto min-h-svh max-w-6xl px-4 sm:px-6">
      <header className="flex h-16 items-center">
        <Brand />
      </header>
      <main className="grid place-items-center gap-4 py-32 text-center">
        {failed ? (
          <>
            <p>The questions for {info.name} could not be loaded.</p>
            <Button
              size="lg"
              onClick={() => {
                setFailed(false)
                setTries((n) => n + 1)
              }}
            >
              Try again
            </Button>
          </>
        ) : (
          <p role="status" className="text-muted-foreground">
            Loading questions…
          </p>
        )}
      </main>
    </div>
  )
}

function ExamFlow({
  exam,
  session: saved,
  attempts,
  onSession,
  onAttempt,
}: {
  exam: Exam
  session: Session | null
  attempts: Attempt[]
  onSession: (change: (current: Session | null) => Session | null) => void
  onAttempt: (attempt: Attempt) => void
}) {
  const [active, setActive] = useState(false)
  // Ignore a saved session whose questions no longer exist in the data.
  const session = saved?.questionIds.every((id) => exam.byId.has(id))
    ? saved
    : null

  const start = (next: Session) => {
    onSession(() => next)
    setActive(true)
    window.scrollTo({ top: 0 })
  }

  const finish = () => {
    if (!session || session.finished) return
    onSession(() => ({ ...session, finished: true }))
    onAttempt({
      id: session.id,
      exam: exam.slug,
      mode: session.mode,
      date: new Date().toISOString(),
      correct: countCorrect(exam, session),
      total: session.questionIds.length,
      elapsed: session.elapsed,
    })
    window.scrollTo({ top: 0 })
  }

  if (!session || !active)
    return (
      <SetupScreen
        exam={exam}
        session={session}
        attempts={attempts}
        onStart={start}
        onOpen={() => setActive(true)}
      />
    )

  if (session.finished)
    return (
      <ResultsScreen
        exam={exam}
        session={session}
        onStart={start}
        onHome={() => setActive(false)}
      />
    )

  return (
    <ExamScreen
      exam={exam}
      session={session}
      onChange={(change) =>
        onSession((current) =>
          current && !current.finished ? change(current) : current
        )
      }
      onFinish={finish}
      onExit={() => setActive(false)}
    />
  )
}

export default App
