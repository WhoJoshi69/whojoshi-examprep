import { Fragment, useState } from "react"
import { Check, ExternalLink, ThumbsUp, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { isCorrect, type Question } from "@/lib/exam"
import { cn } from "@/lib/utils"

type Props = {
  question: Question
  given?: string[]
  revealed?: boolean
  onAnswer?: (answer: string[]) => void
}

export function QuestionView({
  question,
  given = [],
  revealed = false,
  onAnswer,
}: Props) {
  return (
    <div className="space-y-7">
      <QuestionText question={question} />
      {question.type === "match" ? (
        <MatchOptions
          question={question}
          given={given}
          revealed={revealed}
          onAnswer={onAnswer}
        />
      ) : (
        <ChoiceOptions
          question={question}
          given={given}
          revealed={revealed}
          onAnswer={onAnswer}
        />
      )}
      {revealed && <Explanation question={question} given={given} />}
    </div>
  )
}

function QuestionText({ question }: { question: Question }) {
  const parts = question.text.split("//IMG//")
  // Images without a marker go after the text.
  const trailing = question.images.slice(parts.length - 1)
  const lines = parts.map((part) =>
    part.split("\n").filter((line) => line.trim())
  )
  const lineCount = lines.flat().length
  // The actual ask is the last line of a multi-line question.
  const ask = lineCount > 1 ? lines.flat()[lineCount - 1] : null

  return (
    <div className="max-w-[70ch] space-y-3 text-base leading-relaxed break-words">
      {lines.map((group, g) => (
        <Fragment key={g}>
          {group.map((line, i) =>
            line.startsWith("•") ? (
              <p key={i} className="flex gap-3 pl-1">
                <span aria-hidden className="text-muted-foreground">
                  •
                </span>
                <span>{line.slice(1).trim()}</span>
              </p>
            ) : (
              <p
                key={i}
                className={cn(
                  "whitespace-pre-wrap",
                  line === ask && "font-semibold"
                )}
              >
                {line}
              </p>
            )
          )}
          {g < parts.length - 1 && question.images[g] && (
            <Exhibit src={question.images[g]} />
          )}
        </Fragment>
      ))}
      {trailing.map((src) => (
        <Exhibit key={src} src={src} />
      ))}
    </div>
  )
}

function Exhibit({ src }: { src: string }) {
  const [failed, setFailed] = useState(false)
  if (failed)
    return (
      <p className="rounded-xl border p-4 text-sm text-muted-foreground">
        This exhibit could not be loaded.{" "}
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="text-primary underline underline-offset-4"
        >
          Open the image
        </a>
      </p>
    )
  return (
    <img
      src={src}
      alt="Exhibit for this question"
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-auto max-w-full rounded-lg border bg-white p-2"
    />
  )
}

function ChoiceOptions({ question, given = [], revealed, onAnswer }: Props) {
  const max = question.answer.length
  const multiple = max > 1

  const rows = question.options.map((option) => {
    const selected = given.includes(option.key)
    const correct = question.answer.includes(option.key)
    const disabled = revealed || (multiple && !selected && given.length >= max)
    return (
      <Label
        key={option.key}
        className={cn(
          "flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-4 text-[0.95rem] leading-relaxed font-normal transition-colors",
          !disabled && "hover:border-primary/50 hover:bg-primary/5",
          disabled && "cursor-default",
          disabled && !revealed && "opacity-60",
          selected && !revealed && "border-primary bg-primary/8",
          revealed && correct && "border-success bg-success/10",
          revealed &&
            selected &&
            !correct &&
            "border-destructive bg-destructive/10"
        )}
      >
        <span className="flex h-[1.6em] items-center">
          {multiple ? (
            <Checkbox
              checked={selected}
              disabled={disabled}
              onCheckedChange={(on) =>
                onAnswer?.(
                  on
                    ? [...given, option.key]
                    : given.filter((key) => key !== option.key)
                )
              }
            />
          ) : (
            <RadioGroupItem value={option.key} disabled={disabled} />
          )}
        </span>
        <span className="w-4 shrink-0 font-semibold">{option.key}</span>
        <span className="min-w-0 flex-1 break-words whitespace-pre-wrap">
          {option.text}
        </span>
        {revealed && correct && (
          <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-success">
            <Check className="size-4" /> Correct
          </span>
        )}
        {revealed && selected && !correct && (
          <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-destructive">
            <X className="size-4" /> Yours
          </span>
        )}
      </Label>
    )
  })

  if (multiple)
    return (
      <div role="group" aria-label="Answer options" className="grid gap-3">
        <p className="text-sm text-muted-foreground">
          {given.length} of {max} selected
        </p>
        {rows}
      </div>
    )

  return (
    <RadioGroup
      aria-label="Answer options"
      className="grid gap-3"
      value={given[0] ?? ""}
      onValueChange={(key) => onAnswer?.([key])}
    >
      {rows}
    </RadioGroup>
  )
}

function MatchOptions({ question, given = [], revealed, onAnswer }: Props) {
  const slots = question.slots ?? []
  const textOf = (key: string) =>
    question.options.find((option) => option.key === key)?.text

  return (
    <div className="divide-y rounded-xl border bg-card">
      {slots.map((slot, i) => {
        const correct = given[i] === question.answer[i]
        const id = `q${question.id}-slot${i}`
        return (
          <div key={slot} className="space-y-2 p-4">
            <Label htmlFor={id} className="leading-normal">
              {slot}
            </Label>
            <Select
              value={given[i] ?? ""}
              disabled={revealed}
              onValueChange={(key) =>
                // Each option can be used once: picking it here clears it elsewhere.
                onAnswer?.(
                  slots.map((_, j) =>
                    j === i ? key : given[j] === key ? "" : (given[j] ?? "")
                  )
                )
              }
            >
              <SelectTrigger
                id={id}
                className={cn(
                  "w-full text-left whitespace-normal data-[size=default]:h-auto data-[size=default]:min-h-11 *:data-[slot=select-value]:line-clamp-none",
                  revealed && "disabled:opacity-100",
                  revealed &&
                    (correct ? "border-success" : "border-destructive")
                )}
              >
                <SelectValue
                  placeholder={revealed ? "Not answered" : "Choose an option"}
                />
              </SelectTrigger>
              <SelectContent position="popper">
                {question.options.map((option) => (
                  <SelectItem key={option.key} value={option.key}>
                    {option.text}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {revealed && (
              <p
                className={cn(
                  "flex items-start gap-1.5 text-sm",
                  correct ? "text-success" : "text-destructive"
                )}
              >
                {correct ? (
                  <Check className="mt-0.5 size-4 shrink-0" />
                ) : (
                  <X className="mt-0.5 size-4 shrink-0" />
                )}
                {correct
                  ? "Correct"
                  : `Correct answer: ${textOf(question.answer[i])}`}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}

function Explanation({
  question,
  given,
}: {
  question: Question
  given: string[]
}) {
  const correct = isCorrect(question, given)
  return (
    <section
      className="space-y-5 rounded-xl bg-muted/60 p-5"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3
          className={cn(
            "text-lg font-semibold",
            correct ? "text-success" : "text-destructive"
          )}
        >
          {correct ? "Correct" : "Incorrect"}
          {question.type === "choice" &&
            !correct &&
            `. The answer is ${question.answer.join(" and ")}`}
        </h3>
        <a
          href={question.url}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 text-sm text-primary underline-offset-4 hover:underline"
        >
          Full discussion <ExternalLink className="size-3.5" />
        </a>
      </div>

      {question.explanation && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Explanation</h4>
          <p className="max-w-[75ch] text-sm leading-relaxed break-words whitespace-pre-line">
            {question.explanation}
          </p>
        </div>
      )}

      {question.votes.length > 0 && (
        <div className="max-w-sm space-y-2">
          <h4 className="text-sm font-medium">Community votes</h4>
          {question.votes.map((vote) => (
            <div key={vote.answer} className="flex items-center gap-3 text-sm">
              <span className="min-w-6 font-medium">{vote.answer}</span>
              <Progress
                value={vote.percent}
                aria-label={`${vote.answer}: ${vote.percent}%`}
                className="h-1.5 bg-foreground/10"
              />
              <span className="w-10 text-right tabular-nums">
                {vote.percent}%
              </span>
            </div>
          ))}
        </div>
      )}

      {question.comments.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Top community comments</h4>
          <ul className="divide-y divide-foreground/10">
            {question.comments.map((comment, i) => (
              <li key={i} className="space-y-2 py-3 first:pt-0 last:pb-0">
                <p className="max-w-[75ch] text-sm leading-relaxed break-words whitespace-pre-line">
                  {comment.text}
                </p>
                <Badge variant="outline">
                  <ThumbsUp /> {comment.upvotes}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
