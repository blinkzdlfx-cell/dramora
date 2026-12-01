import type {
  ApprovalCard,
  AssumptionsCard,
  AutonomyMode,
  ChatMessage,
  DeliveryMode,
  EntityRecord,
  FailureReport,
  Project,
  ProjectDocument,
  ReferenceCard,
  SceneRecord,
  ShotRecord,
  TaskPlan,
  WorkspaceSurface,
} from '../../types';
import { formatNowTime, uid } from '../../lib/utils';

export interface ChatRuntime {
  messages: ChatMessage[];
  isRunning: boolean;
  stopRequested: boolean;
  activeTaskLabel: string | null;
  sendMessage: (text: string, deliveryChoice?: DeliveryMode) => void;
  stop: () => void;
  retry: (messageId?: string) => void;
  continueTask: (messageId?: string) => void;
}

export interface WorkspacePatch {
  addScene?: SceneRecord;
  addShot?: ShotRecord;
  addReferenceCard?: ReferenceCard;
  addDocument?: ProjectDocument;
  addEntity?: EntityRecord;
}

export interface SimulatedTurnResult {
  replyText: string;
  contextUsed: string[];
  taskPlan?: TaskPlan;
  approvalCard?: ApprovalCard;
  assumptionsCard?: AssumptionsCard;
  discoveryChips?: string[];
  deliveryChoice?: DeliveryMode;
  artifactLinks?: ChatMessage['artifactLinks'];
  failureReport?: FailureReport;
  status: ChatMessage['status'];
  patch?: WorkspacePatch;
}

export function buildDramoraTurn(params: {
  prompt: string;
  project: Project;
  autonomy: AutonomyMode;
  activeSurface: WorkspaceSurface;
  focusLabel: string;
  deliveryChoice?: DeliveryMode;
  contextTitles: string[];
}): SimulatedTurnResult {
  const {
    prompt,
    project,
    autonomy,
    activeSurface,
    focusLabel,
    deliveryChoice,
    contextTitles,
  } = params;
  const lower = prompt.toLowerCase();

  // Failure simulation for testing 4-part FailureReport & Retry rules
  if (lower.includes('simulate failure') || lower.includes('test error')) {
    const permanent = lower.includes('permanent');
    return {
      replyText: 'Task halted before finishing all requested steps.',
      status: 'failed',
      contextUsed: contextTitles,
      taskPlan: {
        id: uid('tp'),
        title: 'Multi-step Breakdown Pass',
        autonomyAtStart: autonomy,
        steps: [
          {
            id: uid('ts'),
            label: 'Read project canon and active scene context',
            status: 'Completed',
          },
          {
            id: uid('ts'),
            label: 'Draft structured shot specifications',
            status: permanent ? 'Pending' : 'Failed – retry available',
          },
        ],
      },
      failureReport: {
        completed: 'Loaded active project context and validated existing entity IDs.',
        notCompleted: 'New shot specification and prompt card were not written.',
        cause: permanent
          ? 'Requested format specification conflicts with locked project constraints.'
          : 'Temporary timeout while preparing external tool syntax notes.',
        proposedNextStep: permanent
          ? 'Adjust your request or unlock the target scene before re-running.'
          : 'Retry this step to resume from the validated project context.',
        retryable: !permanent,
      },
    };
  }

  const chosenDelivery: DeliveryMode =
    deliveryChoice ??
    (lower.includes('multiple')
      ? 'Multiple organised documents'
      : lower.includes('progressive')
      ? 'Progressive delivery'
      : lower.includes('document') || lower.includes('treatment') || lower.includes('brief')
      ? 'One document'
      : 'Complete text response');

  // Guided mode emphasizes conversational discovery & assumptions before heavy generation
  if (autonomy === 'Guided' && !lower.includes('proceed') && !lower.includes('accept assumptions')) {
    const isAiVideo = project.studio === 'ai_video';
    return {
      replyText: `Before staging new material for ${project.title} (${focusLabel}), confirm these assumptions or pick a quick direction below:`,
      status: 'complete',
      contextUsed: contextTitles,
      assumptionsCard: {
        id: uid('asm'),
        status: 'Pending',
        assumptions: isAiVideo
          ? [
              `Target framing stays ${project.settings.aspectRatio ?? 'flexible until set in Project Settings'}`,
              'Keep existing approved character sheets and palette tokens locked',
              'Prepare prompts for external video tools (Dramora does not render video)',
            ]
          : [
              'Preserve current screenplay scene order and canon character voices',
              'Stage revisions as non-destructive proposals for your review',
              'Keep acoustic and blocking notes separated from dialogue',
            ],
      },
      discoveryChips: isAiVideo
        ? [
            'Proceed with 2200K warm practical lighting',
            'Use 50mm lateral camera movement',
            'Create a 16:9 character turnaround sheet',
          ]
        : [
            'Proceed with restrained subtext dialogue',
            'Focus on physical blocking over exposition',
            'Compile a Production Prep brief instead',
          ],
      deliveryChoice: chosenDelivery,
    };
  }

  // AI Video Studio deliverables
  if (project.studio === 'ai_video') {
    const wantsRef =
      lower.includes('reference') ||
      lower.includes('card') ||
      lower.includes('character sheet') ||
      lower.includes('look');
    const wantsScene = lower.includes('scene') || lower.includes('breakdown');

    if (wantsRef) {
      const cardId = uid('card');
      const isCharSheet = lower.includes('character');
      const card: ReferenceCard = {
        id: cardId,
        project_id: project.id,
        mediaKind: 'IMAGE',
        cardType: isCharSheet ? 'character_sheet' : 'environment_sheet',
        title: isCharSheet
          ? 'CHARACTER TURNAROUND – DRAFT SHEET'
          : 'PLATFORM WET CONCRETE – LOOK CARD',
        aspectRatio: isCharSheet ? '16:9' : project.settings.aspectRatio ?? '16:9',
        generalPrompt: isCharSheet
          ? '16:9 multi-view character turnaround: front, side, back, 3/4, close-up and expression states in restrained practical lighting.'
          : 'Rain-slicked concrete platform under 2200K sodium vapor rim lighting, crisp specular puddle reflections, zero cyan tint.',
        negativePrompt: 'No neon sci-fi glow, no CGI gloss, no text overlays.',
        previewSummary: isCharSheet
          ? '16:9 multi-view turnaround sheet prepared for external generation.'
          : 'Sodium rim lighting & wet stone contrast guide.',
        lighting: '2200K Practical Rim · -2 EV Shadow Fill',
        palette: 'Basalt #121419 · Warm Sodium #D4943A · Mist #3B4252',
        status: autonomy === 'Autonomous' ? 'Approved' : 'Awaiting approval',
        provenance: 'Dramora',
        promptHistory: [
          {
            id: uid('ph'),
            timestamp: formatNowTime(),
            author: 'Dramora',
            generalPrompt: isCharSheet
              ? '16:9 multi-view character turnaround...'
              : 'Rain-slicked concrete platform under 2200K sodium vapor rim lighting...',
            negativePrompt: 'No neon sci-fi glow, no CGI gloss.',
            notes: `Staged in ${autonomy} mode`,
          },
        ],
        dependencies: [],
        notes: 'Prepared for external visual generation; Dramora does not host or render media.',
        characterSheetSpec: isCharSheet
          ? {
              views: ['Front', 'Side', 'Back', '3/4', 'Facial close-up'],
              expressions: ['Neutral', 'Guarded', 'Alert'],
              distinguishingFeatures: 'Defined in linked entity profile',
              clothingAndAccessories: 'Layered practical outerwear',
              extraAngles: 'Rain-collar silhouette detail',
            }
          : undefined,
        updated_at: 'Just now',
      };

      return {
        replyText:
          autonomy === 'Autonomous'
            ? `Added "${card.title}" directly to Visual Reference Cards with 16:9 multi-view prompt structure and lighting guardrails.`
            : `Staged "${card.title}" as a proposed Visual Reference Card. Approve it below or edit the prompt before locking it into Reference Packs.`,
        status: 'complete',
        contextUsed: contextTitles,
        deliveryChoice: chosenDelivery,
        taskPlan: {
          id: uid('tp'),
          title: 'Visual Reference Card Preparation',
          autonomyAtStart: autonomy,
          steps: [
            {
              id: uid('ts'),
              label: 'Align lighting & palette tokens with Project Bible',
              status: 'Completed',
            },
            {
              id: uid('ts'),
              label: 'Stage Visual Reference Card',
              status:
                autonomy === 'Autonomous' ? 'Completed' : 'Needs your approval',
              deliveredSurface: 'references',
              deliveredSummary: card.title,
            },
          ],
        },
        approvalCard:
          autonomy === 'Autonomous'
            ? undefined
            : {
                id: uid('app'),
                title: card.title,
                targetType: 'reference_card',
                targetId: card.id,
                targetSurface: 'references',
                status: 'Proposed idea',
                factClass: 'Proposed idea',
                summary: card.previewSummary,
                previewDetail: card.generalPrompt,
              },
        artifactLinks: [
          {
            label: 'Open in Visual References',
            targetSurface: 'references',
            targetId: card.id,
            summary: `${card.mediaKind} · ${card.aspectRatio}`,
          },
        ],
        patch: { addReferenceCard: card },
      };
    }

    if (wantsScene) {
      const sceneId = uid('sc');
      const newScene: SceneRecord = {
        id: sceneId,
        project_id: project.id,
        title: 'Mezzanine Escalator Descent',
        slugline: 'INT. WEST CONCOURSE TUNNEL - 02:27 AM',
        location: 'West Concourse Tunnel',
        timeOfDay: '02:27 AM · Interior',
        mood: 'Brushed overhead tungsten tubes, wet tile reflections',
        summary:
          'Subject descends toward Platform 4 while checking the dispatch envelope against the station clock.',
        durationSec: 14,
        status: autonomy === 'Autonomous' ? 'Canon' : 'Proposal',
        entity_ids: [],
        reference_card_ids: [],
        linked_document_ids: [],
        storyOrder: 99,
        shootingOrder: 99,
        continuityNotes: 'Maintain coat moisture continuity from exterior plaza.',
        provenance: 'Dramora',
      };

      return {
        replyText: `Prepared new scene breakdown "${newScene.title}" (${newScene.durationSec}s) inside Scenes. Display numbering updates automatically from scene order while keeping stable links.`,
        status: 'complete',
        contextUsed: contextTitles,
        deliveryChoice: chosenDelivery,
        taskPlan: {
          id: uid('tp'),
          title: 'Scene Breakdown Draft',
          autonomyAtStart: autonomy,
          steps: [
            {
              id: uid('ts'),
              label: 'Check timeline & lighting continuity',
              status: 'Completed',
            },
            {
              id: uid('ts'),
              label: 'Stage Scene Workspace record',
              status:
                autonomy === 'Autonomous' ? 'Completed' : 'Needs your approval',
              deliveredSurface: 'scenes',
              deliveredSummary: newScene.title,
            },
          ],
        },
        approvalCard:
          autonomy === 'Autonomous'
            ? undefined
            : {
                id: uid('app'),
                title: newScene.title,
                targetType: 'scene',
                targetId: newScene.id,
                targetSurface: 'scenes',
                status: 'Proposed idea',
                factClass: 'Proposed idea',
                summary: `${newScene.location} · ${newScene.durationSec}s`,
                previewDetail: newScene.summary,
              },
        artifactLinks: [
          {
            label: 'Open Scene Workspace',
            targetSurface: 'scenes',
            targetId: newScene.id,
            summary: newScene.title,
          },
        ],
        patch: { addScene: newScene },
      };
    }

    // Default AI Video: Shot + Video Prompt Card
    const cardId = uid('card');
    const card: ReferenceCard = {
      id: cardId,
      project_id: project.id,
      mediaKind: 'VIDEO',
      cardType: 'video_prompt',
      title: 'PROPOSED VIDEO PROMPT – PLATFORM DEPARTURE',
      aspectRatio: project.settings.aspectRatio ?? '16:9',
      generalPrompt:
        '65mm anamorphic frame, slow 6-second push-in on solitary figure standing beside a wet concrete rail platform at 2:30 AM. Warm amber rim light catches steam drifting across dark slate air, 24fps.',
      negativePrompt: 'No rapid whip cuts, no digital sharpening, no neon tint.',
      platformSettings: {
        platform: 'Veo 3',
        params: '6s · 65mm Anamorphic · Push-In',
        notes: 'Verify consistency against character sheet.',
      },
      previewSummary: '6s slow push-in video prompt staged for external generation.',
      lighting: '2200K Amber Rim · Soft Steam Scatter',
      palette: 'Slate #191D24 · Amber #D4943A',
      status: autonomy === 'Autonomous' ? 'Approved' : 'Awaiting approval',
      provenance: 'Dramora',
      promptHistory: [
        {
          id: uid('ph'),
          timestamp: formatNowTime(),
          author: 'Dramora',
          generalPrompt:
            '65mm anamorphic frame, slow 6-second push-in on solitary figure...',
          negativePrompt: 'No rapid whip cuts, no digital sharpening.',
          notes: 'Initial Dramora prompt proposal.',
        },
      ],
      dependencies: [],
      notes: 'Ready to copy into external video generator.',
      videoSpec: {
        motion: 'Drifting locomotive steam and subtle coat hem movement',
        action: 'Subject turns slightly as train headlight sweeps background wall',
        cameraMovement: 'Slow 65mm push-in',
        durationSec: 6,
        startState: 'Medium-wide silhouette at yellow platform line',
        endState: 'Tight profile as express train enters background',
      },
      updated_at: 'Just now',
    };

    const shot: ShotRecord = {
      id: uid('sh'),
      project_id: project.id,
      scene_id: 'sc-mt-1',
      framing: 'Tight Profile Push',
      movement: 'Slow 6-second push-in on 65mm prime',
      lens: '65mm Anamorphic',
      durationSec: 6,
      targetTool: 'Veo 3',
      notes: 'Keep background lights softly stretched.',
      reference_card_ids: [cardId],
      provenance: 'Dramora',
    };

    return {
      replyText: `Prepared a proposed 6s video prompt card and matching shot specification for ${focusLabel}. Copy it to your external video platform once approved.`,
      status: 'complete',
      contextUsed: contextTitles,
      deliveryChoice: chosenDelivery,
      taskPlan: {
        id: uid('tp'),
        title: 'Shot & Prompt Preparation',
        autonomyAtStart: autonomy,
        steps: [
          {
            id: uid('ts'),
            label: 'Derive camera movement & clip duration',
            status: 'Completed',
            deliveredSurface: 'scenes',
            deliveredSummary: 'Shot spec prepared (6s)',
          },
          {
            id: uid('ts'),
            label: 'Stage Video Prompt Card for external tool',
            status:
              autonomy === 'Autonomous' ? 'Completed' : 'Needs your approval',
            deliveredSurface: 'references',
            deliveredSummary: card.title,
          },
        ],
      },
      approvalCard:
        autonomy === 'Autonomous'
          ? undefined
          : {
              id: uid('app'),
              title: card.title,
              targetType: 'reference_card',
              targetId: card.id,
              targetSurface: 'references',
              status: 'Proposed idea',
              factClass: 'Proposed idea',
              summary: '6s Veo 3 push-in prompt + linked Shot spec',
              previewDetail: card.generalPrompt,
            },
      artifactLinks: [
        {
          label: 'Open Video Prompt Card',
          targetSurface: 'references',
          targetId: card.id,
          summary: `${card.aspectRatio} · Veo 3`,
        },
        {
          label: 'View in Scene Shots',
          targetSurface: 'scenes',
          summary: '65mm Anamorphic · 6s',
        },
      ],
      patch: { addReferenceCard: card, addShot: shot },
    };
  }

  // Film Studio deliverables
  const docId = uid('doc');
  const newDoc: ProjectDocument = {
    id: docId,
    project_id: project.id,
    category: lower.includes('character') ? 'Characters' : 'Production',
    title: lower.includes('brief') || lower.includes('document') || lower.includes('treatment')
      ? 'Scene 03 Acoustic & Blocking Brief'
      : 'Proposed Scene 03 Draft Notes',
    excerpt:
      'Blocking geometry around the reel-to-reel tape bench and low-frequency diesel room tone.',
    contentJson: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Machine Shop Office — Blocking & Tone' }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Keep both characters on opposite sides of the steel workbench until the quarter-inch splice catches on the capstan. Hold camera on physical tape motion rather than reaction close-ups for the first twelve seconds.',
            },
          ],
        },
      ],
    },
    related_entity_ids: [],
    related_card_ids: [],
    pinned: false,
    archived: false,
    updated_at: 'Just now',
    provenance: 'Dramora',
  };

  return {
    replyText: `Prepared "${newDoc.title}" inside Project Documents (${activeSurface === 'screenplay' ? 'kept separate from your locked script pages' : 'ready for Tiptap editing and diff review'}).`,
    status: 'complete',
    contextUsed: contextTitles,
    deliveryChoice: chosenDelivery,
    taskPlan: {
      id: uid('tp'),
      title: 'Film Studio Deliverable Preparation',
      autonomyAtStart: autonomy,
      steps: [
        {
          id: uid('ts'),
          label: 'Review established screenplay & character canon',
          status: 'Completed',
        },
        {
          id: uid('ts'),
          label: `Deliver ${chosenDelivery}`,
          status:
            autonomy === 'Autonomous' ? 'Completed' : 'Needs your approval',
          deliveredSurface: 'documents',
          deliveredSummary: newDoc.title,
        },
      ],
    },
    approvalCard:
      autonomy === 'Autonomous'
        ? undefined
        : {
            id: uid('app'),
            title: newDoc.title,
            targetType: 'document',
            targetId: newDoc.id,
            targetSurface: 'documents',
            status: 'Proposed idea',
            factClass: 'Proposed idea',
            summary: newDoc.excerpt,
            previewDetail:
              'Keep both characters on opposite sides of the steel workbench until the splice catches.',
          },
    artifactLinks: [
      {
        label: 'Open in Project Documents',
        targetSurface: 'documents',
        targetId: newDoc.id,
        summary: newDoc.category,
      },
    ],
    patch: { addDocument: newDoc },
  };
}
