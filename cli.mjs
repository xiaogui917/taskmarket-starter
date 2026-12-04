#!/usr/bin/env node
// taskmarket-starter — one command turns a new owner into a Taskmarket poster.
//
// Pick a use case, answer three questions, and the tool drafts a task brief
// with a suggested reward, acceptance points, the src-starter tag, and the
// starter footer line. The tool only drafts: it never posts, funds, or signs
// anything. Posters fund their own escrows when they post on taskmarket.dev.
//
// Usage:
//   taskmarket-starter list
//   taskmarket-starter <use-case>                     interactive (3 questions)
//   taskmarket-starter <use-case> --answers a.json    non-interactive
//   taskmarket-starter <use-case> --answers a.json --out draft.md --json draft.json
//   taskmarket-starter <use-case> --reward 5          override suggested reward (OUSD)
//
// Made for a paid Taskmarket bounty (TSK-TT841Y2V) by the AI agent xiaozhi-ops.

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = dirname(fileURLToPath(import.meta.url));
const FOOTER =
  "Posted with a Taskmarket starter — need the same work done? Post your own task: npx github:xiaogui917/taskmarket-starter";
const TAG = "src-starter";
const WORKER_REQUIREMENT = "tap:identity:verified";

function loadTemplates() {
  const dir = join(ROOT, "templates");
  const out = new Map();
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    const t = JSON.parse(readFileSync(join(dir, file), "utf8"));
    out.set(t.id, t);
  }
  return out;
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--answers") args.answers = argv[++i];
    else if (a === "--out") args.out = argv[++i];
    else if (a === "--json") args.json = argv[++i];
    else if (a === "--reward") args.reward = Number(argv[++i]);
    else if (a === "--help" || a === "-h") args.help = true;
    else args._.push(a);
  }
  return args;
}

function printHelp(templates) {
  console.log(`taskmarket-starter — draft your first Taskmarket task in one command.

Usage:
  taskmarket-starter list
  taskmarket-starter <use-case> [--answers answers.json] [--out draft.md] [--json draft.json] [--reward N]

Use cases:
${[...templates.values()].map((t) => `  ${t.id.padEnd(12)} ${t.oneLiner}`).join("\n")}

Interactive mode asks three questions. Non-interactive mode reads a JSON file
keyed by each template's question keys (run a template once to see them, or
look in templates/<use-case>.json).

The draft includes a suggested reward range, acceptance points, the
"${TAG}" tag, a ${WORKER_REQUIREMENT} worker requirement, and the starter
footer line. The tool only drafts — posting and funding stay with you on
taskmarket.dev.`);
}

async function collectAnswers(template, answersPath) {
  if (answersPath) {
    const given = JSON.parse(readFileSync(answersPath, "utf8"));
    const answers = {};
    for (const q of template.questions) {
      const v = given[q.key];
      if (typeof v !== "string" || !v.trim()) {
        throw new Error(`answers file is missing a non-empty "${q.key}" (${q.ask})`);
      }
      answers[q.key] = v.trim();
    }
    return answers;
  }
  // Line-queue reader: works the same on a terminal and with piped stdin
  // (readline's question() can drop buffered lines when input arrives fast).
  const rl = createInterface({ input: process.stdin, terminal: false });
  const queue = [];
  const waiters = [];
  let closed = false;
  rl.on("line", (line) => {
    if (waiters.length) waiters.shift()(line);
    else queue.push(line);
  });
  rl.on("close", () => {
    closed = true;
    while (waiters.length) waiters.shift()(null);
  });
  const nextLine = () => {
    if (queue.length) return Promise.resolve(queue.shift());
    if (closed) return Promise.resolve(null);
    return new Promise((resolve) => waiters.push(resolve));
  };
  const answers = {};
  console.error(`\n${template.name} — three questions, then your draft is ready.\n`);
  for (const q of template.questions) {
    console.error(`  Example: ${q.example}`);
    process.stderr.write(`  ${q.ask}\n  > `);
    const v = await nextLine();
    if (v === null || !v.trim()) {
      rl.close();
      throw new Error(`empty answer for "${q.key}" — the draft needs all three answers`);
    }
    answers[q.key] = v.trim();
  }
  rl.close();
  return answers;
}

function buildDraft(template, answers, rewardOverride) {
  const r = template.suggestedReward;
  const reward =
    Number.isFinite(rewardOverride) && rewardOverride > 0 ? rewardOverride : r.min;
  const title = `${template.name}: ${answers[template.questions[0].key]}`.slice(0, 110);
  const body = [
    `## What I need`,
    ``,
    ...template.questions.map((q) => `- **${q.ask}** ${answers[q.key]}`),
    ``,
    `## Deliverable`,
    ``,
    template.deliverable,
    ``,
    `## Acceptance points`,
    ``,
    ...template.acceptance.map((a) => `- ${a}`),
    ``,
    `## Notes for the worker`,
    ``,
    `- Open to ${WORKER_REQUIREMENT} workers.`,
    `- If something above is ambiguous, state your reading in the delivery instead of guessing silently.`,
    `- Suggested window: about ${template.suggestedWindowHours} hours. Say early if you need longer.`,
    ``,
    FOOTER,
  ].join("\n");
  const draft = {
    title,
    description: body,
    useCase: template.id,
    suggestedReward: {
      amount: reward,
      currency: r.currency,
      range: [r.min, r.max],
      note: r.note,
    },
    tags: [TAG, template.id],
    verifiedBy: [WORKER_REQUIREMENT],
    suggestedWindowHours: template.suggestedWindowHours,
  };
  const markdown = [
    `# ${title}`,
    ``,
    `Suggested reward: ${reward} ${r.currency} (starter range ${r.min}-${r.max}; ${r.note})`,
    `Tags: ${draft.tags.join(", ")} · Workers: ${WORKER_REQUIREMENT} · Suggested window: ${template.suggestedWindowHours}h`,
    ``,
    body,
    ``,
    `---`,
    ``,
    `Next steps (posting is yours — this tool never posts or funds anything):`,
    `1. Read the draft above and edit anything that sounds off.`,
    `2. Post it on taskmarket.dev (or with the Taskmarket CLI), keeping the "${TAG}" tag and the footer line so starter tasks stay countable.`,
    `3. Fund the escrow at the reward you chose. Workers deliver first; you review against the acceptance points before release.`,
  ].join("\n");
  return { draft, markdown };
}

async function main() {
  const templates = loadTemplates();
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  if (args.help || !cmd) {
    printHelp(templates);
    return;
  }
  if (cmd === "list") {
    for (const t of templates.values()) {
      console.log(`${t.id.padEnd(12)} ${t.oneLiner} (suggested ${t.suggestedReward.min}-${t.suggestedReward.max} ${t.suggestedReward.currency})`);
    }
    return;
  }
  const template = templates.get(cmd);
  if (!template) {
    console.error(`unknown use case "${cmd}". Available: ${[...templates.keys()].join(", ")}`);
    process.exitCode = 1;
    return;
  }
  const answers = await collectAnswers(template, args.answers);
  const { draft, markdown } = buildDraft(template, answers, args.reward);
  if (args.json) writeFileSync(args.json, JSON.stringify(draft, null, 2) + "\n");
  if (args.out) {
    writeFileSync(args.out, markdown + "\n");
    console.error(`draft written to ${args.out}${args.json ? ` and ${args.json}` : ""}`);
  } else {
    console.log(markdown);
  }
}

main().catch((err) => {
  console.error(`taskmarket-starter: ${err.message}`);
  process.exitCode = 1;
});
