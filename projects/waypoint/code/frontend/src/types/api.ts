// Hand-mirrored from ../../backend/prisma/schema.prisma. The two are
// separate services (see IMPLEMENTATION_PLAN.md decision to split
// frontend/backend), so there is no shared package -- keep these in sync by
// hand when the backend schema changes.

export interface User {
  id: string;
  email: string;
}

export type ConceptKind = 'area' | 'concept' | 'skill' | 'technique' | 'tool';
export type ConceptStatus = 'new' | 'exploring' | 'practicing' | 'comfortable';

export interface Concept {
  id: string;
  userId: string;
  spaceId: string;
  title: string;
  slug: string;
  kind: ConceptKind;
  summary: string | null;
  bodyMd: string | null;
  status: ConceptStatus | null;
  starred: boolean;
  module: string | null;
  lastEngagedAt: string | null;
  engagementCount: number;
  createdAt: string;
  updatedAt: string;
}

export type ConceptLinkType = 'builds_on' | 'part_of' | 'related_to';

export interface ConceptLink {
  id: string;
  fromConceptId: string;
  toConceptId: string;
  type: ConceptLinkType;
  note: string | null;
}

export interface TopicBrief {
  definition: string;
  keyFacts: string[];
  whyItMatters: string;
  writtenBy: string;
  at: string;
}

export interface ConceptDetail extends Concept {
  /** The server's own notes on the topic. Only `brief` is read here, and it is checked before use. */
  metadata?: { brief?: unknown } | null;
  outgoing: Array<{ link: ConceptLink; concept: Concept }>;
  incoming: Array<{ link: ConceptLink; concept: Concept }>;
  mentionedIn: Array<{ id: string; title: string; updatedAt: string; pinned: boolean }>;
  /** Notes that belong to this topic: ones that link to it, and ones written beside it. Each appears once. */
  notes: Array<{ id: string; title: string; excerpt: string; updatedAt: string; pinned: boolean; via: 'link' | 'beside' }>;
  resources: Array<{ id: string; title: string; kind: ResourceKind; status: ResourceStatus; url: string | null }>;
  /** Plain counts and dates from logged sessions. Never an estimate of how well it is known. */
  facts: ConceptFacts;
}

export interface ConceptFacts {
  totalSessions: number;
  totalMinutes: number;
  lastAt: string | null;
  byKind: Record<string, { count: number; lastAt: string | null }>;
}

export type NoteKind = 'note' | 'reflection';

export interface Note {
  id: string;
  userId: string;
  spaceId: string | null;
  kind: NoteKind;
  title: string;
  bodyMd: string;
  tags: string[];
  pinned: boolean;
  /** Where it was written: `page:goals`, `page:concept` with an id, or an internal origin such as `inbox_item`. */
  originType?: string | null;
  originId?: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Present on single-note reads and writes, not in lists. */
  linkedConcepts?: Array<{ id: string; title: string }>;
  unresolvedLinks?: string[];
}

export type InboxStatus = 'open' | 'processed' | 'archived';

export interface InboxItem {
  id: string;
  userId: string;
  spaceId: string | null;
  body: string;
  url: string | null;
  status: InboxStatus;
  processedInto: Array<{ type: string; id: string }>;
  createdAt: string;
  processedAt: string | null;
}

export type SessionFieldType = 'number' | 'text';

export interface SessionField {
  key: string;
  label: string;
  type: SessionFieldType;
}

export interface Space {
  id: string;
  userId: string;
  name: string;
  domainKey: string;
  settings: { sessionFields?: SessionField[]; profile?: LearnerProfile };
}

/** A few facts about the learner, kept with the space. Every field is optional. */
export interface LearnerProfile {
  goal?: string;
  level?: 'beginner' | 'some' | 'intermediate' | 'advanced' | 'unsure';
  motivation?: 'hobby' | 'career' | 'project' | 'skill' | 'curiosity' | 'other';
  style?: 'practical' | 'balanced' | 'theory' | 'project' | 'unsure';
  time?: '10-20' | '20-45' | '45-90' | 'variable';
  known?: string;
}

/** Which modules of a topic to start with for this person, and why. */
export interface ModuleAdvice {
  order: string[];
  recommended: string[];
  reasons: Record<string, string>;
}

export type MetadataValue = string | number | boolean;

export type ProjectStatus = 'idea' | 'active' | 'paused' | 'finished' | 'archived';
export type ProjectConceptRole = 'uses' | 'learning_for';

export interface Project {
  id: string;
  userId: string;
  spaceId: string;
  title: string;
  description: string | null;
  status: ProjectStatus;
  nextStep: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectConceptLink {
  projectId: string;
  conceptId: string;
  role: ProjectConceptRole;
  concept: Concept;
}

export interface Creation {
  id: string;
  userId: string;
  spaceId: string;
  projectId: string | null;
  sessionId: string | null;
  title: string;
  kind: string;
  url: string | null;
  descriptionMd: string | null;
  metadata: Record<string, MetadataValue>;
  createdAt: string;
  creationConcepts?: Array<{ creationId: string; conceptId: string; concept: Concept }>;
}

export type SessionKind = 'learn' | 'practice' | 'explore' | 'create' | 'review' | 'analyze' | 'experiment' | 'apply';
export type FeedbackReason = 'too_easy' | 'too_hard' | 'already_know' | 'not_relevant' | 'not_interested' | 'different_approach' | 'other';
export type Feeling = 'easy' | 'ok' | 'hard';

export interface PracticeSession {
  id: string;
  userId: string;
  spaceId: string;
  kind: SessionKind;
  activityId: string | null;
  projectId: string | null;
  minutes: number;
  feeling: Feeling | null;
  note: string | null;
  metadata: Record<string, MetadataValue>;
  occurredAt: string;
  createdAt: string;
  sessionConcepts?: Array<{ sessionId: string; conceptId: string; concept: Concept }>;
}

export interface ProjectDetail extends Project {
  projectConcepts: ProjectConceptLink[];
  creations: Creation[];
  practiceSessions: PracticeSession[];
}

export type Intent = 'for_you' | 'learn' | 'practice' | 'explore' | 'create' | 'review';
export type ActivityTier = 'required' | 'useful' | 'interesting';
export type ActivityStatus = 'suggested' | 'accepted' | 'done' | 'skipped' | 'dismissed';

export interface Activity {
  id: string;
  userId: string;
  spaceId: string;
  type: SessionKind;
  tier: ActivityTier | null;
  title: string;
  instructionsMd: string | null;
  reason: string | null;
  estimatedMinutes: number | null;
  projectId: string | null;
  status: ActivityStatus;
  source: string;
  suggestedFor: string | null;
  completedAt: string | null;
  createdAt: string;
  activityConcepts: Array<{ activityId: string; conceptId: string; concept: Concept }>;
}

export interface Digest {
  from: string;
  to: string;
  totals: { sessions: number; minutes: number; activeDays: number; creations: number };
  previous: { sessions: number; minutes: number; activeDays: number };
  byKind: Array<{ kind: string; minutes: number; sessions: number }>;
  topConcepts: Array<{ id: string; title: string; sessions: number; minutes: number }>;
  struggles: Array<{ id: string; title: string }>;
  highlights: string[];
}

export type LlmProviderKind = 'mock' | 'openai_compatible' | 'anthropic' | 'gemini';

export interface LlmProviderConfig {
  id: string;
  kind: LlmProviderKind;
  label: string;
  baseUrl: string | null;
  model: string;
  hasKey: boolean;
  keyHint: string | null;
  priority: number;
  enabled: boolean;
}

export type ProviderErrorCode =
  | 'no_key'
  | 'key_unreadable'
  | 'invalid_key'
  | 'forbidden'
  | 'model_not_found'
  | 'bad_request'
  | 'rate_limited'
  | 'quota_exceeded'
  | 'server_error'
  | 'unreachable'
  | 'timeout'
  | 'bad_response'
  | 'empty_reply'
  | 'unusable_answer'
  | 'unknown';

export type ProviderTestResult =
  | { ok: true; model: string; latencyMs: number }
  | { ok: false; reason: string; code: ProviderErrorCode; retryable: boolean; latencyMs: number };

export type ModelsResult =
  | { ok: true; models: string[] }
  | { ok: false; reason: string; code: ProviderErrorCode; retryable: boolean };

export interface AiUsage {
  windowDays: number;
  runsLastHour: number;
  hourlyLimit: number;
  totals: { runs: number; failed: number; tokensIn: number; tokensOut: number };
  byProvider: Array<{ provider: string; runs: number; failed: number; tokensIn: number; tokensOut: number }>;
}

export type MapNodeKind = 'area' | 'concept' | 'skill' | 'technique' | 'tool';

export interface MapNode {
  ref: string;
  title: string;
  kind: MapNodeKind;
  summary?: string;
  parentRef?: string | null;
  buildsOn: string[];
  /** Existing topics (aliases like x1) that need this one first. Set by "break this topic down". */
  neededFor?: string[];
  alreadyKnown: boolean;
}

export type ConceptAction = 'explain' | 'simplify' | 'example' | 'diagram' | 'practice' | 'lesson';

export interface Lesson {
  summary: string;
  sections: Array<{ heading: string; body: string }>;
  keyPoints: string[];
  questions: Array<{ question: string; answer: string }>;
  searchTerms: string[];
}

export interface PracticeExercise {
  title: string;
  instructions: string;
  minutes: number;
  kind: 'practice' | 'review' | 'create';
}

export type ProposalRefs = Record<string, { id: string; title: string; kind: string }>;

export interface StarterMapProposal {
  id: string;
  spaceId: string;
  task: string;
  status: 'pending' | 'applied' | 'rejected' | 'undone';
  input: { description?: string; known?: string | null; interests?: string | null; source?: { type: string; id?: string } };
  /** `refs` is present for extractions: existing concepts new nodes may connect to. */
  payload: {
    nodes: MapNode[];
    refs?: ProposalRefs;
    stats: { skippedExisting: number; droppedDuplicates: number; droppedLinks: number };
  };
  provider: string | null;
  model: string | null;
  createdAt: string;
}

export interface LinkSuggestion {
  from: string;
  to: string;
  type: 'builds_on' | 'related_to';
  reason: string;
}

export interface LinkProposal {
  id: string;
  spaceId: string;
  task: string;
  status: 'pending' | 'applied' | 'rejected' | 'undone';
  payload: { links: LinkSuggestion[]; refs: ProposalRefs };
  provider: string | null;
  createdAt: string;
}

export interface PackSummary {
  key: string;
  name: string;
  description: string;
  creationKinds: string[];
  sessionFields: SessionField[];
  tools: Array<'timer' | 'metronome' | 'fretboard' | 'chords'>;
  modules: Array<{ key: string; name: string; description: string; concepts: number }>;
}

/** A space's free-text domain ("Music", "my music") matched to a pack by key or name. */
export function packForDomain(packs: PackSummary[], domain: string | undefined | null): PackSummary | undefined {
  const wanted = (domain ?? '').trim().toLowerCase();
  return wanted ? packs.find((p) => p.key === wanted || p.name.toLowerCase() === wanted) : undefined;
}

export interface PromptBundle {
  system: string;
  prompt: string;
  combined: string;
}

/** Sent with a rejected pasted reply: what was wrong, and a message to paste back into the chatbot to fix it. */
export interface InvalidReplyDetails {
  problem: 'empty' | 'no_json' | 'cut_off' | 'invalid_json' | 'wrong_shape';
  issues: Array<{ where: string; problem: string }>;
  fixPrompt: string;
}

export type ManualRequest = { mode: 'prompt' } | { mode: 'reply'; reply: string };

export interface ReflectionAnalysis {
  summary: string;
  themes: string[];
  struggles: Array<{ about: string; note: string }>;
  nextExperiment: { title: string; why: string };
  suggestedContext: Array<{ kind: 'focus' | 'avoid' | 'curious'; text: string }>;
}

export type AssistAction = 'summary' | 'rewrite' | 'questions' | 'reflection';

export interface StoredFile {
  id: string;
  name: string;
  kind: 'pdf' | 'audio';
  mime: string;
  size: number;
  spaceId: string | null;
  creationId: string | null;
  resourceId: string | null;
  noteId: string | null;
  createdAt: string;
}

export interface FileUsage {
  bytes: number;
  count: number;
  quotaBytes: number;
  maxUploadBytes: number;
}

export interface CompanionAction {
  kind: 'open_suggestion' | 'open_concept' | 'add_context' | 'start_reflection';
  label: string;
  href?: string;
  context?: { kind: 'focus' | 'avoid' | 'curious'; text: string };
}

export interface CompanionReply {
  reply: string;
  actions: CompanionAction[];
  provider: string;
}

export type GoalStatus = 'active' | 'paused' | 'archived';
export type ResourceKind = 'url' | 'youtube' | 'article' | 'book' | 'course' | 'song' | 'artist' | 'other';
export type ResourceStatus = 'to_explore' | 'using' | 'done_for_now';

export interface Resource {
  id: string;
  spaceId: string;
  kind: ResourceKind;
  title: string;
  url: string | null;
  author: string | null;
  summary: string | null;
  status: ResourceStatus;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  resourceConcepts: Array<{ conceptId: string; concept: { id: string; title: string } }>;
  resourceProjects: Array<{ projectId: string; project: { id: string; title: string } }>;
  resourceGoals: Array<{ goalId: string; goal: { id: string; title: string } }>;
}

export interface Goal {
  id: string;
  spaceId: string;
  title: string;
  why: string | null;
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
  _count?: { goalConcepts: number; goalProjects: number; resourceGoals: number };
}

export interface GoalDetail extends Goal {
  goalConcepts: Array<{ conceptId: string; concept: Concept }>;
  goalProjects: Array<{ projectId: string; project: Project }>;
  resourceGoals: Array<{ goalId: string; resource: Resource }>;
}

export type LinkType = 'concept' | 'project' | 'goal';

export type ContextKind = 'focus' | 'avoid' | 'curious' | 'priority';

export interface ContextItem {
  id: string;
  spaceId: string;
  kind: ContextKind;
  text: string;
  refType: 'concept' | 'project' | 'area' | null;
  refId: string | null;
  refTitle: string | null;
  expiresAt: string | null;
  clearedAt: string | null;
  createdAt: string;
}

export interface TodayGuidance {
  kind: 'empty_map' | 'sparse_map' | 'no_history' | 'nothing_fits';
  message: string;
  action: { label: string; href: string };
}

export interface StatusSuggestion {
  conceptId: string;
  title: string;
  from: ConceptStatus | null;
  to: ConceptStatus;
  reason: string;
}

export interface TodayResponse {
  activities: Activity[];
  statusSuggestions: StatusSuggestion[];
  context: ContextItem[];
  guidance: TodayGuidance | null;
  /** Plain counts, used to show a newcomer less. */
  stats?: { topics: number; sessions: number };
}

export interface InspectedCandidate {
  key: string;
  title: string;
  reason: string;
  type: SessionKind;
  tier: ActivityTier;
  estimatedMinutes: number;
  score: number;
  selected: boolean;
  rank: number | null;
  rejectedBecause: 'too_long' | 'lower_score' | null;
  breakdown: Array<{ term: string; value: number; weight: number; contribution: number }>;
}

export interface TodayInspection {
  run: { id: string; intent: Intent; minutes: number; engineVersion: string; createdAt: string } | null;
  candidates: InspectedCandidate[];
}

export type SearchResultType = 'concept' | 'note' | 'resource' | 'project' | 'creation';

export interface SearchResult {
  type: SearchResultType;
  id: string;
  title: string;
  snippet: string | null;
  rank: number;
}

export interface CoachInsight {
  headline: string;
  observations: string[];
  suggestion: { text: string; intent: Intent };
}
export interface CoachOutcome {
  insight: CoachInsight;
  provider: string;
  cached?: { savedAt: string };
}

export interface SpaceSummary {
  id: string;
  name: string;
  domainKey: string;
  createdAt: string;
  current: boolean;
  counts: { topics: number; notes: number; sessions: number; resources: number; projects: number; files: number };
}
