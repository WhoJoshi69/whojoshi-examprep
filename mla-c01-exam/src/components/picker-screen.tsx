import { useDeferredValue, useState } from "react"
import { ArrowRight, Search } from "lucide-react"

import { Brand } from "@/components/brand"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  EXAMS,
  examTitle,
  getExamInfo,
  type ExamInfo,
  type Session,
} from "@/lib/exam"
import { cn } from "@/lib/utils"

const ALL = "All providers"
const providers = [...new Set(EXAMS.map((exam) => exam.provider))]
const providerCounts = new Map([
  [ALL, EXAMS.length],
  ...providers.map(
    (p) => [p, EXAMS.filter((exam) => exam.provider === p).length] as const
  ),
])

function matches(exam: ExamInfo, query: string) {
  const text = `${exam.provider} ${exam.name} ${exam.title ?? ""}`.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word))
}

export function PickerScreen({
  sessions,
}: {
  sessions: Record<string, Session>
}) {
  const [query, setQuery] = useState("")
  const [provider, setProvider] = useState(ALL)
  const search = useDeferredValue(query.trim())

  const results = EXAMS.filter(
    (exam) =>
      (provider === ALL || exam.provider === provider) && matches(exam, search)
  )
  const groups = providers
    .map((name) => ({
      name,
      exams: results.filter((exam) => exam.provider === name),
    }))
    .filter((group) => group.exams.length > 0)
  const inProgress = Object.entries(sessions)
    .filter(([, session]) => !session.finished)
    .flatMap(([slug, session]) => {
      const exam = getExamInfo(slug)
      return exam ? [{ exam, session }] : []
    })

  return (
    <div className="mx-auto min-h-svh max-w-6xl px-4 pb-16 sm:px-6">
      <header className="flex h-16 items-center justify-between">
        <Brand />
        <ThemeToggle />
      </header>

      <main className="space-y-10 pt-8 lg:pt-14">
        <div className="space-y-6">
          <div className="space-y-3">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Choose your exam
            </h1>
            <p className="max-w-[55ch] text-lg leading-relaxed text-muted-foreground">
              Timed mock exams and practice questions for {EXAMS.length}{" "}
              certifications from {providers.length} providers.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                aria-hidden
                className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search exams"
                placeholder="Search by name or code, like SAA-C03 or CCNA"
                className="h-12 rounded-xl bg-card pl-12 text-base md:text-base"
              />
            </div>
            <Select value={provider} onValueChange={setProvider}>
              <SelectTrigger
                aria-label="Provider"
                className="w-full rounded-xl bg-card text-base data-[size=default]:h-12 sm:w-56 lg:hidden"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                {[ALL, ...providers].map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {inProgress.length > 0 && !search && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">
              Continue where you left off
            </h2>
            <ul className="divide-y rounded-xl border border-primary/30 bg-primary/5">
              {inProgress.map(({ exam, session }) => (
                <li key={exam.slug}>
                  <a
                    href={`#${exam.slug}`}
                    className="flex items-center gap-4 rounded-xl p-4 outline-none hover:bg-primary/5 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {examTitle(exam)}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {session.mode === "exam" ? "Timed exam" : "Practice"},
                        question {session.index + 1} of{" "}
                        {session.questionIds.length}
                      </span>
                    </span>
                    <ArrowRight className="size-5 shrink-0 text-primary" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="grid gap-12 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <nav aria-label="Providers" className="hidden lg:block">
            <ul className="sticky top-4 -mx-3 max-h-[calc(100svh-2rem)] overflow-y-auto">
              {[ALL, ...providers].map((name) => (
                <li key={name}>
                  <button
                    type="button"
                    aria-pressed={provider === name}
                    onClick={() => setProvider(name)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                      provider === name &&
                        "bg-primary/10 font-medium text-primary"
                    )}
                  >
                    {name}
                    <span className="text-muted-foreground tabular-nums">
                      {providerCounts.get(name)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-10">
            <p role="status" className="sr-only">
              {results.length} exams found
            </p>
            {groups.length === 0 && (
              <div className="space-y-4 rounded-xl border p-10 text-center">
                <p>No exams match your search.</p>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    setQuery("")
                    setProvider(ALL)
                  }}
                >
                  Show all exams
                </Button>
              </div>
            )}
            {groups.map((group) => (
              <section key={group.name} className="space-y-3">
                <h2 className="text-lg font-semibold">{group.name}</h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {group.exams.map((exam) => (
                    <li key={exam.slug}>
                      <a
                        href={`#${exam.slug}`}
                        className="flex h-full flex-col justify-between gap-3 rounded-xl border bg-card p-4 transition-colors outline-none hover:border-primary hover:bg-primary/5 focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <span className="leading-snug font-medium text-pretty">
                          {exam.title ?? exam.name}
                        </span>
                        <span className="flex justify-between gap-3 text-sm text-muted-foreground tabular-nums">
                          <span>
                            {exam.questions.toLocaleString()} questions
                          </span>
                          {exam.title && <span>{exam.name}</span>}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
