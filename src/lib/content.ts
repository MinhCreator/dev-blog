export type Author = {
  id: string;
  name: string;
  handle: string;
  role: string;
  bio: string;
  location: string;
  links: { github?: string; website?: string; twitter?: string };
  followers: number;
  following: number;
  joined: string;
};

export type Post = {
  id?: string;
  slug: string;
  title: string;
  dek: string;
  tags: string[];
  authorId: string;
  author?: Author;
  publishedAt: string;
  readMinutes: number;
  reactions: number;
  comments: number;
  isFeatured?: boolean;
  isStaffPick?: boolean;
  cover?: { seed: string; alt: string };
  body: string;
};

export type Comment = {
  id: string;
  authorId: string;
  author?: Author;
  postedAt: string;
  createdAt?: string;
  body: string;
  reactions: number;
  replies?: Comment[];
};

export type TagInfo = {
  slug: string;
  label: string;
  description: string;
  posts: string;
  delta: string;
  tone: "blue" | "orange" | "teal" | "purple" | "green" | "pink" | "yellow";
};

export const authors: Record<string, Author> = {
  mara: {
    id: "mara",
    name: "Mara Chen",
    handle: "marachen",
    role: "Staff engineer, Ridgeline",
    bio: "I build sync engines and write about the migrations that almost worked. Currently keeping four million documents a day honest at Ridgeline.",
    location: "Vancouver, BC",
    links: { github: "marachen", website: "marachen.dev", twitter: "marachen" },
    followers: 8412,
    following: 184,
    joined: "Mar 2021",
  },
  tomas: {
    id: "tomas",
    name: "Tomás Ferreira",
    handle: "tomasf",
    role: "Frontend infrastructure, Loom",
    bio: "React internals, build tooling, and the occasional rant about bundle size. I maintain three libraries you have probably shipped.",
    location: "Lisbon, Portugal",
    links: { github: "tomasf", website: "tomasferreira.io" },
    followers: 6230,
    following: 97,
    joined: "Aug 2021",
  },
  dev: {
    id: "dev",
    name: "Dev Okafor",
    handle: "dev_okafor",
    role: "Platform lead, Northbeam",
    bio: "Platform engineer. I delete more infrastructure than I create, and I write down why. Terraform, Rust, and the pursuit of the four-minute build.",
    location: "Lagos, Nigeria",
    links: { github: "devokafor", twitter: "dev_okafor", website: "okafor.sh" },
    followers: 5108,
    following: 231,
    joined: "Jan 2022",
  },
  priya: {
    id: "priya",
    name: "Priya Raman",
    handle: "priyar",
    role: "Database engineer, Fathom",
    bio: "Database engineer at Fathom. Three hundred code reviews, one strong opinion on naming. Postgres apologist.",
    location: "Bengaluru, India",
    links: { github: "priyaraman", website: "priyar.dev" },
    followers: 9354,
    following: 142,
    joined: "Nov 2020",
  },
  ines: {
    id: "ines",
    name: "Ines Wald",
    handle: "ines",
    role: "Independent systems developer",
    bio: "Independent. I take one systems contract at a time and publish everything I learn. Postgres, queues, and the case for boring technology.",
    location: "Porto, Portugal",
    links: { website: "ineswald.dev", github: "ineswald" },
    followers: 4487,
    following: 88,
    joined: "Jun 2022",
  },
  jonah: {
    id: "jonah",
    name: "Jonah Weiss",
    handle: "jonahw",
    role: "Engineering manager, Drift",
    bio: "Engineering manager at Drift. I write about the job around the job: API design, code review culture, and staying technical as a manager.",
    location: "Berlin, Germany",
    links: { twitter: "jonahw", website: "jonahweiss.com" },
    followers: 3902,
    following: 310,
    joined: "Sep 2021",
  },
  ada: {
    id: "ada",
    name: "Ada Nwosu",
    handle: "adanwosu",
    role: "Compiler engineer, Zig tooling",
    bio: "Compiler engineer working on Zig tooling. Fast builds, honest error messages, and why your incremental cache is lying to you.",
    location: "Toronto, Canada",
    links: { github: "adanwosu" },
    followers: 2764,
    following: 64,
    joined: "Feb 2023",
  },
  kenji: {
    id: "kenji",
    name: "Kenji Sato",
    handle: "kenjis",
    role: "SRE, writes about failure",
    bio: "SRE. I write postmortems that people actually read. Every incident is a story about a system and the humans around it.",
    location: "Osaka, Japan",
    links: { github: "kenjisato", website: "kenji.fail" },
    followers: 5421,
    following: 119,
    joined: "Apr 2021",
  },
  lila: {
    id: "lila",
    name: "Lila Moreau",
    handle: "lilam",
    role: "Design engineer, CSS",
    bio: "Design engineer. CSS has replaced three hundred lines of my UI code and I have receipts. Container queries evangelist.",
    location: "Montréal, Canada",
    links: { website: "lilamoreau.design", twitter: "lilam", github: "lilamoreau" },
    followers: 7180,
    following: 203,
    joined: "Jul 2021",
  },
  sam: {
    id: "sam",
    name: "Sam Ortega",
    handle: "samortega",
    role: "Staff engineer, databases",
    bio: "Staff engineer, databases. I have migrated every kind of state store there is and kept the runbooks for all of them.",
    location: "Austin, TX",
    links: { github: "samortega" },
    followers: 3345,
    following: 71,
    joined: "Dec 2022",
  },
};

export const posts: Post[] = [
  {
    slug: "the-quiet-architecture",
    title:
      "The quiet architecture: rebuilding our sync engine while it kept running",
    dek: "We moved four million documents a day onto a new consistency model without a maintenance window. The hard part was never the database.",
    tags: ["systems", "typescript", "architecture"],
    authorId: "mara",
    publishedAt: "2026-11-20",
    readMinutes: 18,
    reactions: 842,
    comments: 96,
    isFeatured: true,
    isStaffPick: true,
    cover: {
      seed: "kernel-sync-engine",
      alt: "Abstract network of connected nodes in indigo tones",
    },
    body: `The sync engine turned three years old in March. In that time it had grown a retry policy with four exits, a conflict resolver that only one person understood, and a comment near the top of the file that simply said **"do not reorder these."**

It moved about four million documents a day between our desktop clients and the API. It was not down often. It was just *wrong* often enough that support had a saved reply for it.

So we rebuilt it. Not in a new service, not behind a feature flag on a branch nobody could merge, and not with a maintenance window. We replaced it while it kept serving traffic. This is the part people usually skip when they write about migrations: the architecture was the easy half.

## The constraint

Our customers work in the desktop app for hours at a time. A maintenance window was not a technical trade-off; it was a support event. We had one hard rule from the beginning:

> No client should ever see a document move backwards, even for a frame. Not on a slow connection, not on a laptop waking from sleep, not during a deploy.

That rules out the classic "write to old and new, then flip" approach. Two writers with two notions of time will disagree eventually. We needed a cutover that was invisible, which meant the *client* had to stop caring which engine answered.

The move that made the rest possible was small: every request already carried a monotonic sequence number from the server. We had added it for debugging. We started treating it as the contract.

## Start from the read path

Writes get all the attention, but the read path told us the truth. Before touching a single write, we mirrored reads through both engines and compared the results.

\`\`\`ts
// shadow-read.ts
const [current, next] = await Promise.all([
  currentEngine.read(docId),
  nextEngine.read(docId),
]);

if (!current.ok || !next.ok) {
  return recordMismatch({docId, current, next});
}

if (current.version !== next.version) {
  // Not an error yet. It is a question we have to answer
  // before we are allowed to write through the new path.
  return recordDivergence({docId, current, next});
}

return current;
\`\`\`

We ran that for eleven days. The first run produced 42,000 divergences, which is a polite way of saying we had no idea what our own consistency model was. The second run produced 1,100. By the end, we could explain every one of them.

That work did not make the new engine faster. It made the *old* engine legible.

## A replica is not a backup

The new engine stored document history as an append-only log. That sounds tidy until you need to rebuild a view from it at 3am. We wrote three rules on the whiteboard and kept them there:

1. **Every write is idempotent.** Retrying a write must not create a second version.
2. **Every read names a sequence.** "Latest" is a request, not a promise.
3. **Every repair is an operation.** If we fix a document, it goes through the same log as everything else.

The third rule was the one that saved us. When we found a divergence we did not patch the database by hand; we emitted a repair operation with its own sequence. Support could see it. The client could replay it. The audit trail stayed whole.

## The cutover nobody noticed

We moved traffic in six slices over three weeks:

| Slice | Traffic | What we watched | Result |
| --- | --- | --- | --- |
| 1 | Internal only | Divergence rate | 0.004% |
| 2 | 1% of clients | Reconnect storms | Flat |
| 3 | 5% | Conflict resolution | 2 bugs, both fixed |
| 4 | 25% | p99 latency | +7ms, accepted |
| 5 | 60% | Support volume | Down 18% |
| 6 | 100% | Everything | No incident |

The p99 cost was real. We paid seven milliseconds so that a client waking from sleep could reconcile in one round trip instead of three. Three months later we got the seven milliseconds back by batching the log tail. Nobody outside the team noticed either number.

## What I would do differently

We spent six weeks building a reconciliation console before we spent a day writing the actual migration runbook. The console was useful. The runbook was essential. If I did it again, I would write the runbook first and let it tell me what the console needed to show.

We also kept the old engine behind a flag for a month longer than we needed to. The flag became a place for ambiguity to hide. Deleting it was the moment the migration actually ended.

The quiet architecture is not the one with the cleanest diagram. It is the one where the cutover is so boring that nobody writes a post about it. This is that post, I suppose.`,
  },
  {
    slug: "the-case-against-one-giant-useeffect",
    title: "The case against one giant useEffect",
    dek: "A single effect that watches everything is not a data flow. It is a suspense novel with an unpredictable ending.",
    tags: ["react", "typescript", "frontend"],
    authorId: "tomas",
    publishedAt: "2026-11-19",
    readMinutes: 9,
    reactions: 615,
    comments: 74,
    isStaffPick: true,
    body: `I have reviewed a lot of React this year, and the same shape keeps showing up: one \`useEffect\` at the bottom of the component that watches everything.

\`\`\`tsx
useEffect(() => {
  if (!user) return;
  if (!project) return;
  if (project.ownerId !== user.id) return;
  if (isEditing) return;

  fetchDraft(project.id).then(setDraft);
}, [user, project, isEditing, fetchDraft]);
\`\`\`

It starts as a convenience. It becomes the place where every new requirement goes to hide.

## Effects are for synchronization, not orchestration

The React docs are precise about this: an effect synchronizes a component with an external system. It is not a workflow engine. When one effect owns four conditions and three side effects, you have written a state machine without the state.

Split it by *reason*, not by dependency array. A fetch that answers "which project am I editing?" is different from a subscription that answers "is someone else editing this file?" They should not share a lifetime.

## Make invalid states unrepresentable

The conditions above imply valid states: signed out, browsing, editing, and read-only collaborator. If those are real, model them.

\`\`\`ts
type Session =
  | {status: "signed-out"}
  | {status: "browsing"; projectId: string}
  | {status: "editing"; projectId: string; draftId: string}
  | {status: "watching"; projectId: string};
\`\`\`

Now the effect has one job, and the component cannot enter a state you have not thought about.

The giant effect is rarely a React problem. It is a missing type.`,
  },
  {
    slug: "we-deleted-forty-one-thousand-lines-of-terraform",
    title: "We deleted 41,000 lines of Terraform. Here's what broke.",
    dek: "A migration story with a body count: nine environments, four providers, and one module that turned out to be load-bearing.",
    tags: ["devops", "terraform", "platform"],
    authorId: "dev",
    publishedAt: "2026-11-18",
    readMinutes: 12,
    reactions: 498,
    comments: 58,
    isStaffPick: true,
    body: `We replaced our hand-written Terraform with a generated stack. The plan was eight weeks. It took five months, and most of the delay was not the generator.

## What broke first: the module nobody owned

Forty-one thousand lines across nine environments sounds like duplication. It was. It was also documentation. Every odd override had a reason, and about a third of those reasons were in someone's head.

We found a VPC module with eleven inputs, four of which were unused and one of which silently disabled flow logs in staging. That one was load-bearing: an internal tool depended on the log group name.

## The migration order that worked

1. Freeze new hand-written modules.
2. Inventory every resource by owner, not by provider.
3. Generate a read-only plan for the lowest-risk environment.
4. Diff the plan, not the code.
5. Migrate one environment per week, with a rollback rehearsal.

The diff step is where the real work lived. Terraform plans are noisy; we normalized them and reviewed the semantic changes only.

## What I would not do again

I would not start with the biggest environment because it has the most examples. Start with the environment whose owner answers Slack fastest. The technology is the same. The feedback loop is not.`,
  },
  {
    slug: "postgres-is-a-queue-if-you-squint",
    title: "Postgres is a queue if you squint",
    dek: "SKIP LOCKED, advisory locks, and the operational shape of a queue you already know how to back up.",
    tags: ["postgres", "databases", "backend"],
    authorId: "ines",
    publishedAt: "2026-11-18",
    readMinutes: 11,
    reactions: 1210,
    comments: 143,
    cover: {
      seed: "kernel-postgres-queue",
      alt: "Rows of ordered data resembling a message queue",
    },
    body: `Every few months someone asks whether they need Kafka. Sometimes the honest answer is no: you need a table, an index, and a better understanding of \`SKIP LOCKED\`.

## The shape

\`\`\`sql
SELECT id, payload
FROM jobs
WHERE run_at <= now()
  AND status = 'pending'
ORDER BY run_at
LIMIT 10
FOR UPDATE SKIP LOCKED;
\`\`\`

Two workers can run that at the same time without blocking each other. Claim the rows in the same transaction, flip them to \`running\`, commit. That is a queue.

## Where it stops being a queue

It stops when the consumer needs replay, retention measured in days, or fan-out to independent teams. It also stops when the polling interval is not the bottleneck but the vacuum is.

We run this at about 2,000 jobs a second on a single primary. The thing that needed tuning was not the SQL. It was the partial index on \`pending\`, and how often we were updating the status column.`,
  },
  {
    slug: "a-field-guide-to-debugging-memory-leaks-in-node",
    title: "A field guide to debugging memory leaks in Node",
    dek: "Heap snapshots are not a magic trick. A repeatable loop beats a clever hypothesis every time.",
    tags: ["node", "performance", "debugging"],
    authorId: "mara",
    publishedAt: "2026-11-17",
    readMinutes: 14,
    reactions: 377,
    comments: 41,
    body: `The first rule of memory leak debugging is to stop guessing. The second rule is to reproduce the growth with a load you can repeat.

## Build the loop

Take two heap snapshots, not one. The delta between them is the story.

\`\`\`bash
node --inspect=0.0.0.0:9229 dist/server.js
# run the same 500 requests twice
\`\`\`

Between snapshot one and snapshot two, trigger the same request sequence again. The objects that grow are your candidates.

## What it usually is

A listener attached once per request. A cache with no eviction. A closure holding a request object alive longer than the response. Almost never a bug in the runtime.

The fix is usually smaller than the investigation. Budget for the investigation.`,
  },
  {
    slug: "designing-an-api-your-future-self-wont-curse",
    title: "Designing an API your future self won't curse",
    dek: "Versioning is a promise, pagination is a contract, and every nullable field is a tiny decision you will revisit.",
    tags: ["api", "architecture", "career"],
    authorId: "jonah",
    publishedAt: "2026-11-16",
    readMinutes: 8,
    reactions: 289,
    comments: 33,
    body: `I have never regretted spending an extra hour on an API shape. I have regretted every shortcut I took in the name of shipping.

## Three rules that survive contact with production

**One way to identify a resource.** Not an id in the body and a slug in the path and a numeric id in the header. Pick one.

**Pagination is part of the contract.** Cursor-based from day one, even when the first client only needs the first twenty rows.

**Errors are data.** A machine-readable code, a human-readable message, and a request id. Every time.

## The nullability tax

Every nullable field is a question the client has to answer forever. If a field can be absent, say whether absent means unknown, empty, or forbidden. Write it down. Then stop making fields nullable for convenience.`,
  },
  {
    slug: "our-build-got-four-times-faster-when-we-stopped-caching",
    title: "Our build got 4× faster when we stopped caching",
    dek: "The cache was correct, warm, and hiding the actual cost of our dependency graph.",
    tags: ["build", "rust", "performance"],
    authorId: "dev",
    publishedAt: "2026-11-15",
    readMinutes: 7,
    reactions: 734,
    comments: 89,
    body: `Our CI build took eighteen minutes. With a warm cache it took sixteen. We spent a quarter optimizing the cache before someone asked the obvious question: why are we rebuilding everything that depends on a single line of CSS?

## Measure the graph, not the cache

We instrumented the build to emit a dependency edge for every artifact. The graph had 4,100 nodes and one node with 2,300 descendants: a shared design token package.

The cache was working. The graph was wrong.

## The fix

We split the token package into two: primitives that change rarely, and semantic tokens that change weekly. The build went to four minutes with a cold cache. The cache barely mattered anymore.

Caching a bad graph makes a bad graph faster. It does not make it good.`,
  },
  {
    slug: "css-has-replaced-three-hundred-lines-of-ui-code",
    title: "CSS :has() replaced 300 lines of our UI code",
    dek: "The selector we waited fifteen years for is not a trick. It is a way to stop mirroring state into class names.",
    tags: ["css", "frontend", "design-systems"],
    authorId: "tomas",
    publishedAt: "2026-11-14",
    readMinutes: 6,
    reactions: 967,
    comments: 112,
    cover: {
      seed: "kernel-css-layout",
      alt: "Geometric grid layout blocks in soft light",
    },
    body: `We had a form with a checkbox, a field, and a hint. When the checkbox was checked, the field got a ring, the hint changed color, and the submit button became enabled. Three components, one source of truth, and a small web of prop drilling.

Now:

\`\`\`css
.field:has(input[aria-invalid="true"]) .hint {
  color: var(--color-text-error);
}
\`\`\`

That is the whole feature.

## What it is not for

\`:has()\` is not a state manager. If a relationship is meaningful to the server, it belongs in your data. If it is meaningful only to the layout, it belongs here.

The win is not fewer lines. The win is that the browser can answer "is this thing inside that thing?" without a JavaScript subscription.`,
  },
  {
    slug: "what-three-hundred-code-reviews-taught-me-about-naming",
    title: "What 300 code reviews taught me about naming",
    dek: "The best names are not clever. They are the ones a tired reviewer can predict.",
    tags: ["career", "code-review", "craft"],
    authorId: "priya",
    publishedAt: "2026-11-13",
    readMinutes: 10,
    reactions: 1520,
    comments: 187,
    cover: {
      seed: "kernel-code-review",
      alt: "Close-up of annotated code on a reviewer's screen",
    },
    body: `I kept a list for a year. Every time I left a review comment that was only about a name, I wrote down the name and why it stopped me.

## The patterns

**Nouns for data, verbs for effects.** \`user\` can be a record. \`fetchUser\` can be a function. \`userFetch\` is a question mark.

**Length is a signal.** A short name in a large scope is a lie. If it needs a comment to explain its scope, the name is not doing its job.

**Consistency beats precision.** \`isLoading\` and \`hasLoaded\` are both fine. Mixing them in one file is not.

## The test I use now

Read the call site, not the definition. If you cannot tell what happens from the call site alone, the name is not finished.

Names are the cheapest documentation we have. They are also the only documentation everyone reads.`,
  },
];

export const comments: Record<string, Comment[]> = {
  "the-quiet-architecture": [
    {
      id: "c1",
      authorId: "sam",
      postedAt: "2026-11-20",
      body: "The shadow-read step is the part I keep coming back to. We tried the same thing and drowned in divergences because we never wrote down what 'same' meant. Did you end up formalizing a comparison function, or was it review by eye?",
      reactions: 84,
      replies: [
        {
          id: "c1-r1",
          authorId: "mara",
          postedAt: "2026-11-20",
          body: "We formalized it eventually. The comparison function was 40 lines and the review that approved it was the hardest one of the year. Worth it: once 'same' had a definition, the divergences became tickets instead of arguments.",
          reactions: 51,
        },
      ],
    },
    {
      id: "c2",
      authorId: "kenji",
      postedAt: "2026-11-20",
      body: "The runbook-before-console lesson is painfully familiar. We built a beautiful reconciliation dashboard and then discovered the on-call engineer needed three commands and a phone number.",
      reactions: 57,
    },
    {
      id: "c3",
      authorId: "ada",
      postedAt: "2026-11-21",
      body: "Curious about the +7ms p99. Was that from the extra round trip, or from the sequence lookup? We are budgeting a similar cost right now and I would rather steal your answer than measure.",
      reactions: 31,
    },
  ],
  "the-case-against-one-giant-useeffect": [
    {
      id: "c1",
      authorId: "mara",
      postedAt: "2026-11-19",
      body: "The 'missing type' framing is the clearest version of this I have read. We have the same effect and I keep calling it a React problem.",
      reactions: 42,
    },
    {
      id: "c2",
      authorId: "lila",
      postedAt: "2026-11-19",
      body: "One rule I would add: if the effect can early-return, it probably wants to be a derived value or a guard in the parent.",
      reactions: 28,
    },
  ],
};

export const trendingTags: TagInfo[] = [
  {
    slug: "typescript",
    label: "typescript",
    description: "Types that earn their keep.",
    posts: "2.4k",
    delta: "+18%",
    tone: "blue",
  },
  {
    slug: "postgres",
    label: "postgres",
    description: "The database that keeps showing up.",
    posts: "1.8k",
    delta: "+9%",
    tone: "teal",
  },
  {
    slug: "rust",
    label: "rust",
    description: "Ownership, tooling, and the long compile.",
    posts: "1.3k",
    delta: "+31%",
    tone: "orange",
  },
  {
    slug: "css",
    label: "css",
    description: "Layout, selectors, and restraint.",
    posts: "980",
    delta: "+12%",
    tone: "purple",
  },
  {
    slug: "career",
    label: "career",
    description: "The job around the job.",
    posts: "870",
    delta: "+4%",
    tone: "green",
  },
];

export const allTags: TagInfo[] = [
  {
    slug: "typescript",
    label: "typescript",
    description:
      "Type-level design, migration stories, and the compiler as a design tool.",
    posts: "2.4k",
    delta: "+18%",
    tone: "blue",
  },
  {
    slug: "postgres",
    label: "postgres",
    description:
      "Query plans, locks, replication, and the operational shape of a database.",
    posts: "1.8k",
    delta: "+9%",
    tone: "teal",
  },
  {
    slug: "rust",
    label: "rust",
    description:
      "Ownership in anger, build times, and the parts that are quietly excellent.",
    posts: "1.3k",
    delta: "+31%",
    tone: "orange",
  },
  {
    slug: "css",
    label: "css",
    description:
      "Selectors, layout, design systems, and the browser doing the work.",
    posts: "980",
    delta: "+12%",
    tone: "purple",
  },
  {
    slug: "career",
    label: "career",
    description:
      "Reviews, interviews, management, and the parts of the job nobody documents.",
    posts: "870",
    delta: "+4%",
    tone: "green",
  },
  {
    slug: "react",
    label: "react",
    description:
      "Effects, state, rendering, and the eternal question of where the logic goes.",
    posts: "4.1k",
    delta: "+7%",
    tone: "blue",
  },
  {
    slug: "devops",
    label: "devops",
    description:
      "Terraform, Kubernetes, incidents, and the runbook you wish existed.",
    posts: "1.6k",
    delta: "+11%",
    tone: "pink",
  },
  {
    slug: "performance",
    label: "performance",
    description:
      "Profiling, budgets, and the measurements that actually held up.",
    posts: "1.1k",
    delta: "+23%",
    tone: "yellow",
  },
  {
    slug: "api",
    label: "api",
    description:
      "Contracts, versioning, pagination, and the cost of a nullable field.",
    posts: "760",
    delta: "+6%",
    tone: "teal",
  },
  {
    slug: "node",
    label: "node",
    description:
      "Runtime internals, memory, streams, and getting the most from the loop.",
    posts: "1.4k",
    delta: "+5%",
    tone: "green",
  },
  {
    slug: "debugging",
    label: "debugging",
    description:
      "Bisects, traces, reproductions, and the bug that only happens in prod.",
    posts: "690",
    delta: "+14%",
    tone: "purple",
  },
  {
    slug: "craft",
    label: "craft",
    description:
      "Naming, reviews, testing, and the small habits that compound.",
    posts: "520",
    delta: "+8%",
    tone: "orange",
  },
];

export const peopleToFollow = ["ada", "kenji", "lila", "sam"];

export const communityNotes = [
  "12,480 developers",
  "2,304 articles published",
  "Open to everyone, funded by readers",
];

export type Discussion = {
  id: string;
  title: string;
  authorId: string;
  tagSlugs: string[];
  replies: number;
  isAnswered: boolean;
  activity: string;
};

export const discussions: Discussion[] = [
  {
    id: "d1",
    title: "How do you version a public API when the schema is also the docs?",
    authorId: "jonah",
    tagSlugs: ["api", "career"],
    replies: 34,
    isAnswered: true,
    activity: "2h ago",
  },
  {
    id: "d2",
    title: "Is anyone actually happy with their monorepo CI times in 2026?",
    authorId: "dev",
    tagSlugs: ["build", "devops"],
    replies: 51,
    isAnswered: false,
    activity: "4h ago",
  },
  {
    id: "d3",
    title: "Postgres partitioning: where is the line between clever and cursed?",
    authorId: "priya",
    tagSlugs: ["postgres", "databases"],
    replies: 27,
    isAnswered: true,
    activity: "6h ago",
  },
  {
    id: "d4",
    title: "Do you type your test fixtures, or does that defeat the point?",
    authorId: "tomas",
    tagSlugs: ["typescript", "react"],
    replies: 19,
    isAnswered: false,
    activity: "9h ago",
  },
  {
    id: "d5",
    title: "What replaced your custom webpack config after you migrated?",
    authorId: "ada",
    tagSlugs: ["build", "rust"],
    replies: 42,
    isAnswered: true,
    activity: "1d ago",
  },
  {
    id: "d6",
    title: "Container queries in production: show me your layout code",
    authorId: "lila",
    tagSlugs: ["css", "frontend"],
    replies: 23,
    isAnswered: false,
    activity: "1d ago",
  },
];

export const weeklyHighlights = [
  {
    label: "Article of the week",
    detail:
      "\u201cPostgres is a queue if you squint\u201d passed 1,200 reactions and settled the argument in its comments.",
    href: "/post/postgres-is-a-queue-if-you-squint",
  },
  {
    label: "Best thread",
    detail:
      "41 engineers compared monorepo CI times in \u201cIs anyone actually happy with their monorepo CI times?\u201d",
    href: "/explore#discussions",
  },
  {
    label: "New moderator",
    detail:
      "Kenji Sato joins the community team. His postmortem series convinced all of us.",
    href: "/profile/kenjis",
  },
];

export const topContributors = [
  { authorId: "priya", points: 2840 },
  { authorId: "mara", points: 2312 },
  { authorId: "tomas", points: 1988 },
  { authorId: "lila", points: 1741 },
  { authorId: "kenji", points: 1509 },
];

export const languages = [
  { name: "TypeScript", slug: "typescript", posts: "2,418", share: 86 },
  { name: "Python", slug: "python", posts: "1,902", share: 71 },
  { name: "Rust", slug: "rust", posts: "1,347", share: 58 },
  { name: "Go", slug: "go", posts: "1,044", share: 47 },
  { name: "PostgreSQL", slug: "postgres", posts: "988", share: 42 },
  { name: "CSS", slug: "css", posts: "921", share: 38 },
  { name: "Node.js", slug: "node", posts: "856", share: 34 },
  { name: "Zig", slug: "zig", posts: "412", share: 19 },
];

export const currentUser = {
  authorId: "mara",
};

export function getAuthor(post: Post): Author {
  return authors[post.authorId] ?? authors.mara;
}

export function getPost(slug: string): Post | undefined {
  return posts.find((post) => post.slug === slug);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function getTag(slug: string): TagInfo | undefined {
  return allTags.find((tag) => tag.slug === slug);
}

export function getAuthorByHandle(handle: string): Author | undefined {
  return Object.values(authors).find((author) => author.handle === handle);
}

export function articleCountFor(authorId: string): number {
  return posts.filter((post) => post.authorId === authorId).length;
}

export function totalReactionsFor(authorId: string): number {
  return posts
    .filter((post) => post.authorId === authorId)
    .reduce((sum, post) => sum + post.reactions, 0);
}

export function coverUrl(seed: string, width: number, height: number): string {
  return `https://picsum.photos/seed/${seed}/${width}/${height}`;
}
