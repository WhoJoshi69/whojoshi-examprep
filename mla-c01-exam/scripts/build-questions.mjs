// Converts every raw exam in the repository into public/exams/<slug>.json, plus
// the src/data/catalog.json index that the exam picker reads.
// Pass --if-missing to skip the work when the output already exists.
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { join } from "node:path"

const root = join(import.meta.dirname, "..")
const source = join(root, "..")
const outDir = join(root, "public/exams")
const catalogPath = join(root, "src/data/catalog.json")

if (
  process.argv.includes("--if-missing") &&
  existsSync(outDir) &&
  existsSync(catalogPath)
)
  process.exit(0)

const MLA = "AWS-Certified-Machine-Learning-Engineer---Associate-MLA-C01"
const steps = ["Step 1", "Step 2", "Step 3"]

// Hotspot questions only exist as screenshots in the source, so their
// dropdowns and official answers are transcribed here from the answer images.
const MLA_HOTSPOTS = {
  56: {
    slots: steps,
    options: [
      "Create an Amazon SageMaker batch transform job for data cleaning and feature engineering.",
      "Store the resulting data back in Amazon S3.",
      "Use Amazon Athena to infer the schemas and available columns.",
      "Use AWS Glue crawlers to infer the schemas and available columns.",
      "Use AWS Glue DataBrew for data cleaning and feature engineering.",
    ],
    answer: [3, 4, 1],
  },
  67: {
    slots: steps,
    options: [
      "Access the store to build datasets for training.",
      "Create a feature group.",
      "Ingest the records.",
    ],
    answer: [1, 2, 0],
  },
  78: {
    slots: steps,
    options: [
      "An S3 event notification invokes the pipeline when new data is uploaded.",
      "An S3 Lifecycle rule invokes the pipeline when new data is uploaded.",
      "SageMaker retrains the model by using the data in the S3 bucket.",
      "The pipeline deploys the model to a SageMaker endpoint.",
      "The pipeline deploys the model to SageMaker Model Registry.",
    ],
    answer: [0, 2, 3],
  },
  89: {
    slots: [
      "Text representation of basic units of data processed by LLMs",
      "High-dimensional vectors that contain the semantic meaning of text",
      "Enrichment of information from additional data sources to improve a generated response",
    ],
    options: [
      "Embedding",
      "Retrieval Augmented Generation (RAG)",
      "Temperature",
      "Token",
    ],
    answer: [3, 0, 1],
  },
  100: {
    slots: [
      "City (name)",
      "Type_year (type of home and year the home was built)",
      "Size of the building (square feet or square meters)",
    ],
    options: [
      "Feature splitting",
      "Logarithmic transformation",
      "One-hot encoding",
      "Standardized distribution",
    ],
    answer: [2, 0, 1],
  },
}

const PROVIDERS = {
  Amazon: "AWS",
  Comptia: "CompTIA",
  Crowdstrike: "CrowdStrike",
  Csa: "CSA",
  Eccouncil: "EC-Council",
  Google: "Google Cloud",
  Hashicorp: "HashiCorp",
  Isaca: "ISACA",
  Isc: "ISC2",
  Itil: "ITIL",
  "Linux-foundation": "Linux Foundation",
  "Palo-alto-networks": "Palo Alto Networks",
  Pmi: "PMI",
  Prince2: "PRINCE2",
  "Python-institute": "Python Institute",
  Scrum: "Scrum.org",
  Servicenow: "ServiceNow",
  "The-open-group": "The Open Group",
  Uipath: "UiPath",
  Vmware: "VMware",
}

// The source names many exams by code only; these make the common ones findable.
const TITLES = {
  "200-301": "CCNA",
  "200-901": "DevNet Associate",
  "200-201": "CyberOps Associate",
  "350-401": "CCNP Enterprise Core (ENCOR)",
  "300-410": "CCNP Enterprise Routing (ENARSI)",
  "350-501": "CCNP Service Provider Core (SPCOR)",
  "350-601": "CCNP Data Center Core (DCCOR)",
  "350-701": "CCNP Security Core (SCOR)",
  "350-801": "CCNP Collaboration Core (CLCOR)",
  "350-901": "DevNet Professional Core (DEVCOR)",
  "220-1001": "A+ Core 1",
  "220-1002": "A+ Core 2",
  "220-1101": "A+ Core 1",
  "220-1102": "A+ Core 2",
  "CAS-003": "CASP+",
  "CAS-004": "CASP+",
  "CS0-001": "CySA+",
  "CS0-002": "CySA+",
  "CS0-003": "CySA+",
  "CV0-002": "Cloud+",
  "CV0-003": "Cloud+",
  "DA0-001": "Data+",
  "FC0-U61": "IT Fundamentals",
  "N10-006": "Network+",
  "N10-007": "Network+",
  "N10-008": "Network+",
  "N10-009": "Network+",
  "PK0-004": "Project+",
  "PK0-005": "Project+",
  "PT0-001": "PenTest+",
  "PT0-002": "PenTest+",
  "SK0-004": "Server+",
  "SK0-005": "Server+",
  "SY0-501": "Security+",
  "SY0-601": "Security+",
  "SY0-701": "Security+",
  "XK0-004": "Linux+",
  "XK0-005": "Linux+",
  "312-50": "Certified Ethical Hacker (CEH)",
  "312-50v10": "Certified Ethical Hacker (CEH)",
  "312-50v11": "Certified Ethical Hacker (CEH)",
  "312-50v12": "Certified Ethical Hacker (CEH)",
  "312-50v13": "Certified Ethical Hacker (CEH)",
  "AI-102": "Azure AI Engineer",
  "AI-900": "Azure AI Fundamentals",
  "AZ-104": "Azure Administrator",
  "AZ-204": "Azure Developer",
  "AZ-305": "Azure Solutions Architect",
  "AZ-400": "DevOps Engineer Expert",
  "AZ-500": "Azure Security Engineer",
  "AZ-700": "Azure Network Engineer",
  "AZ-900": "Azure Fundamentals",
  "DP-100": "Azure Data Scientist",
  "DP-203": "Azure Data Engineer",
  "DP-300": "Azure Database Administrator",
  "DP-600": "Fabric Analytics Engineer",
  "DP-700": "Fabric Data Engineer",
  "DP-900": "Azure Data Fundamentals",
  "MD-102": "Endpoint Administrator",
  "MS-102": "Microsoft 365 Administrator",
  "MS-900": "Microsoft 365 Fundamentals",
  "PL-300": "Power BI Data Analyst",
  "PL-900": "Power Platform Fundamentals",
  "SC-100": "Cybersecurity Architect",
  "SC-200": "Security Operations Analyst",
  "SC-300": "Identity and Access Administrator",
  "SC-900": "Security, Compliance and Identity Fundamentals",
  KCNA: "Kubernetes and Cloud Native Associate",
  "ADM-201": "Administrator",
  "CRT-450": "Platform Developer I",
}

/** Published AWS formats. Other exams use a generic pace and 70% target. */
function officialFormat(provider, name) {
  if (provider !== "Amazon") return undefined
  if (/practitioner/i.test(name))
    return { questions: 65, minutes: 90, pass: 700 }
  if (/associate/i.test(name)) return { questions: 65, minutes: 130, pass: 720 }
  if (/(SAP|DOP)-C02/.test(name))
    return { questions: 75, minutes: 180, pass: 750 }
  if (/(ANS-C01|SCS-C02|Machine Learning - Specialty)/.test(name))
    return { questions: 65, minutes: 170, pass: 750 }
  return undefined
}

const COUNTS = { two: 2, three: 3, four: 4, five: 5, 2: 2, 3: 3, 4: 4, 5: 5 }
const IMAGE = "//IMG//"

function parseVotes(votes) {
  // A few entries carry a percentage without a letter; those are dropped.
  return votes.flatMap((v) => {
    const match = v.match(/^([A-Z]+) \((\d+)%\)$/)
    return match ? [{ answer: match[1], percent: Number(match[2]) }] : []
  })
}

/** Returns the converted question, or null when it cannot be graded. */
function convert(q, isMla) {
  const number = Number(q.question_id)
  const topic = Number(q.topic)
  const votes = parseVotes(q.answers_community)
  const spot = isMla && !q.isMC ? MLA_HOTSPOTS[number] : undefined
  let text = q.question_text
  // Transcribed hotspots no longer need their screenshot.
  if (spot) text = text.replaceAll(IMAGE, "")
  const base = {
    id: topic === 1 ? number : topic * 10000 + number,
    text: text.replace(/^(HOTSPOT|Case Study)\s*-\s*/i, "").trim(),
    images: spot ? [] : q.question_images,
    url: q.url,
    votes,
    explanation: (q.answer_description ?? "").trim(),
    comments: [...q.discussion]
      .sort((a, b) => b.upvote_count - a.upvote_count)
      .slice(0, 4)
      .map((c) => ({
        text: c.content.trim(),
        upvotes: Number(c.upvote_count),
      })),
  }

  if (spot)
    return {
      ...base,
      type: "match",
      slots: spot.slots,
      options: spot.options.map((option, i) => ({
        key: String(i),
        text: option,
      })),
      answer: spot.answer.map(String),
    }

  if (!q.isMC || !q.choices) return null
  const options = Object.entries(q.choices)
    .map(([key, option]) => ({ key, text: option.trim() }))
    .sort((a, b) => a.key.localeCompare(b.key))
  if (options.length < 2 || options.some((o) => !o.text)) return null

  // `answer` is sometimes incomplete or malformed. Take the first source that
  // names real options and matches the "(Choose two.)" count, if there is one.
  const ask = text
    .replaceAll(IMAGE, "")
    .trim()
    .match(
      /(?:choose|select)\s+(?:\w+\s+)?(two|three|four|five|[2-5])\b[^\n]{0,60}$/i
    )
  const count = ask ? COUNTS[ask[1].toLowerCase()] : null
  const keys = new Set(options.map((o) => o.key))
  const answer = [q.answer, q.answer_ET, votes[0]?.answer].find(
    (a) =>
      a &&
      [...a].every((k) => keys.has(k)) &&
      new Set(a).size === a.length &&
      (count === null || a.length === count)
  )
  if (!answer) return null
  return { ...base, type: "choice", options, answer: [...answer].sort() }
}

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
mkdirSync(join(root, "src/data"), { recursive: true })

const catalog = []
for (const dir of readdirSync(source, { withFileTypes: true })) {
  if (!dir.isDirectory() || dir.name.startsWith(".")) continue
  if (join(source, dir.name) === root) continue

  const exams = new Map()
  for (const file of readdirSync(join(source, dir.name))) {
    const match = file.match(/^(.+)_\d+\.json$/) // ignores "x_1(1).json" copies
    if (match) exams.set(match[1], [...(exams.get(match[1]) ?? []), file])
  }

  for (const [key, files] of exams) {
    const raw = []
    let name = key
    for (const file of files) {
      try {
        const { pageProps } = JSON.parse(
          readFileSync(join(source, dir.name, file), "utf8")
        )
        raw.push(...(pageProps.questions ?? []))
        name = pageProps.exam?.name ?? name
      } catch {
        console.warn(`Skipped unreadable file ${dir.name}/${file}`)
      }
    }
    raw.sort((a, b) => a.topic - b.topic || a.question_id - b.question_id)
    const questions = raw.map((q) => convert(q, key === MLA)).filter(Boolean)
    if (!questions.length) continue
    if (new Set(questions.map((q) => q.id)).size !== questions.length)
      throw new Error(`${name}: duplicate question ids`)

    const slug = `${dir.name}-${key}`.toLowerCase().replace(/[^a-z0-9]+/g, "-")
    catalog.push({
      slug,
      provider: PROVIDERS[dir.name] ?? dir.name,
      name,
      title: TITLES[name],
      questions: questions.length,
      skipped: raw.length - questions.length,
      format: officialFormat(dir.name, name),
    })
    writeFileSync(join(outDir, `${slug}.json`), JSON.stringify(questions))
  }
}

// Fail the build rather than deploy an empty site.
if (!catalog.length)
  throw new Error(
    `No exam data found in ${source}. On Vercel, enable "Include files outside the root directory in the Build Step".`
  )
if (new Set(catalog.map((e) => e.slug)).size !== catalog.length)
  throw new Error("Duplicate exam slugs")
catalog.sort(
  (a, b) => a.provider.localeCompare(b.provider) || a.name.localeCompare(b.name)
)
writeFileSync(catalogPath, JSON.stringify(catalog, null, 1) + "\n")
const sum = (field) => catalog.reduce((n, e) => n + e[field], 0)
console.log(
  `Wrote ${catalog.length} exams, ${sum("questions")} questions (${sum("skipped")} skipped)`
)
