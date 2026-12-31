import { useState } from "react"
import { ArrowLeft, Check, ChevronDown, Flag, RotateCcw, X } from "lucide-react"

import { QuestionView } from "@/components/question-view"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  countCorrect,
  createSession,
  examTitle,
  formatClock,
  grade,
  isAnswered,
  isCorrect,
  type Exam,
  type Session,
} from "@/lib/exam"
import { cn } from "@/lib/utils"

type Props = {
  exam: Exam
  session: Session
  onStart: (session: Session) => void
  onHome: () => void
}

type Filter = "all" | "incorrect" | "flagged"

export function ResultsScreen({ exam, session, onStart, onHome }: Props) {
  const [filter, setFilter] = useState<Filter>("all")
  const [openId, setOpenId] = useState<number | null>(null)

  const total = session.questionIds.length
  const correct = countCorrect(exam, session)
  const { score, passed, min, max, target, unit } = grade(exam, correct, total)
  const position = (value: number) => `${((value - min) / (max - min)) * 100}%`

  const rows = session.questionIds.map((id, i) => ({
    number: i + 1,
    question: exam.byId.get(id)!,
    given: session.answers[id],
    correct: isCorrect(exam.byId.get(id)!, session.answers[id]),
    answered: isAnswered(exam.byId.get(id)!, session.answers[id]),
    flagged: session.flagged.includes(id),
  }))
  const missed = rows.filter((row) => !row.correct)
  const flagged = rows.filter((row) => row.flagged)
  const visible = { all: rows, incorrect: missed, flagged }[filter]

  return (
    <div className="mx-auto min-h-svh max-w-4xl px-4 pb-16 sm:px-6">
      <header className="flex h-16 items-center justify-between">
        <Button variant="ghost" size="lg" onClick={onHome}>
          <ArrowLeft /> Back to exam
        </Button>
        <ThemeToggle />
      </header>

      <main className="space-y-12 pt-8">
        <section className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-2">
              <p className="text-muted-foreground">{examTitle(exam)}</p>
              <h1
                className={cn(
                  "text-2xl font-semibold",
                  passed ? "text-success" : "text-destructive"
                )}
              >
                {passed
                  ? exam.format
                    ? "You passed"
                    : "You reached the target"
                  : exam.format
                    ? "Not a pass yet"
                    : "Below the target"}
              </h1>
              <p className="text-7xl font-semibold tracking-tight tabular-nums">
                {score}
                {unit}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {missed.length > 0 && (
                <Button
                  className="h-11 px-4"
                  onClick={() =>
                    onStart(
                      createSession(exam, {
                        mode: "practice",
                        count: missed.length,
                        shuffle: true,
                        from: missed.map((row) => row.question.id),
                      })
                    )
                  }
                >
                  <RotateCcw /> Practice {missed.length} missed
                </Button>
              )}
            </div>
          </div>

          <div aria-hidden className="space-y-2">
            <div className="relative h-3 rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full",
                  passed ? "bg-success" : "bg-destructive"
                )}
                style={{ width: position(score) }}
              />
              <div
                className="absolute -inset-y-1.5 w-0.5 bg-foreground"
                style={{ left: position(target) }}
              />
            </div>
            <div className="relative h-5 text-sm text-muted-foreground tabular-nums">
              <span className="absolute left-0">
                {min}
                {unit}
              </span>
              <span
                className="absolute -translate-x-1/2 font-medium text-foreground"
                style={{ left: position(target) }}
              >
                {exam.format ? "Pass" : "Target"} {target}
                {unit}
              </span>
              <span className="absolute right-0">
                {max}
                {unit}
              </span>
            </div>
          </div>

          <p className="max-w-[65ch] leading-relaxed">
            You got {correct} of {total} correct (
            {Math.floor((correct / total) * 100)}%) in{" "}
            {formatClock(session.elapsed)}.{" "}
            <span className="text-muted-foreground">
              {exam.format
                ? "The scaled score is an estimate, because AWS does not publish how it converts raw marks."
                : "70% is a practice target, not this exam's official pass mark."}
            </span>
          </p>
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Review answers</h2>
            <Tabs
              value={filter}
              onValueChange={(value) => setFilter(value as Filter)}
            >
              <TabsList>
                <TabsTrigger value="all">All {rows.length}</TabsTrigger>
                <TabsTrigger value="incorrect">
                  Incorrect {missed.length}
                </TabsTrigger>
                <TabsTrigger value="flagged">
                  Flagged {flagged.length}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {visible.length === 0 ? (
            <p className="rounded-xl border p-8 text-center text-muted-foreground">
              {filter === "flagged"
                ? "You did not flag any questions."
                : "Nothing to fix here. Every answer was correct."}
            </p>
          ) : (
            <ul className="divide-y rounded-xl border bg-card">
              {visible.map((row) => {
                const id = row.question.id
                const open = openId === id
                return (
                  <li key={id}>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenId(open ? null : id)}
                      className="flex w-full items-center gap-3 rounded-xl p-4 text-left outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {row.correct ? (
                        <Check
                          aria-label="Correct"
                          className="size-5 shrink-0 text-success"
                        />
                      ) : (
                        <X
                          aria-label={row.answered ? "Incorrect" : "Unanswered"}
                          className="size-5 shrink-0 text-destructive"
                        />
                      )}
                      <span className="w-7 shrink-0 font-medium tabular-nums">
                        {row.number}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm">
                        {row.question.text.replaceAll("//IMG//", " ")}
                      </span>
                      {!row.answered && (
                        <span className="hidden text-sm text-muted-foreground sm:block">
                          Unanswered
                        </span>
                      )}
                      {row.flagged && (
                        <Flag
                          aria-label="Flagged"
                          className="size-4 shrink-0 fill-warning text-warning"
                        />
                      )}
                      <ChevronDown
                        aria-hidden
                        className={cn(
                          "size-4 shrink-0 text-muted-foreground transition-transform",
                          open && "rotate-180"
                        )}
                      />
                    </button>
                    {open && (
                      <div className="border-t p-4 sm:p-6">
                        <QuestionView
                          question={row.question}
                          given={row.given}
                          revealed
                        />
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}
