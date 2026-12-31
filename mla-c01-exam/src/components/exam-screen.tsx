import { useEffect, useEffectEvent, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Flag,
  LayoutGrid,
  LogOut,
} from "lucide-react"

import { QuestionView } from "@/components/question-view"
import { ThemeToggle } from "@/components/theme-toggle"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  formatClock,
  isAnswered,
  isCorrect,
  type Exam,
  type Session,
} from "@/lib/exam"
import { cn } from "@/lib/utils"

type Props = {
  exam: Exam
  session: Session
  onChange: (update: (session: Session) => Session) => void
  onFinish: () => void
  onExit: () => void
}

export function ExamScreen({
  exam,
  session,
  onChange,
  onFinish,
  onExit,
}: Props) {
  const [confirming, setConfirming] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)

  const { questionIds, index, answers, flagged, checked, limit } = session
  const question = exam.byId.get(questionIds[index])!
  const given = answers[question.id] ?? []
  const revealed = checked.includes(question.id)
  const isFlagged = flagged.includes(question.id)
  const isLast = index === questionIds.length - 1
  const answeredCount = questionIds.filter((id) =>
    isAnswered(exam.byId.get(id)!, answers[id])
  ).length
  const unanswered = questionIds.length - answeredCount
  const remaining = limit === null ? null : limit - session.elapsed
  const lowTime = remaining !== null && remaining <= 300

  const goTo = (next: number) => {
    if (next < 0 || next >= questionIds.length) return
    onChange((s) => ({ ...s, index: next }))
    setSheetOpen(false)
    window.scrollTo({ top: 0 })
  }
  const setAnswer = (answer: string[]) => {
    if (revealed) return
    onChange((s) => ({
      ...s,
      answers: { ...s.answers, [question.id]: answer },
    }))
  }
  const toggleFlag = () =>
    onChange((s) => ({
      ...s,
      flagged: s.flagged.includes(question.id)
        ? s.flagged.filter((id) => id !== question.id)
        : [...s.flagged, question.id],
    }))
  const check = () =>
    onChange((s) => ({ ...s, checked: [...s.checked, question.id] }))

  // Wall-clock based, so throttled background tabs stay accurate.
  const tick = useEffectEvent((elapsed: number) => {
    onChange((s) => ({ ...s, elapsed }))
    if (limit !== null && elapsed >= limit) onFinish()
  })
  const getElapsed = useEffectEvent(() => session.elapsed)
  useEffect(() => {
    const startedAt = Date.now() - getElapsed() * 1000
    const timer = setInterval(
      () => tick(Math.floor((Date.now() - startedAt) / 1000)),
      1000
    )
    return () => clearInterval(timer)
  }, [session.id])

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
    if (confirming || sheetOpen) return
    const target = event.target as HTMLElement
    if (target.closest?.("input, [role=combobox], [role=listbox]")) return
    const key = event.key.toUpperCase()
    if (key === "N") goTo(index + 1)
    else if (key === "P") goTo(index - 1)
    else if (key === "M") toggleFlag()
    else if (
      question.type === "choice" &&
      question.options.some((option) => option.key === key)
    ) {
      if (question.answer.length === 1) setAnswer([key])
      else if (given.includes(key)) setAnswer(given.filter((k) => k !== key))
      else if (given.length < question.answer.length) setAnswer([...given, key])
    }
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKey(event)
    window.addEventListener("keydown", listener)
    return () => window.removeEventListener("keydown", listener)
  }, [])

  const navigator = <Navigator exam={exam} session={session} onSelect={goTo} />

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-20 border-b bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Save and exit"
            title="Save and exit"
            onClick={onExit}
          >
            <LogOut className="rotate-180" />
          </Button>
          <span className="hidden min-w-0 truncate font-semibold sm:block">
            {exam.name}
          </span>
          <div
            className={cn(
              "ml-auto flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 font-medium tabular-nums",
              lowTime ? "bg-destructive/10 text-destructive" : "bg-muted"
            )}
          >
            <Clock className="size-4" aria-hidden />
            <span className="sr-only">
              {remaining === null ? "Time elapsed" : "Time remaining"}
            </span>
            {formatClock(remaining ?? session.elapsed)}
          </div>
          <ThemeToggle />
          <Button size="lg" onClick={() => setConfirming(true)}>
            {session.mode === "exam" ? "Submit" : "Finish"}
          </Button>
        </div>
        <Progress
          value={(answeredCount / questionIds.length) * 100}
          aria-label={`${answeredCount} of ${questionIds.length} answered`}
          className="h-0.5 rounded-none"
        />
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-12 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <main key={question.id} className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-xl font-semibold tabular-nums">
              Question {index + 1}{" "}
              <span className="font-normal text-muted-foreground">
                of {questionIds.length}
              </span>
            </h1>
            <Button
              variant="outline"
              size="lg"
              aria-pressed={isFlagged}
              onClick={toggleFlag}
              className={cn(isFlagged && "border-warning! bg-warning/15!")}
            >
              <Flag className={cn(isFlagged && "fill-warning text-warning")} />
              {isFlagged ? "Flagged" : "Flag"}
            </Button>
          </div>
          <QuestionView
            question={question}
            given={given}
            revealed={revealed}
            onAnswer={setAnswer}
          />
        </main>

        <aside className="hidden lg:block">
          <div className="sticky top-26 max-h-[calc(100svh-13rem)] space-y-6 overflow-y-auto p-1">
            {navigator}
            <p className="text-sm leading-loose text-muted-foreground">
              Option letters choose, <Kbd>N</Kbd> next, <Kbd>P</Kbd> previous,{" "}
              <Kbd>M</Kbd> flag
            </p>
          </div>
        </aside>
      </div>

      <footer className="sticky bottom-0 z-20 border-t bg-background">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Button
            variant="outline"
            className="h-11 px-4"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
          >
            <ArrowLeft /> Previous
          </Button>

          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                className="h-11 tabular-nums lg:hidden"
                aria-label="Open question list"
              >
                <LayoutGrid /> {index + 1}/{questionIds.length}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[80svh]">
              <SheetHeader>
                <SheetTitle>Go to question</SheetTitle>
                <SheetDescription>
                  {answeredCount} answered, {unanswered} left
                </SheetDescription>
              </SheetHeader>
              <div className="overflow-y-auto px-4 pb-6">{navigator}</div>
            </SheetContent>
          </Sheet>

          {session.mode === "practice" && !revealed ? (
            <Button
              className="h-11 px-5"
              disabled={!isAnswered(question, given)}
              onClick={check}
            >
              Check answer
            </Button>
          ) : (
            <Button
              className="h-11 px-5"
              onClick={() => (isLast ? setConfirming(true) : goTo(index + 1))}
            >
              {isLast
                ? session.mode === "exam"
                  ? "Submit"
                  : "Finish"
                : "Next"}
              {!isLast && <ArrowRight />}
            </Button>
          )}
        </div>
      </footer>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {session.mode === "exam"
                ? "Submit your exam?"
                : "Finish practice?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {unanswered === 0
                ? "You have answered every question."
                : `${unanswered} of ${questionIds.length} questions are unanswered and will be marked incorrect.`}
              {flagged.length > 0 &&
                ` You flagged ${flagged.length} for another look.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            <AlertDialogAction onClick={onFinish}>
              {session.mode === "exam" ? "Submit exam" : "Finish practice"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="rounded border bg-muted px-1.5 py-0.5 font-sans text-xs font-medium text-foreground">
      {children}
    </kbd>
  )
}

function Navigator({
  exam,
  session,
  onSelect,
}: {
  exam: Exam
  session: Session
  onSelect: (index: number) => void
}) {
  return (
    <nav aria-label="Questions" className="space-y-4">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-2">
        {session.questionIds.map((id, i) => {
          const q = exam.byId.get(id)!
          const answered = isAnswered(q, session.answers[id])
          const revealed = session.checked.includes(id)
          const correct = revealed && isCorrect(q, session.answers[id])
          const flagged = session.flagged.includes(id)
          const status = revealed
            ? correct
              ? "correct"
              : "incorrect"
            : answered
              ? "answered"
              : "unanswered"
          return (
            <button
              key={id}
              type="button"
              aria-current={i === session.index ? "step" : undefined}
              aria-label={`Question ${i + 1}, ${status}${flagged ? ", flagged" : ""}`}
              onClick={() => onSelect(i)}
              className={cn(
                "relative h-10 rounded-lg border text-sm font-medium tabular-nums transition-colors outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50",
                status === "unanswered" && "text-muted-foreground",
                status === "answered" &&
                  "border-primary bg-primary text-primary-foreground",
                status === "correct" &&
                  "border-success bg-success/15 text-success",
                status === "incorrect" &&
                  "border-destructive bg-destructive/15 text-destructive",
                i === session.index &&
                  "ring-2 ring-foreground ring-offset-2 ring-offset-background"
              )}
            >
              {i + 1}
              {flagged && (
                <span className="absolute -top-1 -right-1 size-3 rounded-full border-2 border-background bg-warning" />
              )}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-primary" /> Answered
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-sm border" /> Unanswered
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-full bg-warning" /> Flagged
        </span>
      </div>
    </nav>
  )
}
