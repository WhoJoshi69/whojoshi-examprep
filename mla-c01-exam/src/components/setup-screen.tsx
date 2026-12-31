import { useState } from "react"
import { ArrowLeft, ArrowRight, BookOpen, Timer } from "lucide-react"

import { Brand } from "@/components/brand"
import { ThemeToggle } from "@/components/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  createSession,
  examTitle,
  formatClock,
  grade,
  isAnswered,
  secondsPerQuestion,
  type Attempt,
  type Exam,
  type Mode,
  type Session,
} from "@/lib/exam"

const MODES = [
  {
    value: "exam",
    icon: Timer,
    title: "Timed exam",
    text: "A countdown at exam pace. Answers stay hidden until you submit.",
  },
  {
    value: "practice",
    icon: BookOpen,
    title: "Practice",
    text: "No clock. Check each answer and read the discussion as you go.",
  },
] as const

type Props = {
  exam: Exam
  session: Session | null
  attempts: Attempt[]
  onStart: (session: Session) => void
  onOpen: () => void
}

export function SetupScreen({
  exam,
  session,
  attempts,
  onStart,
  onOpen,
}: Props) {
  // Without a published format, suggest a typical 60-question sitting.
  const fullCount = Math.min(exam.format?.questions ?? 60, exam.questions)
  const minutes = Math.round((fullCount * secondsPerQuestion(exam)) / 60)
  const counts = [10, 30, fullCount, exam.questions]
    .filter((n, i, all) => n <= exam.questions && all.indexOf(n) === i)
    .sort((a, b) => a - b)
  const { target, unit } = grade(exam, 0, 1)
  const [mode, setMode] = useState<Mode>("exam")
  const [count, setCount] = useState(String(fullCount))
  const [shuffle, setShuffle] = useState(true)
  const answered =
    session?.questionIds.filter((id) =>
      isAnswered(exam.byId.get(id)!, session.answers[id])
    ).length ?? 0

  return (
    <div className="mx-auto min-h-svh max-w-6xl px-4 pb-16 sm:px-6">
      <header className="flex h-16 items-center justify-between">
        <Brand />
        <ThemeToggle />
      </header>

      <main className="grid gap-10 pt-8 lg:grid-cols-[1fr_27rem] lg:gap-16 lg:pt-16">
        <div className="space-y-10">
          <div className="space-y-5">
            <a
              href="#"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              <ArrowLeft className="size-4" /> Choose another exam
            </a>
            <h1 className="max-w-[18ch] text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl">
              {examTitle(exam)}
            </h1>
            <p className="max-w-[55ch] text-lg leading-relaxed text-muted-foreground">
              Sit a timed mock exam or work through all{" "}
              {exam.questions.toLocaleString()} questions at your own pace.
              {exam.skipped > 0 &&
                ` ${exam.skipped.toLocaleString()} more are left out because they have no answer options that can be graded.`}
            </p>
          </div>

          <dl className="grid max-w-lg grid-cols-3 divide-x border-y py-5">
            {[
              [fullCount, "questions"],
              [minutes, "minutes"],
              [`${target}${unit}`, exam.format ? "to pass" : "target score"],
            ].map(([value, label]) => (
              <div
                key={label}
                className="flex flex-col-reverse px-5 first:pl-0"
              >
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-3xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>

          <section className="max-w-lg space-y-3">
            <h2 className="text-lg font-semibold">Your attempts</h2>
            {attempts.length === 0 ? (
              <p className="text-muted-foreground">
                Scores appear here after you finish your first session.
              </p>
            ) : (
              <ul className="divide-y">
                {attempts.map((a) => {
                  const { score, passed } = grade(exam, a.correct, a.total)
                  return (
                    <li key={a.id} className="flex items-center gap-4 py-3">
                      <span className="w-14 text-xl font-semibold tabular-nums">
                        {score}
                        {unit}
                      </span>
                      <div className="min-w-0 flex-1 text-sm">
                        <p>
                          {a.mode === "exam" ? "Timed exam" : "Practice"},{" "}
                          {a.correct} of {a.total} correct
                        </p>
                        <p className="text-muted-foreground">
                          {new Date(a.date).toLocaleDateString(undefined, {
                            dateStyle: "medium",
                          })}{" "}
                          in {formatClock(a.elapsed)}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          passed
                            ? "border-success/40 text-success"
                            : "border-destructive/40 text-destructive"
                        }
                      >
                        {passed
                          ? exam.format
                            ? "Pass"
                            : "On target"
                          : "Below target"}
                      </Badge>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-4">
          {session && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="flex items-center justify-between gap-4">
                <div className="text-sm">
                  <p className="font-medium">
                    {session.finished
                      ? "Your last result is saved"
                      : "You have a session in progress"}
                  </p>
                  <p className="text-muted-foreground">
                    {answered} of {session.questionIds.length} answered
                  </p>
                </div>
                <Button size="lg" onClick={onOpen}>
                  {session.finished ? "Review" : "Resume"}
                </Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Start a new session</CardTitle>
              <CardDescription>
                {session && !session.finished
                  ? "Starting a new session replaces the one in progress for this exam."
                  : "Your progress is saved in this browser."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <RadioGroup
                aria-label="Session type"
                value={mode}
                onValueChange={(value) => setMode(value as Mode)}
                className="grid gap-3"
              >
                {MODES.map(({ value, icon: Icon, title, text }) => (
                  <Label
                    key={value}
                    className="flex cursor-pointer items-start gap-3 rounded-xl border p-4 font-normal transition-colors hover:border-primary/50 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/8"
                  >
                    <Icon className="mt-0.5 size-5 shrink-0 text-primary" />
                    <span className="flex-1 space-y-1">
                      <span className="block font-medium">{title}</span>
                      <span className="block leading-snug text-muted-foreground">
                        {text}
                      </span>
                    </span>
                    <RadioGroupItem value={value} className="mt-0.5" />
                  </Label>
                ))}
              </RadioGroup>

              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="count">Number of questions</Label>
                <Select value={count} onValueChange={setCount}>
                  <SelectTrigger id="count" className="w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {counts.map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {n.toLocaleString()}
                        {n === exam.questions
                          ? ", everything"
                          : n === fullCount && ", full exam"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="shuffle">Shuffle questions</Label>
                <Switch
                  id="shuffle"
                  checked={shuffle}
                  onCheckedChange={setShuffle}
                />
              </div>

              <Button
                className="h-11 w-full text-base"
                onClick={() =>
                  onStart(
                    createSession(exam, { mode, count: Number(count), shuffle })
                  )
                }
              >
                {mode === "exam" ? "Start exam" : "Start practice"}
                <ArrowRight />
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
