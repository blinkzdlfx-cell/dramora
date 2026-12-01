export type StudioType = 'ai_video' | 'film';

export type AutonomyMode = 'Guided' | 'Balanced' | 'Autonomous';

export type StoryStructureId =
  | 'three_act'
  | 'five_act'
  | 'hero_journey'
  | 'save_the_cat'
  | 'nonlinear'
  | 'in_medias_res'
  | 'episodic'
  | 'custom';

export type AspectRatioPreset =
  | '16:9'
  | '9:16'
  | '1:1'
  | '4:3'
  | '21:9'
  | 'Custom';

export type MainRoute =
  | 'landing'
  | 'signin'
  | 'signup'
  | 'terms'
  | 'privacy'
  | 'dashboard'
  | 'ai_video_studio'
  | 'film_studio'
  | 'projects'
  | 'settings'
  | 'workspace';

export type WorkspaceSurface =
  | 'overview'
  | 'documents'
  | 'screenplay'
  | 'references'
  | 'entities'
  | 'scenes'
  | 'timeline'
  | 'relationship_map'
  | 'platform_research'
  | 'production_prep'
  | 'project_settings';

export type AutosaveState =
  | 'saved'
  | 'saving'
  | 'offline'
  | 'save_failed'
  | 'reconnecting';

export type TiptapJSONContent = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapJSONContent[];
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  text?: string;
};

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  workspaceName: string;
  avatarUrl: string;
}

export interface AuthSession {
  signedIn: boolean;
  user: UserProfile | null;
  sessionExpired: boolean;
  tosAcceptedVersion?: string;
  privacyAcceptedVersion?: string;
  policyAcceptedAt?: string;
}

export interface ProjectSettings {
  aspectRatio?: AspectRatioPreset;
  customAspectRatio?: string;
  genre?: string;
  duration?: string;
  language?: string;
  visualStyle?: string;
  /** Production format (feature, short, series, episode), independent of narrative structure. */
  productionFormat?: string;
  storyStructure?: StoryStructureId;
  customStoryStructure?: string;
  recommendationDismissed?: boolean;
  recommendedAspectRatio?: AspectRatioPreset;
  recommendationReason?: string;
}

export interface StoryBeat {
  id: string;
  /** Structure-specific part label, e.g. Act II, Sequence 4, Episode 2, or Part B. */
  act: string;
  sequenceTitle?: string;
  title: string;
  pageRange: string;
  description: string;
  status: 'Locked' | 'Drafting' | 'Outline';
}

export interface ProductionPrepData {
  breakdownNotes: string;
  castList: string[];
  locationsList: string[];
  propsList: string[];
  wardrobeNotes: string;
  shootingScheduleNotes: string;
  productionNotes: string;
  callSheetSummary: string;
}

export interface ProjectBibleSection {
  id: string;
  title: string;
  summary: string;
  active: boolean;
}

export interface Project {
  id: string;
  owner_id: string;
  title: string;
  studio: StudioType;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
  settings: ProjectSettings;
  description: string;
  stage: string;
  visibility: 'Private';
  // Film & Story fields
  logline: string;
  synopsis: string;
  themes: string[];
  plotSummary: string;
  treatmentSummary: string;
  storyBeats: StoryBeat[];
  productionPrep: ProductionPrepData;
  bibleSections: ProjectBibleSection[];
  // Lightweight accent color for text/gradient cover placeholder (no generated image)
  coverTone: string;
}

export interface Conversation {
  id: string;
  owner_id: string;
  project_id: string;
  title: string;
  status: 'active' | 'archived';
  updated_at: string;
  contextScopeSummary?: string;
}

export type TaskStepStatus =
  | 'Pending'
  | 'In progress'
  | 'Completed'
  | 'Needs your approval'
  | 'Failed – retry available';

export interface TaskStep {
  id: string;
  label: string;
  status: TaskStepStatus;
  deliveredSurface?: WorkspaceSurface;
  deliveredSummary?: string;
}

export interface TaskPlan {
  id: string;
  title: string;
  autonomyAtStart: AutonomyMode;
  steps: TaskStep[];
}

export interface ApprovalCard {
  id: string;
  title: string;
  targetType: 'scene' | 'shot' | 'document' | 'reference_card' | 'entity' | 'screenplay';
  targetId?: string;
  targetSurface: WorkspaceSurface;
  status: 'Proposed idea' | 'Approved' | 'Rejected' | 'Regenerate requested';
  factClass: 'Established fact' | 'Proposed idea' | 'Unresolved decision';
  summary: string;
  previewDetail: string;
}

export interface AssumptionsCard {
  id: string;
  assumptions: string[];
  status: 'Pending' | 'Accepted' | 'Changed';
}

export type DeliveryMode =
  | 'Complete text response'
  | 'One document'
  | 'Multiple organised documents'
  | 'Progressive delivery';

export interface FailureReport {
  completed: string;
  notCompleted: string;
  cause: string;
  proposedNextStep: string;
  retryable: boolean;
}

export interface ArtifactLink {
  label: string;
  targetSurface: WorkspaceSurface;
  targetId?: string;
  summary: string;
}

export interface ChatPromptCard {
  cardId: string;
  title: string;
  mediaKind: 'IMAGE' | 'VIDEO';
  aspectRatio: AspectRatioPreset;
  preview: string;
  promptText: string;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  status: 'complete' | 'interrupted' | 'failed';
  contextUsed?: string[];
  taskPlan?: TaskPlan;
  approvalCard?: ApprovalCard;
  assumptionsCard?: AssumptionsCard;
  discoveryChips?: string[];
  deliveryChoice?: DeliveryMode;
  artifactLinks?: ArtifactLink[];
  failureReport?: FailureReport;
  quotaReached?: boolean;
  promptCard?: ChatPromptCard;
}

export type DocumentCategory =
  | 'Development'
  | 'Characters'
  | 'Screenplay'
  | 'Production'
  | 'Reference';

export interface DocumentFolder {
  id: string;
  project_id: string;
  name: string;
  parent_id?: string;
}

export interface ProjectDocument {
  id: string;
  project_id: string;
  folder_id?: string;
  category: DocumentCategory;
  title: string;
  contentJson: TiptapJSONContent;
  excerpt: string;
  originating_conversation_id?: string;
  related_entity_ids: string[];
  related_card_ids: string[];
  pinned: boolean;
  archived: boolean;
  updated_at: string;
  provenance: 'User' | 'Dramora' | 'Dramora (Edited)';
}

export interface ScreenplayDocument {
  id: string;
  project_id: string;
  title: string;
  contentJson: TiptapJSONContent;
  updated_at: string;
}

export type ReferenceCardType =
  | 'image_prompt'
  | 'video_prompt'
  | 'character_sheet'
  | 'environment_sheet'
  | 'costume_sheet'
  | 'prop_sheet'
  | 'creature_sheet';

export type ReferenceCardStatus =
  | 'Draft'
  | 'Awaiting approval'
  | 'Approved'
  | 'Needs revision'
  | 'Archived';

export interface PromptRevision {
  id: string;
  timestamp: string;
  author: 'User' | 'Dramora';
  generalPrompt: string;
  negativePrompt: string;
  notes: string;
}

export interface CharacterSheetSpec {
  views: string[];
  expressions: string[];
  distinguishingFeatures: string;
  clothingAndAccessories: string;
  extraAngles: string;
}

export interface VideoPromptSpec {
  motion: string;
  action: string;
  cameraMovement: string;
  durationSec: number;
  startState: string;
  endState: string;
  timelineBeat?: string;
}

export interface ReferenceCard {
  id: string;
  project_id: string;
  mediaKind: 'IMAGE' | 'VIDEO';
  cardType: ReferenceCardType;
  title: string;
  entity_id?: string;
  scene_id?: string;
  shot_id?: string;
  aspectRatio: AspectRatioPreset;
  generalPrompt: string;
  negativePrompt: string;
  platformSettings?: {
    platform: string;
    params: string;
    notes: string;
  };
  previewSummary: string;
  lighting: string;
  palette: string;
  externalReferenceUrl?: string;
  status: ReferenceCardStatus;
  provenance: 'User' | 'Dramora' | 'Merged';
  promptHistory: PromptRevision[];
  dependencies: string[];
  notes: string;
  videoSpec?: VideoPromptSpec;
  characterSheetSpec?: CharacterSheetSpec;
  visualIdentityProfileId?: string;
  updated_at: string;
}

export interface VisualIdentityProfile {
  id: string;
  project_id: string;
  entity_id: string;
  name: string;
  stableTraits: string[];
  variableTraits: string[];
  linkedCardIds: string[];
  status: 'Draft' | 'Approved';
}

export interface ProductionPack {
  id: string;
  project_id: string;
  title: string;
  scope: 'project' | 'scene' | 'entities';
  target_ids: string[];
  includedCardIds: string[];
  missingWarnings: string[];
  created_at: string;
}

export type EntityType =
  | 'character'
  | 'location'
  | 'prop'
  | 'costume'
  | 'organisation'
  | 'vehicle'
  | 'creature'
  | 'custom';

export type CanonStatus =
  | 'Canon'
  | 'Proposal'
  | 'Unresolved'
  | 'Rejected'
  | 'Deprecated';

export interface EntityRecord {
  id: string;
  project_id: string;
  type: EntityType;
  name: string;
  canonStatus: CanonStatus;
  summary: string;
  details: Record<string, string>;
  visualProfileId?: string;
  duplicateCandidateId?: string;
  updated_at: string;
}

export interface SceneRecord {
  id: string;
  project_id: string;
  title: string;
  slugline?: string;
  location: string;
  timeOfDay: string;
  mood: string;
  summary: string;
  beatGoal?: string;
  durationSec: number;
  estimatedPages?: string;
  status: 'Canon' | 'Proposal' | 'Draft' | 'Locked';
  entity_ids: string[];
  reference_card_ids: string[];
  linked_document_ids: string[];
  storyOrder: number;
  shootingOrder: number;
  continuityNotes?: string;
  provenance: 'User' | 'Dramora';
}

export interface ShotRecord {
  id: string;
  project_id: string;
  scene_id: string;
  framing: string;
  movement: string;
  lens: string;
  durationSec: number;
  targetTool: string;
  notes: string;
  reference_card_ids: string[];
  provenance: 'User' | 'Dramora';
}

export interface SegmentRecord {
  id: string;
  project_id: string;
  scene_id: string;
  shot_id?: string;
  title: string;
  targetDurationSec: number;
  durationSec: number;
  handoffNote: string;
  promptSummary: string;
}

export interface TimelineEvent {
  id: string;
  project_id: string;
  title: string;
  storyTimestamp: string;
  storyOrder: number;
  screenplayOrder: number;
  shootingOrder: number;
  isFlashback?: boolean;
  simultaneousGroup?: string;
  scene_id?: string;
  entity_ids: string[];
  notes: string;
}

export interface ContinuityFinding {
  id: string;
  project_id: string;
  scene_id?: string;
  severity: 'Warning' | 'Conflict' | 'Note';
  summary: string;
  evidence: string;
  affectedIds: string[];
  status: 'Open' | 'Resolved' | 'Dismissed';
}

export interface PlatformResearchNote {
  id: string;
  platformName: string;
  version: string;
  bestFor: string;
  maxClipLength: string;
  motionControl: string;
  promptSyntaxNotes: string;
  caveats: string;
  source: string;
  dateChecked: string;
  verificationStatus: 'Verified' | 'General guidance';
}

export interface VersionEntry {
  id: string;
  project_id: string;
  targetKind:
    | 'project'
    | 'document'
    | 'screenplay'
    | 'scene'
    | 'shot'
    | 'prompt'
    | 'reference_card';
  targetId: string;
  label: string;
  kind:
    | 'Autosaved working draft'
    | 'Named version'
    | 'AI checkpoint'
    | 'Restored';
  timestamp: string;
  author: string;
  description: string;
  snapshotJson: unknown;
  snapshotLines: string[];
}

export interface ActivityEvent {
  id: string;
  project_id: string;
  projectTitle: string;
  studio: StudioType;
  action: string;
  timestamp: string;
}

export interface WorkspaceSettings {
  defaultAutonomy: AutonomyMode;
  screenplayFontSize: 'Standard (12pt)' | 'Comfortable (14pt)';
  autoCheckpointMinutes: 5 | 10 | 15;
  defaultTargetPlatform:
    | 'Not verified'
    | 'Runway Gen-4'
    | 'Veo 3'
    | 'Kling 2.1'
    | 'Sora';
  showSceneNumbersInScript: boolean;
  notifyOnApprovalNeeded: boolean;
  notifyOnContinuityWarning: boolean;
  simulateOffline: boolean;
  simulateQuotaReached: boolean;
}
