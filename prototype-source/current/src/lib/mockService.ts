import type {
  ActivityEvent,
  AuthSession,
  ChatMessage,
  ContinuityFinding,
  Conversation,
  DocumentFolder,
  EntityRecord,
  PlatformResearchNote,
  ProductionPack,
  Project,
  ProjectDocument,
  ReferenceCard,
  SceneRecord,
  ScreenplayDocument,
  SegmentRecord,
  ShotRecord,
  StudioType,
  TimelineEvent,
  UserProfile,
  VersionEntry,
  VisualIdentityProfile,
  WorkspaceSettings,
} from '../types';
import { formatDateStamp, uid } from './utils';

export const POLICY_VERSIONS = {
  terms: 'v2.1 · Nov 2026',
  privacy: 'v2.1 · Nov 2026',
};

export const DEMO_USER: UserProfile = {
  id: 'usr-maya-lin',
  name: 'Maya Lin',
  email: 'maya@northlightunit.studio',
  role: 'Creative Producer',
  workspaceName: 'Northlight Unit',
  avatarUrl: '/src/assets/images/avatar_director_profile_1796075397010.jpg',
};

export const INITIAL_SETTINGS: WorkspaceSettings = {
  defaultAutonomy: 'Balanced',
  screenplayFontSize: 'Standard (12pt)',
  autoCheckpointMinutes: 10,
  defaultTargetPlatform: 'Not verified',
  showSceneNumbersInScript: true,
  notifyOnApprovalNeeded: true,
  notifyOnContinuityWarning: true,
  simulateOffline: false,
  simulateQuotaReached: false,
};

export const INITIAL_PLATFORM_RESEARCH: PlatformResearchNote[] = [
  {
    id: 'res-runway',
    platformName: 'Runway Gen-4',
    version: 'Gen-4 / Turbo',
    bestFor: 'Atmospheric establishing plates & controlled slow dolly motion',
    maxClipLength: '10s native',
    motionControl: 'Camera vector + reference keyframe locking',
    promptSyntaxNotes:
      'Lead with lens focal length and physical camera movement; keep lighting temperature concise.',
    caveats: 'Keep background crowd sparse in low-key night shots.',
    source: 'Runway Gen-4 Prompting Guide (external docs)',
    dateChecked: '2026-11-18',
    verificationStatus: 'Verified',
  },
  {
    id: 'res-veo',
    platformName: 'Veo 3',
    version: 'Production Release',
    bestFor: 'Coherent character continuity & wet-surface specular realism',
    maxClipLength: '8s native',
    motionControl: 'Natural physics pacing + subtle dialogue sync cues',
    promptSyntaxNotes:
      'Specify fabric weight ("heavy charcoal wool") so rain and wind stay physically grounded.',
    caveats: 'State color temperature explicitly ("warm sodium 2200K") to avoid cool white balance drift.',
    source: 'Google DeepMind Veo Model Notes (external)',
    dateChecked: '2026-11-22',
    verificationStatus: 'Verified',
  },
  {
    id: 'res-kling',
    platformName: 'Kling 2.1',
    version: 'Master Mode',
    bestFor: 'Rack-focus glass reflections & stationary tension beats',
    maxClipLength: '10s native',
    motionControl: 'Motion brush + start/end frame interpolation',
    promptSyntaxNotes:
      'Anchor start and end states when shooting through glass partitions or signage.',
    caveats: 'Disable high-motion variance near fine architectural lettering.',
    source: 'Community field benchmark',
    dateChecked: '2026-10-29',
    verificationStatus: 'General guidance',
  },
  {
    id: 'res-sora',
    platformName: 'Sora',
    version: 'Production Build',
    bestFor: 'Large-scale architectural stillness & gradual atmospheric sky shifts',
    maxClipLength: '15s native',
    motionControl: 'Subtle mechanical pacing with static camera lock',
    promptSyntaxNotes:
      'Describe architectural geometry explicitly ("cantilevered concrete piers").',
    caveats: 'Verify horizon line remains level across full 15s span.',
    source: 'External production testing notes',
    dateChecked: '2026-11-04',
    verificationStatus: 'General guidance',
  },
];

export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-midnight-transit',
    owner_id: DEMO_USER.id,
    title: 'Midnight Transit',
    studio: 'ai_video',
    status: 'active',
    created_at: '2026-11-20',
    updated_at: 'Today, 13:18',
    settings: {
      aspectRatio: '21:9',
      genre: 'Neo-Noir Thriller',
      duration: '90s Sequence',
      language: 'English',
      visualStyle: '2200K sodium vapor rain reflections, 35mm anamorphic',
      productionFormat: 'Anamorphic Short Sequence',
      recommendationDismissed: true,
    },
    description:
      'Neo-noir nocturnal transit sequence prepared for anamorphic external video generation pipelines.',
    stage: 'Prompt Prep',
    visibility: 'Private',
    logline:
      'At 2:15 AM, an archivist drops an unlogged dispatch envelope inside Central Station before vanishing onto the Eastbound Express.',
    synopsis:
      'Three interconnected nocturnal scenes following Elena Vance across a rain-slicked European tram plaza, through a glass-partitioned ticket hall, and onto Sub-Level Platform 4.',
    themes: ['Institutional memory', 'Nocturnal surveillance', 'Quiet urgency'],
    plotSummary: 'Arrival at plaza -> Locker 14B drop -> Platform departure wipe.',
    treatmentSummary:
      'Warm 2200K sodium practicals against deep slate shadows; zero cyan fill.',
    storyBeats: [
      {
        id: 'beat-mt-1',
        act: 'Act I',
        sequenceTitle: 'Plaza Approach',
        title: 'Cobblestone Crossing',
        pageRange: '00:00–00:18',
        description: 'Elena crosses wet tram tracks toward the terminal.',
        status: 'Locked',
      },
      {
        id: 'beat-mt-2',
        act: 'Act II',
        sequenceTitle: 'Concourse Drop',
        title: 'Locker 14B Partition',
        pageRange: '00:18–00:42',
        description: 'Glass reflection reveals Elias watching from mezzanine.',
        status: 'Drafting',
      },
    ],
    productionPrep: {
      breakdownNotes: '3 exterior/interior night setups; 3 primary external platforms.',
      castList: ['Elena Vance', 'Elias Thorne'],
      locationsList: ['Old Town Transit Plaza', 'Central Station Concourse', 'Platform 4 Eastbound'],
      propsList: ['Worn leather folio', 'Wax-sealed dispatch envelope', 'Brass locker key 14B'],
      wardrobeNotes: 'Double-breasted charcoal wool trench; olive technical jacket.',
      shootingScheduleNotes: 'Order prompts by lighting temperature consistency first.',
      productionNotes: 'Preserve 2200K sodium warmth across every external generation batch.',
      callSheetSummary: 'External Prompt Batch A (01A–01B) ready for Runway/Veo export.',
    },
    bibleSections: [
      {
        id: 'bib-mt-1',
        title: 'Optical & Color Discipline',
        summary: 'Cooke Anamorphic 40–65mm targets, 6:1 contrast ratio, 2200K sodium practicals.',
        active: true,
      },
      {
        id: 'bib-mt-2',
        title: 'External Continuity Guardrails',
        summary: 'Zero neon cyan/magenta; preserve silver hair streak and wool texture.',
        active: true,
      },
    ],
    coverTone: 'from-[#2A2016] via-[#1B1D22] to-[#131417]',
  },
  {
    id: 'proj-signal-social',
    owner_id: DEMO_USER.id,
    title: 'Signal 9:16 Launch Loop',
    studio: 'ai_video',
    status: 'active',
    created_at: '2026-11-26',
    updated_at: 'Today, 10:05',
    settings: {
      aspectRatio: '9:16',
      genre: 'Product / Design Teaser',
      duration: '15s Social Reel',
      language: 'English (Captions)',
      visualStyle: 'Minimalist matte anodized aluminum & soft studio sweep',
      productionFormat: 'Vertical Social Short',
      recommendationDismissed: true,
    },
    description:
      'Lightweight 9:16 vertical social teaser sequence for an acoustic field recorder launch—fast beat & prompt workflow without full narrative baggage.',
    stage: 'Ready to Export',
    visibility: 'Private',
    logline:
      'Three crisp 5-second vertical product beats showcasing tactile dial motion and rainproof field recording.',
    synopsis: 'Fast three-clip vertical reel built for 9:16 mobile playback.',
    themes: ['Tactile engineering', 'Minimalist sound'],
    plotSummary: 'Hook macro dial -> Field rain splash -> Clean end-card lock.',
    treatmentSummary: 'Soft diffused overhead key, clean vertical center-safe framing.',
    storyBeats: [],
    productionPrep: {
      breakdownNotes: 'Lightweight 3-clip vertical reel.',
      castList: [],
      locationsList: ['Studio Tabletop', 'Misty Pine Trail'],
      propsList: ['Anodized field recorder'],
      wardrobeNotes: '',
      shootingScheduleNotes: 'Single batch vertical 9:16 export.',
      productionNotes: 'Keep upper/lower 15% clear for platform UI overlays.',
      callSheetSummary: '3 vertical 9:16 clips (15s total).',
    },
    bibleSections: [
      {
        id: 'bib-sig-1',
        title: 'Vertical Framing Safe Zone',
        summary: 'Keep focal subject inside central 60% vertical band for 9:16 social surfaces.',
        active: true,
      },
    ],
    coverTone: 'from-[#1B2632] via-[#181B20] to-[#131314]',
  },
  {
    id: 'proj-salt-archive',
    owner_id: DEMO_USER.id,
    title: 'The Salt Archive',
    studio: 'film',
    status: 'active',
    created_at: '2026-11-12',
    updated_at: 'Today, 12:04',
    settings: {
      aspectRatio: '16:9',
      genre: 'Maritime Drama',
      duration: '108 Pages (Feature)',
      language: 'English',
      visualStyle: 'Overcast North Atlantic naturalism',
      productionFormat: 'Feature Screenplay',
      recommendationDismissed: true,
    },
    description:
      'Feature drama screenplay following a coastal archivist who recovers omitted black-box hydrophone reels from a decommissioned offshore rig.',
    stage: 'Second Draft',
    visibility: 'Private',
    logline:
      'When an omitted hydrophone reel surfaces ten years after an offshore platform collapse, a solitary maritime archivist must convince the rig’s surviving engineer to corroborate the real timeline before the archive is sealed.',
    synopsis:
      'Set in Aberdeen and coastal drydocks, Elena Vance uncovers Crate 419 containing an analog Sector 7 tape. Partnering reluctantly with rig technician Elias Thorne, she authenticates the chain of custody ahead of the public maritime tribunal.',
    themes: ['Accountability', 'Physical evidence vs erasure', 'Grief under bureaucracy'],
    plotSummary:
      'Act I: Discovery of Crate 419 & Drydock meeting -> Act II: Machine Shop playback & Admiralty chain-of-custody verification -> Act III: Tribunal entry.',
    treatmentSummary:
      'Acoustic space precedes visual exposition: wind shear, steel creak, and tape hiss anchor transitions. Camera stays grounded on human inspection.',
    storyBeats: [
      {
        id: 'beat-sa-1',
        act: 'Act I',
        sequenceTitle: 'Sequence A — Aberdeen Registry',
        title: 'The Unindexed Crate',
        pageRange: 'pp. 1–14',
        description:
          'Elena inventories decommissioned maritime boxes in Aberdeen and finds an unlogged 1/4-inch tape stamped Sector 7.',
        status: 'Locked',
      },
      {
        id: 'beat-sa-2',
        act: 'Act I',
        sequenceTitle: 'Sequence B — Drydock Approach',
        title: 'Harbor Crossing',
        pageRange: 'pp. 15–28',
        description:
          'Elena tracks Elias Thorne to a drydock repair berth during a winter gale.',
        status: 'Locked',
      },
      {
        id: 'beat-sa-3',
        act: 'Act II',
        sequenceTitle: 'Sequence C — Tape Authentication',
        title: 'The Bulkhead Recording',
        pageRange: 'pp. 29–62',
        description:
          'Playing the tape in the machine shop reveals an unauthorized pressure test twenty minutes before the hull breach.',
        status: 'Drafting',
      },
      {
        id: 'beat-sa-4',
        act: 'Act III',
        sequenceTitle: 'Sequence F — Coastal Tribunal',
        title: 'Public Registry Hearing',
        pageRange: 'pp. 84–108',
        description:
          'Elena enters the authenticated chain-of-custody ledger into the coastal tribunal.',
        status: 'Outline',
      },
    ],
    productionPrep: {
      breakdownNotes:
        '3 core interior/exterior coastal locations; low cast footprint; key practical analog audio props.',
      castList: ['Elena Vance (42, Lead Archivist)', 'Elias Thorne (48, Rig Technician)'],
      locationsList: [
        'Aberdeen Maritime Archive (INT)',
        'Drydock Berth 3 (EXT)',
        'Machine Shop Office (INT)',
      ],
      propsList: [
        'Crate 419 with wax seal',
        'Quarter-inch magnetic tape reel in oilcloth',
        'Weathered Nagra IV-S reel deck',
        'Salt-corroded brass calipers',
      ],
      wardrobeNotes:
        'Elena: charcoal wool trench + canvas satchel. Elias: olive foul-weather technical jacket.',
      shootingScheduleNotes:
        'Group Machine Shop and Archive interiors before coastal exterior weather windows at Drydock Berth 3.',
      productionNotes:
        'Verify Nagra IV-S playback deck and quarter-inch splice tape kit with Props Master prior to Day 1.',
      callSheetSummary:
        'Unit A Prep: Drydock Berth 3 dawn call (05:45) · Cast: Elena Vance, Elias Thorne.',
    },
    bibleSections: [
      {
        id: 'bib-sa-1',
        title: 'Historical & Maritime Accuracy',
        summary: 'Admiralty evidence custody seals and 2016 North Sea rig telemetry log conventions.',
        active: true,
      },
      {
        id: 'bib-sa-2',
        title: 'Sound & Silence Grammar',
        summary: 'Minimal score; diegetic diesel generator hum, rain on skylight, tape capstan click.',
        active: true,
      },
    ],
    coverTone: 'from-[#18262B] via-[#1A1C1F] to-[#131314]',
  },
  {
    id: 'proj-solstice-protocol',
    owner_id: 'DEMO_USER.id',
    title: 'Solstice Protocol',
    studio: 'ai_video',
    status: 'active',
    created_at: '2026-11-19',
    updated_at: 'Yesterday, 16:40',
    settings: {
      aspectRatio: '16:9',
      genre: 'Architectural Sci-Fi Essay',
      duration: '45s Essay',
      language: 'Instrumental',
      visualStyle: 'Brutalist concrete monoliths at civil twilight',
      productionFormat: 'Large Format Essay',
      recommendationDismissed: true,
    },
    description:
      'Architectural sci-fi visual essay set around an arid brutalist observatory at astronomical twilight.',
    stage: 'Look Development',
    visibility: 'Private',
    logline: 'A solitary desert observatory opens its shutter as civil twilight fades.',
    synopsis: 'Static large-format architectural compositions capturing slow mechanical aperture motion.',
    themes: ['Deep time', 'Concrete permanence'],
    plotSummary: 'Dusk monolith approach -> Dome aperture parting.',
    treatmentSummary: 'Amber horizon line against indigo zenith; locked tripod discipline.',
    storyBeats: [],
    productionPrep: {
      breakdownNotes: '1 exterior desert plate.',
      castList: [],
      locationsList: ['Mojave Sector Observatory'],
      propsList: [],
      wardrobeNotes: '',
      shootingScheduleNotes: 'Single twilight atmospheric pass.',
      productionNotes: 'Keep horizon strictly level.',
      callSheetSummary: 'Ready for Sora atmospheric plate pass.',
    },
    bibleSections: [
      {
        id: 'bib-sp-1',
        title: 'Architectural Geometry',
        summary: 'Cantilevered raw concrete piers, zero futuristic HUD graphics.',
        active: true,
      },
    ],
    coverTone: 'from-[#2A2218] via-[#1E212B] to-[#131314]',
  },
  {
    id: 'proj-glass-harbor',
    owner_id: 'DEMO_USER.id',
    title: 'Glass Harbor',
    studio: 'film',
    status: 'active',
    created_at: '2026-11-15',
    updated_at: 'Nov 27, 14:15',
    settings: {
      aspectRatio: '21:9',
      genre: 'Procedural Mystery',
      duration: '54 Pages (Pilot)',
      language: 'English',
      visualStyle: 'Nocturnal port control towers & CRT scopes',
      productionFormat: 'Series Pilot Teleplay',
      recommendationDismissed: true,
    },
    description:
      'Limited series pilot script examining port authority acoustics and nocturnal freight logistics.',
    stage: 'Outline & Pilot',
    visibility: 'Private',
    logline:
      'A nocturnal port acoustician notices an unscheduled vessel signature echoing beneath a silent container terminal.',
    synopsis: 'Pilot episode exploring acoustic anomalies across Terminal 9.',
    themes: ['Hidden logistics', 'Acoustic forensics'],
    plotSummary: 'Teaser anomaly -> Harbor control audit.',
    treatmentSummary: 'Low-lit tower interior, CRT phosphor glow.',
    storyBeats: [
      {
        id: 'beat-gh-1',
        act: 'Act I',
        sequenceTitle: 'Teaser',
        title: 'Terminal 9 Berth',
        pageRange: 'pp. 1–6',
        description: 'Sub-audible hull resonance triggers an anomaly flag at 03:00.',
        status: 'Drafting',
      },
    ],
    productionPrep: {
      breakdownNotes: 'Harbor tower interior.',
      castList: ['Nora Sato'],
      locationsList: ['Harbor Acoustic Tower'],
      propsList: ['CRT frequency monitors', 'Estuary chart'],
      wardrobeNotes: 'Utilitarian harbor shift fleece.',
      shootingScheduleNotes: 'Night tower shoot.',
      productionNotes: 'Keep monitor screens practical.',
      callSheetSummary: 'Pilot Teaser prep.',
    },
    bibleSections: [
      {
        id: 'bib-gh-1',
        title: 'Acoustic Terminology',
        summary: 'Hydrophone cavitation and berth resonance specs.',
        active: true,
      },
    ],
    coverTone: 'from-[#18222D] via-[#17181B] to-[#131314]',
  },
];

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-mt-1',
    owner_id: DEMO_USER.id,
    project_id: 'proj-midnight-transit',
    title: 'Scene 01–02 Prompt & Lens Prep',
    status: 'active',
    updated_at: 'Today, 13:18',
    contextScopeSummary: 'Project Bible + Scenes SC-01..03',
  },
  {
    id: 'conv-mt-2',
    owner_id: DEMO_USER.id,
    project_id: 'proj-midnight-transit',
    title: 'Elena Character Sheet Spec',
    status: 'active',
    updated_at: 'Yesterday, 18:10',
    contextScopeSummary: 'Entity: Elena Vance',
  },
  {
    id: 'conv-sig-1',
    owner_id: DEMO_USER.id,
    project_id: 'proj-signal-social',
    title: '9:16 Social Hook Prompts',
    status: 'active',
    updated_at: 'Today, 10:05',
    contextScopeSummary: 'Vertical 9:16 Safe Zone',
  },
  {
    id: 'conv-sa-1',
    owner_id: DEMO_USER.id,
    project_id: 'proj-salt-archive',
    title: 'Drydock Subtext & Scene 03 Outline',
    status: 'active',
    updated_at: 'Today, 12:04',
    contextScopeSummary: 'Screenplay Scene 02 + Elias Thorne',
  },
];

export const INITIAL_MESSAGES: Record<string, ChatMessage[]> = {
  'conv-mt-1': [
    {
      id: 'msg-mt-1',
      conversation_id: 'conv-mt-1',
      role: 'user',
      content:
        'Keep wet cobblestone reflections warm sodium 2200K across Shots 01A and 01B, and suggest a clean camera spec for Runway Gen-4.',
      timestamp: '13:14',
      status: 'complete',
    },
    {
      id: 'msg-mt-2',
      conversation_id: 'conv-mt-1',
      role: 'assistant',
      content:
        'Locked the lighting temperature specification to 2200K sodium vapor across both opening shots and paired Shot 01A with a 40mm Cooke Anamorphic slow dolly push for Runway Gen-4. Your reference card and shot notes are staged for review.',
      timestamp: '13:18',
      status: 'complete',
      contextUsed: [
        'Project Bible: Optical & Color Discipline',
        'Scene SC-01: Cobblestone Tram Loop',
        'Platform Research: Runway Gen-4 (Verified)',
      ],
      taskPlan: {
        id: 'tp-mt-1',
        title: 'Sodium 2200K Continuity Pass',
        autonomyAtStart: 'Balanced',
        steps: [
          {
            id: 'ts-1',
            label: 'Audit Shot 01A & 01B lens and color temperature specs',
            status: 'Completed',
            deliveredSurface: 'scenes',
            deliveredSummary: 'Shots 01A/01B aligned to 2200K',
          },
          {
            id: 'ts-2',
            label: 'Stage Runway Gen-4 prompt text in Visual Reference Cards',
            status: 'Completed',
            deliveredSurface: 'references',
            deliveredSummary: 'Plaza Rain Establishing Push card',
          },
        ],
      },
      artifactLinks: [
        {
          label: 'Open Plaza Rain Prompt Card',
          targetSurface: 'references',
          targetId: 'card-mt-plaza',
          summary: '21:9 · Runway Gen-4 · 2200K Sodium',
        },
        {
          label: 'Inspect Scene SC-01 Shots',
          targetSurface: 'scenes',
          targetId: 'sc-mt-1',
          summary: 'Shots 01A & 01B',
        },
      ],
    },
  ],
  'conv-mt-2': [
    {
      id: 'msg-mt-2-1',
      conversation_id: 'conv-mt-2',
      role: 'user',
      content: 'Prepare a 16:9 multi-view character sheet specification for Elena Vance.',
      timestamp: 'Yesterday',
      status: 'complete',
    },
    {
      id: 'msg-mt-2-2',
      conversation_id: 'conv-mt-2',
      role: 'assistant',
      content:
        'Prepared the 16:9 landscape character sheet specification for Elena Vance including front, side, back, 3/4, facial close-up, and expression states. Ready for external visual generation tools.',
      timestamp: 'Yesterday',
      status: 'complete',
      contextUsed: ['Entity: Elena Vance', 'Visual Identity Profile: Elena Base'],
      artifactLinks: [
        {
          label: 'Open ELENA – CHARACTER SHEET',
          targetSurface: 'references',
          targetId: 'card-mt-elena',
          summary: '16:9 Landscape · Character Sheet',
        },
      ],
    },
  ],
  'conv-sig-1': [
    {
      id: 'msg-sig-1',
      conversation_id: 'conv-sig-1',
      role: 'assistant',
      content:
        'Signal 9:16 Launch Loop is structured as a lightweight 3-beat vertical reel. Select any card in Visual References to copy its 9:16 prompt for your external video tool.',
      timestamp: '10:05',
      status: 'complete',
      contextUsed: ['Project Settings: 9:16 Vertical', 'Scene SC-01: Dial Hook'],
    },
  ],
  'conv-sa-1': [
    {
      id: 'msg-sa-1',
      conversation_id: 'conv-sa-1',
      role: 'user',
      content:
        'Tighten Elias’s dialogue in Scene 02 so he implies the burn order without explaining it directly.',
      timestamp: '11:58',
      status: 'complete',
    },
    {
      id: 'msg-sa-2',
      conversation_id: 'conv-sa-1',
      role: 'assistant',
      content:
        'Proposed a tighter closing line for Elias in Scene 02 while he works the torque wrench. Review and accept the proposal to update your screenplay pages.',
      timestamp: '12:04',
      status: 'complete',
      contextUsed: [
        'Screenplay: EXT. DRYDOCK BERTH 3 - DAWN',
        'Entity: Elias Thorne (Canon)',
      ],
      approvalCard: {
        id: 'app-sa-1',
        title: 'Scene 02 — Elias Subtext Revision',
        targetType: 'screenplay',
        targetId: 'sp-salt-archive',
        targetSurface: 'screenplay',
        status: 'Approved',
        factClass: 'Established fact',
        summary: 'Tightens Elias closing dialogue around Crate 419.',
        previewDetail:
          'ELIAS (without looking up): "Then whoever packed the crate left you something they meant to burn."',
      },
      artifactLinks: [
        {
          label: 'Inspect Screenplay Editor',
          targetSurface: 'screenplay',
          summary: 'Scene 02 · Drydock Berth 3',
        },
      ],
    },
  ],
};

export const INITIAL_FOLDERS: DocumentFolder[] = [
  { id: 'fld-mt-1', project_id: 'proj-midnight-transit', name: 'Production Briefs' },
  { id: 'fld-sa-1', project_id: 'proj-salt-archive', name: 'Treatments & Research' },
  { id: 'fld-sa-2', project_id: 'proj-salt-archive', name: 'Unit Call Notes' },
];

export const INITIAL_DOCUMENTS: ProjectDocument[] = [
  {
    id: 'doc-mt-1',
    project_id: 'proj-midnight-transit',
    folder_id: 'fld-mt-1',
    category: 'Production',
    title: 'Anamorphic Night Lighting Specification',
    excerpt: '2200K sodium vapor contrast ratios and wet stone reflection guardrails.',
    contentJson: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Sodium Vapor Continuity Rules' }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Maintain 2200K warm sodium practicals as the sole warm source across Old Town Transit Plaza and Platform 4. Avoid cyan/magenta sci-fi tints. Keep shadow fill at -2 EV.',
            },
          ],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Shot 01A: 40mm Cooke Anamorphic dolly push (Runway Gen-4).' }] }],
            },
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Shot 01B: 50mm lateral walk tracking Elena Vance (Veo 3).' }] }],
            },
          ],
        },
      ],
    },
    originating_conversation_id: 'conv-mt-1',
    related_entity_ids: ['ent-mt-elena'],
    related_card_ids: ['card-mt-plaza'],
    pinned: true,
    archived: false,
    updated_at: 'Today, 13:10',
    provenance: 'Dramora',
  },
  {
    id: 'doc-sig-1',
    project_id: 'proj-signal-social',
    category: 'Production',
    title: '9:16 Social Pacing Sheet',
    excerpt: 'Three 5-second vertical beats with center-safe framing.',
    contentJson: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Beat 1 (0–5s): Macro anodized gain dial rotation. Beat 2 (5–10s): Pine needle rain droplet hit on windshield foam. Beat 3 (10–15s): Clean tabletop lock.',
            },
          ],
        },
      ],
    },
    related_entity_ids: [],
    related_card_ids: ['card-sig-1'],
    pinned: true,
    archived: false,
    updated_at: 'Today, 10:05',
    provenance: 'User',
  },
  {
    id: 'doc-sa-1',
    project_id: 'proj-salt-archive',
    folder_id: 'fld-sa-1',
    category: 'Development',
    title: 'Director’s Tone & Sound Treatment',
    excerpt:
      'Acoustic space precedes visual exposition: wind shear, steel creak, and tape hiss anchor every scene transition.',
    contentJson: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Acoustic Grammar' }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Acoustic space precedes visual exposition: wind shear, steel creak, and tape hiss anchor every scene transition. Dialogue remains sparse and utilitarian.',
            },
          ],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Camera movement is strictly motivated by character inspection—never ornamental aerial sweeps. Refer to @Elena Vance and @Elias Thorne character sheets for wardrobe continuity.',
            },
          ],
        },
      ],
    },
    related_entity_ids: ['ent-sa-elena', 'ent-sa-elias'],
    related_card_ids: [],
    pinned: true,
    archived: false,
    updated_at: 'Today, 09:30',
    provenance: 'User',
  },
  {
    id: 'doc-sa-2',
    project_id: 'proj-salt-archive',
    folder_id: 'fld-sa-1',
    category: 'Reference',
    title: 'Chain-of-Custody Legal Research Brief',
    excerpt:
      'Admiralty evidence authentication procedures for 2016 offshore magnetic storage media.',
    contentJson: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Admiralty evidence authentication procedures for 2016 offshore magnetic storage media require physical serial cross-referencing with deck officer shift logs and unbroken custody signatures.',
            },
          ],
        },
      ],
    },
    related_entity_ids: ['ent-sa-tape'],
    related_card_ids: [],
    pinned: false,
    archived: false,
    updated_at: 'Yesterday, 17:45',
    provenance: 'User',
  },
];

export const INITIAL_SCREENPLAYS: Record<string, ScreenplayDocument> = {
  'proj-salt-archive': {
    id: 'sp-salt-archive',
    project_id: 'proj-salt-archive',
    title: 'The Salt Archive — Shooting Script',
    updated_at: 'Today, 12:04',
    contentJson: {
      type: 'doc',
      content: [
        {
          type: 'sceneHeading',
          content: [{ type: 'text', text: 'INT. ABERDEEN MARITIME ARCHIVE - NIGHT' }],
        },
        {
          type: 'action',
          content: [
            {
              type: 'text',
              text: 'Rows of steel shelving disappear into unlit depth. A single tungsten desk lamp illuminates Elena’s hands as she slices the wax seal off Crate 419.',
            },
          ],
        },
        {
          type: 'action',
          content: [
            {
              type: 'text',
              text: 'Inside: salt-corroded brass calipers, a soggy logbook, and a quarter-inch magnetic tape reel wrapped in oilcloth.',
            },
          ],
        },
        {
          type: 'sceneHeading',
          content: [{ type: 'text', text: 'EXT. DRYDOCK BERTH 3 - DAWN' }],
        },
        {
          type: 'action',
          content: [
            {
              type: 'text',
              text: 'Wind whips sleet across steel hull plates. ELIAS THORNE (48) wipes hydraulic oil from a torque wrench as Elena approaches along the catwalk.',
            },
          ],
        },
        {
          type: 'character',
          content: [{ type: 'text', text: 'ELENA' }],
        },
        {
          type: 'dialogue',
          content: [
            {
              type: 'text',
              text: 'The inquiry listed three hydrophone reels from Sector 7. This one never reached the registrar.',
            },
          ],
        },
        {
          type: 'character',
          content: [{ type: 'text', text: 'ELIAS' }],
        },
        {
          type: 'parenthetical',
          content: [{ type: 'text', text: '(without looking up)' }],
        },
        {
          type: 'dialogue',
          content: [
            {
              type: 'text',
              text: 'Then whoever packed the crate left you something they meant to burn.',
            },
          ],
        },
        {
          type: 'transition',
          content: [{ type: 'text', text: 'CUT TO:' }],
        },
      ],
    },
  },
  'proj-glass-harbor': {
    id: 'sp-glass-harbor',
    project_id: 'proj-glass-harbor',
    title: 'Glass Harbor — Pilot Script',
    updated_at: 'Nov 27, 14:15',
    contentJson: {
      type: 'doc',
      content: [
        {
          type: 'sceneHeading',
          content: [{ type: 'text', text: 'INT. HARBOR ACOUSTIC TOWER - NIGHT' }],
        },
        {
          type: 'action',
          content: [
            {
              type: 'text',
              text: 'Three CRT frequency monitors hum softly over a chart of the estuary.',
            },
          ],
        },
      ],
    },
  },
};

export const INITIAL_ENTITIES: EntityRecord[] = [
  {
    id: 'ent-mt-elena',
    project_id: 'proj-midnight-transit',
    type: 'character',
    name: 'Elena Vance',
    canonStatus: 'Canon',
    summary: '42-year-old institutional archivist carrying a redacted transit manifest.',
    details: {
      Role: 'Lead Archivist',
      Wardrobe: 'Double-breasted charcoal wool trench coat, navy turtleneck',
      Continuity: 'Silver-streaked dark hair, worn leather folio',
    },
    visualProfileId: 'vip-mt-elena',
    updated_at: 'Today, 13:00',
  },
  {
    id: 'ent-mt-elias',
    project_id: 'proj-midnight-transit',
    type: 'character',
    name: 'Elias Thorne',
    canonStatus: 'Canon',
    summary: 'Former salvage engineer carrying the physical telemetry cartridge.',
    details: {
      Role: 'Systems Engineer',
      Wardrobe: 'Matte olive technical field jacket with chest patch',
      Continuity: 'Weathered salt-and-pepper beard, steel wrench',
    },
    updated_at: 'Yesterday',
  },
  {
    id: 'ent-mt-plaza',
    project_id: 'proj-midnight-transit',
    type: 'location',
    name: 'Old Town Transit Plaza',
    canonStatus: 'Canon',
    summary: 'Rain-slicked European cobblestone tram loop under sodium vapor lamps.',
    details: {
      Lighting: '2200K sodium vapor practicals',
      Weather: 'Light steady nocturnal rain',
    },
    updated_at: 'Yesterday',
  },
  {
    id: 'ent-mt-folio',
    project_id: 'proj-midnight-transit',
    type: 'prop',
    name: 'Wax-Sealed Dispatch Envelope',
    canonStatus: 'Canon',
    summary: 'Archival kraft dispatch folio deposited in Locker 14B.',
    details: {
      Material: 'Heavy manila with dark crimson wax seal',
    },
    updated_at: 'Yesterday',
  },
  {
    id: 'ent-sa-elena',
    project_id: 'proj-salt-archive',
    type: 'character',
    name: 'Elena Vance',
    canonStatus: 'Canon',
    summary: 'Methodical maritime archivist uncovering omitted Sector 7 hydrophone reels.',
    details: {
      Role: 'Lead Maritime Archivist',
      Wardrobe: 'Charcoal wool trench, salt-stained canvas satchel',
      Arc: 'Moves from institutional compliance to public accountability.',
    },
    visualProfileId: 'vip-sa-elena',
    updated_at: 'Today, 12:00',
  },
  {
    id: 'ent-sa-elias',
    project_id: 'proj-salt-archive',
    type: 'character',
    name: 'Elias Thorne',
    canonStatus: 'Canon',
    summary: 'Laconic offshore rig technician guarding the surviving Sector 7 logs.',
    details: {
      Role: 'Offshore Rig Technician',
      Wardrobe: 'Olive foul-weather jacket, grease-marked hands',
      Arc: 'Overcomes loyalty silence to corroborate the pressure-test timeline.',
    },
    updated_at: 'Today, 11:45',
  },
  {
    id: 'ent-sa-tape',
    project_id: 'proj-salt-archive',
    type: 'prop',
    name: 'Sector 7 Hydrophone Reel',
    canonStatus: 'Canon',
    summary: 'Quarter-inch magnetic tape reel wrapped in oilcloth inside Crate 419.',
    details: {
      Provenance: 'Stamped Sector 7 · 2016 offshore telemetry',
    },
    updated_at: 'Yesterday',
  },
  {
    id: 'ent-sa-berth',
    project_id: 'proj-salt-archive',
    type: 'location',
    name: 'Drydock Berth 3',
    canonStatus: 'Canon',
    summary: 'Exposed North Sea repair berth with steel catwalks and sleet.',
    details: {
      Atmosphere: 'Dawn gale, amber halogen work lamps',
    },
    updated_at: 'Yesterday',
  },
];

export const INITIAL_VISUAL_PROFILES: VisualIdentityProfile[] = [
  {
    id: 'vip-mt-elena',
    project_id: 'proj-midnight-transit',
    entity_id: 'ent-mt-elena',
    name: 'Elena Vance — Visual Identity Profile',
    stableTraits: [
      '42-year-old woman, calm composed gaze, silver streak at left temple',
      'Sharp cheekbone structure, natural unretouched skin texture',
    ],
    variableTraits: [
      'Charcoal wool trench collar (raised in rain, open indoors)',
      'Lighting warmth varies from 2200K sodium exterior to fluorescent concourse',
    ],
    linkedCardIds: ['card-mt-elena', 'card-mt-elena-vid'],
    status: 'Approved',
  },
  {
    id: 'vip-sa-elena',
    project_id: 'proj-salt-archive',
    entity_id: 'ent-sa-elena',
    name: 'Elena Vance — Coastal Profile',
    stableTraits: ['Age 42, dark hair tied back, silver temple streak'],
    variableTraits: ['Raincoat / charcoal wool trench, canvas satchel'],
    linkedCardIds: ['card-sa-elena'],
    status: 'Draft',
  },
];

export const INITIAL_REFERENCE_CARDS: ReferenceCard[] = [
  {
    id: 'card-mt-elena',
    project_id: 'proj-midnight-transit',
    mediaKind: 'IMAGE',
    cardType: 'character_sheet',
    title: 'ELENA VANCE – CHARACTER SHEET',
    entity_id: 'ent-mt-elena',
    aspectRatio: '16:9',
    generalPrompt:
      '16:9 multi-view character sheet of Elena Vance, 42-year-old archivist. Full-body front, side profile, rear view, 3/4 view, and facial close-up with neutral, focused, and guarded expressions. Wearing double-breasted charcoal wool trench coat, navy turtleneck, worn leather folio. Natural film grain, neutral studio lighting.',
    negativePrompt: 'No stylized anime proportions, no glossy airbrushing, no text watermarks.',
    platformSettings: {
      platform: 'External Image Generator',
      params: '--ar 16:9 · Neutral calibration',
      notes: 'Use as primary character anchor across external video tools.',
    },
    previewSummary:
      '16:9 Multi-view turnaround: front, side, back, 3/4, close-up & 3 expression plates.',
    lighting: 'Neutral 5200K calibration key',
    palette: 'Charcoal #262930 · Navy #1C2638 · Silver #A8B0BA',
    status: 'Approved',
    provenance: 'User',
    promptHistory: [
      {
        id: 'ph-elena-2',
        timestamp: 'Today, 11:00',
        author: 'User',
        generalPrompt:
          '16:9 multi-view character sheet of Elena Vance, 42-year-old archivist...',
        negativePrompt: 'No stylized anime proportions, no glossy airbrushing.',
        notes: 'Locked silver temple streak and double-breasted wool texture.',
      },
      {
        id: 'ph-elena-1',
        timestamp: 'Yesterday, 18:10',
        author: 'Dramora',
        generalPrompt:
          'Character reference turnaround for Elena Vance in charcoal trench coat.',
        negativePrompt: 'No modern neon colors.',
        notes: 'Initial turnaround draft.',
      },
    ],
    dependencies: ['ent-mt-elena', 'vip-mt-elena'],
    notes: 'Prepared for external visual generation; Dramora does not host or render output.',
    characterSheetSpec: {
      views: ['Front full-body', 'Side profile', 'Rear full-body', '3/4 turnaround', 'Facial close-up'],
      expressions: ['Composed neutral', 'Alert vigilance', 'Subtle suspicion'],
      distinguishingFeatures: 'Silver-streaked dark hair at left temple, sharp jawline.',
      clothingAndAccessories: 'Double-breasted charcoal wool trench, navy knit turtleneck, worn leather folio.',
      extraAngles: 'Coat collar raised rain silhouette for night exteriors.',
    },
    visualIdentityProfileId: 'vip-mt-elena',
    updated_at: 'Today, 11:00',
  },
  {
    id: 'card-mt-plaza',
    project_id: 'proj-midnight-transit',
    mediaKind: 'VIDEO',
    cardType: 'video_prompt',
    title: 'SC-01 SHOT 01A – PLAZA RAIN PUSH',
    entity_id: 'ent-mt-plaza',
    scene_id: 'sc-mt-1',
    shot_id: 'sh-mt-101',
    aspectRatio: '21:9',
    generalPrompt:
      '35mm anamorphic film still, slow forward dolly push across a rain-slicked European cobblestone tram plaza at 2 AM. Warm sodium vapor streetlights casting amber reflections across wet stone, distant clock tower in mist, deep slate shadows, 24fps.',
    negativePrompt: 'No neon cyan/magenta, no rapid whip pan, no CGI gloss.',
    platformSettings: {
      platform: 'Runway Gen-4',
      params: '6s · Camera push-in vector · 24fps',
      notes: 'Keep background pedestrians absent.',
    },
    previewSummary: 'Slow 6s anamorphic push across wet cobblestones under 2200K sodium light.',
    lighting: '2200K Sodium Vapor Practicals · 6:1 contrast',
    palette: 'Obsidian #0B0C0F · Sodium Amber #D4943A · Wet Slate #2B313D',
    status: 'Approved',
    provenance: 'Dramora',
    promptHistory: [
      {
        id: 'ph-plaza-1',
        timestamp: 'Today, 13:18',
        author: 'Dramora',
        generalPrompt:
          '35mm anamorphic film still, slow forward dolly push across a rain-slicked European cobblestone tram plaza at 2 AM...',
        negativePrompt: 'No neon cyan/magenta, no rapid whip pan, no CGI gloss.',
        notes: 'Aligned to 40mm Cooke Anamorphic.',
      },
    ],
    dependencies: ['sc-mt-1', 'sh-mt-101', 'ent-mt-plaza'],
    notes: 'Primary establishing video prompt for external generation.',
    videoSpec: {
      motion: 'Gentle atmospheric rain drift and shimmering stone reflections',
      action: 'Empty tram tracks glisten as distant figure enters left frame',
      cameraMovement: 'Slow 40mm Anamorphic Steadicam push-in',
      durationSec: 6,
      startState: 'Wide plaza establishing frame with wet tram rails in foreground',
      endState: 'Closer view of terminal clock tower base as rain intensifies',
      timelineBeat: '00:00–00:06',
    },
    updated_at: 'Today, 13:18',
  },
  {
    id: 'card-mt-elena-vid',
    project_id: 'proj-midnight-transit',
    mediaKind: 'VIDEO',
    cardType: 'video_prompt',
    title: 'SC-01 SHOT 01B – ELENA CROSSING TRACKS',
    entity_id: 'ent-mt-elena',
    scene_id: 'sc-mt-1',
    shot_id: 'sh-mt-102',
    aspectRatio: '21:9',
    generalPrompt:
      'Medium lateral tracking shot following Elena Vance in charcoal wool trench coat walking briskly across wet cobblestones. Warm tungsten streetlamps, subtle handheld breathing, 24fps.',
    negativePrompt: 'Keep facial features consistent with Elena Character Sheet.',
    platformSettings: {
      platform: 'Veo 3',
      params: '5s · Lateral rail cadence',
      notes: 'Attach ELENA VANCE – CHARACTER SHEET as external keyframe reference.',
    },
    previewSummary: '5s lateral tracking profile preserving trench fabric weight in rain.',
    lighting: 'Warm tungsten edge rim + wet specular ground bounce',
    palette: 'Charcoal #202226 · Amber #C88B36',
    status: 'Awaiting approval',
    provenance: 'Dramora',
    promptHistory: [
      {
        id: 'ph-elena-vid-1',
        timestamp: 'Today, 11:14',
        author: 'Dramora',
        generalPrompt:
          'Medium lateral tracking shot following Elena Vance in charcoal wool trench coat...',
        negativePrompt: 'Keep facial features consistent with Elena Character Sheet.',
        notes: 'Linked to Elena Visual Identity Profile.',
      },
    ],
    dependencies: ['ent-mt-elena', 'vip-mt-elena', 'sc-mt-1', 'sh-mt-102'],
    notes: 'Requires approval before adding to Final Reference Pack.',
    videoSpec: {
      motion: 'Steady walking stride, raindrops hitting shoulder fabric',
      action: 'Elena glances briefly toward upper station windows while gripping leather folio',
      cameraMovement: '50mm Anamorphic lateral rail track matching stride',
      durationSec: 5,
      startState: 'Medium profile at left edge of tram rail',
      endState: 'Clears tracks toward station glass entrance',
    },
    visualIdentityProfileId: 'vip-mt-elena',
    updated_at: 'Today, 11:14',
  },
  {
    id: 'card-mt-env-concourse',
    project_id: 'proj-midnight-transit',
    mediaKind: 'IMAGE',
    cardType: 'environment_sheet',
    title: 'CENTRAL CONCOURSE – ENVIRONMENT SHEET',
    entity_id: 'ent-mt-plaza',
    scene_id: 'sc-mt-2',
    aspectRatio: '16:9',
    generalPrompt:
      'Architectural environment reference of a mid-century European central rail concourse at 2:20 AM. Glass-partitioned locker bay 14B, muted brass trim, warm-cool fluorescent ceiling tubes, polished terrazzo floor.',
    negativePrompt: 'No crowds, no bright digital billboards.',
    previewSummary: 'Interior glass partition geometry and locker 14B spacing guide.',
    lighting: 'Aged warm-white fluorescent overhead + brass reflection',
    palette: 'Terrazzo #2F3338 · Brass #9A7D49 · Glass Tint #1D252C',
    status: 'Draft',
    provenance: 'User',
    promptHistory: [],
    dependencies: ['sc-mt-2'],
    notes: 'Supports Shot 02A glass reflection angle.',
    updated_at: 'Yesterday',
  },
  {
    id: 'card-sig-1',
    project_id: 'proj-signal-social',
    mediaKind: 'VIDEO',
    cardType: 'video_prompt',
    title: '9:16 HOOK – ANODIZED GAIN DIAL MACRO',
    scene_id: 'sc-sig-1',
    shot_id: 'sh-sig-1',
    aspectRatio: '9:16',
    generalPrompt:
      'Vertical 9:16 studio macro shot of a matte black anodized aluminum field recorder dial turning slowly under soft overhead diffused light. Crisp milled knurling, shallow depth of field.',
    negativePrompt: 'No floating UI text, no harsh specular glare.',
    previewSummary: '5s vertical macro dial turn centered for mobile safe zone.',
    lighting: 'Soft diffused overhead softbox, clean charcoal sweep',
    palette: 'Matte Black #151618 · Brushed Silver #9CA3AF',
    status: 'Approved',
    provenance: 'User',
    promptHistory: [],
    dependencies: ['sc-sig-1'],
    notes: 'Ready for external vertical generation.',
    videoSpec: {
      motion: 'Smooth 45-degree precision dial turn',
      action: 'Fingertip adjusts knurled gain wheel cleanly',
      cameraMovement: 'Locked 85mm macro vertical frame',
      durationSec: 5,
      startState: 'Dial at zero detent',
      endState: 'Dial settles at +12dB mark',
    },
    updated_at: 'Today, 10:05',
  },
  {
    id: 'card-sa-elena',
    project_id: 'proj-salt-archive',
    mediaKind: 'IMAGE',
    cardType: 'character_sheet',
    title: 'ELENA VANCE – CHARACTER SHEET',
    entity_id: 'ent-sa-elena',
    aspectRatio: '16:9',
    generalPrompt:
      '16:9 production costume and character sheet for Elena Vance (42), Scottish maritime archivist. Front, side, 3/4, and close-up views in damp charcoal wool coat and salt-stained canvas satchel under overcast North Sea daylight.',
    negativePrompt: 'No glamour lighting or modern synthetic outerwear.',
    previewSummary: '16:9 Character & wardrobe sheet for Aberdeen drydock scenes.',
    lighting: 'Overcast North Atlantic daylight',
    palette: 'Sea Slate #252E36 · Charcoal Wool #2B2D30',
    status: 'Draft',
    provenance: 'User',
    promptHistory: [],
    dependencies: ['ent-sa-elena'],
    notes: 'Reference for costume & camera lookbook.',
    characterSheetSpec: {
      views: ['Front', 'Side', 'Back', '3/4', 'Close-up'],
      expressions: ['Focused', 'Guarded'],
      distinguishingFeatures: 'Silver temple streak, understated exhaustion.',
      clothingAndAccessories: 'Charcoal trench, canvas satchel, brass calipers.',
      extraAngles: 'Satchel open showing waterproof logbook sleeve.',
    },
    visualIdentityProfileId: 'vip-sa-elena',
    updated_at: 'Yesterday',
  },
];

export const INITIAL_PACKS: ProductionPack[] = [
  {
    id: 'pack-mt-1',
    project_id: 'proj-midnight-transit',
    title: 'Scene 01 Production Reference Pack',
    scope: 'scene',
    target_ids: ['sc-mt-1'],
    includedCardIds: ['card-mt-elena', 'card-mt-plaza'],
    missingWarnings: ['Card "SC-01 SHOT 01B – ELENA CROSSING TRACKS" is currently marked "Awaiting approval".'],
    created_at: 'Today, 13:20',
  },
];

export const INITIAL_SCENES: SceneRecord[] = [
  {
    id: 'sc-mt-1',
    project_id: 'proj-midnight-transit',
    title: 'Cobblestone Tram Loop',
    slugline: 'EXT. OLD TOWN TRANSIT PLAZA - 02:15 AM',
    location: 'Old Town Transit Plaza',
    timeOfDay: '02:15 AM · Rain',
    mood: 'Sodium amber reflections, wet stone, muted mist',
    summary:
      'Establishing dolly push across glistening tram tracks as Elena crosses under the terminal clock tower.',
    durationSec: 18,
    status: 'Locked',
    entity_ids: ['ent-mt-elena', 'ent-mt-plaza'],
    reference_card_ids: ['card-mt-plaza', 'card-mt-elena-vid', 'card-mt-elena'],
    linked_document_ids: ['doc-mt-1'],
    storyOrder: 1,
    shootingOrder: 1,
    continuityNotes: 'Maintain 2200K sodium light across 01A and 01B.',
    provenance: 'User',
  },
  {
    id: 'sc-mt-2',
    project_id: 'proj-midnight-transit',
    title: 'Ticket Hall Glass Partition',
    slugline: 'INT. CENTRAL STATION CONCOURSE - 02:22 AM',
    location: 'Central Station Concourse',
    timeOfDay: '02:22 AM · Interior',
    mood: 'Fluorescent flicker, brass reflections, shallow focus',
    summary:
      'Elena deposits an archival dispatch envelope at locker 14B while Elias observes from the upper mezzanine.',
    durationSec: 24,
    status: 'Draft',
    entity_ids: ['ent-mt-elena', 'ent-mt-elias', 'ent-mt-folio'],
    reference_card_ids: ['card-mt-env-concourse'],
    linked_document_ids: ['doc-mt-1'],
    storyOrder: 2,
    shootingOrder: 3,
    continuityNotes: 'Locker 14B key stays visible in Elena’s right hand.',
    provenance: 'User',
  },
  {
    id: 'sc-mt-3',
    project_id: 'proj-midnight-transit',
    title: 'Sub-Level Platform Departure',
    slugline: 'INT. PLATFORM 4 EASTBOUND - 02:31 AM',
    location: 'Platform 4 Eastbound',
    timeOfDay: '02:31 AM · Interior',
    mood: 'High-contrast rim light, steam drift, crisp silhouette',
    summary:
      'The midnight express pulls out, wiping the frame between Elena and Elias.',
    durationSec: 15,
    status: 'Draft',
    entity_ids: ['ent-mt-elena', 'ent-mt-elias'],
    reference_card_ids: [],
    linked_document_ids: [],
    storyOrder: 3,
    shootingOrder: 2,
    provenance: 'User',
  },
  {
    id: 'sc-sig-1',
    project_id: 'proj-signal-social',
    title: 'Dial & Rain Vertical Loop',
    slugline: 'INT./EXT. STUDIO & TRAIL - 9:16 REEL',
    location: 'Studio Tabletop & Trail',
    timeOfDay: 'Soft Overcast',
    mood: 'Clean tactile precision',
    summary: 'Three fast 5-second vertical beats showcasing dial rotation and weather seal.',
    durationSec: 15,
    status: 'Locked',
    entity_ids: [],
    reference_card_ids: ['card-sig-1'],
    linked_document_ids: ['doc-sig-1'],
    storyOrder: 1,
    shootingOrder: 1,
    provenance: 'User',
  },
  {
    id: 'sc-sa-1',
    project_id: 'proj-salt-archive',
    title: 'Aberdeen Maritime Archive',
    slugline: 'INT. ABERDEEN MARITIME ARCHIVE - NIGHT',
    location: 'Aberdeen Maritime Archive',
    timeOfDay: 'Night · Interior',
    mood: 'Single tungsten desk lamp against deep steel shelving',
    summary: 'Elena slices the wax seal off Crate 419 and discovers the unindexed Sector 7 tape.',
    beatGoal: 'Establish Elena’s isolation and introduce the unindexed Sector 7 tape.',
    durationSec: 90,
    estimatedPages: '2 3/8',
    status: 'Locked',
    entity_ids: ['ent-sa-elena', 'ent-sa-tape'],
    reference_card_ids: ['card-sa-elena'],
    linked_document_ids: ['doc-sa-1', 'doc-sa-2'],
    storyOrder: 1,
    shootingOrder: 2,
    provenance: 'User',
  },
  {
    id: 'sc-sa-2',
    project_id: 'proj-salt-archive',
    title: 'Drydock Berth 3',
    slugline: 'EXT. DRYDOCK BERTH 3 - DAWN',
    location: 'Drydock Berth 3',
    timeOfDay: 'Dawn · Gale',
    mood: 'Sleet across steel hull plates, amber halogen work lamp',
    summary: 'Elena confronts Elias along the catwalk with the Sector 7 reel.',
    beatGoal: 'First confrontation between Elena and Elias; establish reluctance.',
    durationSec: 110,
    estimatedPages: '3 1/8',
    status: 'Draft',
    entity_ids: ['ent-sa-elena', 'ent-sa-elias', 'ent-sa-tape', 'ent-sa-berth'],
    reference_card_ids: ['card-sa-elena'],
    linked_document_ids: ['doc-sa-1'],
    storyOrder: 2,
    shootingOrder: 1,
    provenance: 'User',
  },
];

export const INITIAL_SHOTS: ShotRecord[] = [
  {
    id: 'sh-mt-101',
    project_id: 'proj-midnight-transit',
    scene_id: 'sc-mt-1',
    framing: 'Wide Anamorphic Master',
    movement: 'Slow Steadicam push-in, 40mm equivalent',
    lens: '40mm Cooke Anamorphic',
    durationSec: 6,
    targetTool: 'Runway Gen-4',
    notes: 'Keep horizon strictly level; preserve sodium-lamp flare streaks.',
    reference_card_ids: ['card-mt-plaza'],
    provenance: 'User',
  },
  {
    id: 'sh-mt-102',
    project_id: 'proj-midnight-transit',
    scene_id: 'sc-mt-1',
    framing: 'Medium Tracking Profile',
    movement: 'Lateral rail track matching walking cadence',
    lens: '50mm Anamorphic',
    durationSec: 5,
    targetTool: 'Veo 3',
    notes: 'Elena coat collar raised; rain droplets sharp on wool shoulder.',
    reference_card_ids: ['card-mt-elena-vid', 'card-mt-elena'],
    provenance: 'Dramora',
  },
  {
    id: 'sh-mt-201',
    project_id: 'proj-midnight-transit',
    scene_id: 'sc-mt-2',
    framing: 'Over-the-Shoulder Reflection',
    movement: 'Locked tripod, subtle rack focus to glass reflection',
    lens: '75mm Prime',
    durationSec: 5,
    targetTool: 'Kling 2.1',
    notes: 'Avoid morphing text on locker numbers; shoot clean reflection.',
    reference_card_ids: ['card-mt-env-concourse'],
    provenance: 'User',
  },
  {
    id: 'sh-sig-1',
    project_id: 'proj-signal-social',
    scene_id: 'sc-sig-1',
    framing: 'Vertical 9:16 Tabletop Macro',
    movement: 'Locked 85mm macro',
    lens: '85mm Macro',
    durationSec: 5,
    targetTool: 'Not verified',
    notes: 'Keep dial centered in 9:16 safe zone.',
    reference_card_ids: ['card-sig-1'],
    provenance: 'User',
  },
  {
    id: 'sh-sa-1',
    project_id: 'proj-salt-archive',
    scene_id: 'sc-sa-1',
    framing: 'Overhead Desk Pool',
    movement: 'Locked tripod',
    lens: '50mm Spherical',
    durationSec: 18,
    targetTool: 'Camera Package A',
    notes: 'Focus on wax seal split and brass calipers.',
    reference_card_ids: [],
    provenance: 'User',
  },
];

export const INITIAL_SEGMENTS: SegmentRecord[] = [
  {
    id: 'seg-mt-1',
    project_id: 'proj-midnight-transit',
    scene_id: 'sc-mt-1',
    shot_id: 'sh-mt-101',
    title: 'Plaza Establishing Entry',
    targetDurationSec: 6,
    durationSec: 6,
    handoffNote: 'End frame lands 12m short of tram stop shelter to match Shot 01B lateral cut.',
    promptSummary: 'Slow 40mm anamorphic dolly across glistening cobblestone rails.',
  },
  {
    id: 'seg-mt-2',
    project_id: 'proj-midnight-transit',
    scene_id: 'sc-mt-1',
    shot_id: 'sh-mt-102',
    title: 'Elena Crossing Stride',
    targetDurationSec: 6,
    durationSec: 5,
    handoffNote: 'Carry Elena’s left-to-right momentum cleanly into Central Station glass doors.',
    promptSummary: 'Lateral 50mm tracking profile in charcoal wool trench.',
  },
  {
    id: 'seg-mt-3',
    project_id: 'proj-midnight-transit',
    scene_id: 'sc-mt-1',
    title: 'Terminal Threshold Resolve',
    targetDurationSec: 6,
    durationSec: 7,
    handoffNote: 'Transition from 2200K sodium rain outside to fluorescent interior spill.',
    promptSummary: 'Elena pushes glass door open; rain reflections wipe lens edge.',
  },
];

export const INITIAL_TIMELINE_EVENTS: TimelineEvent[] = [
  {
    id: 'tl-mt-0',
    project_id: 'proj-midnight-transit',
    title: 'Prologue: Tape Vault Redaction (Flashback)',
    storyTimestamp: '6 Months Prior · 23:40',
    storyOrder: 1,
    screenplayOrder: 3,
    shootingOrder: 4,
    isFlashback: true,
    entity_ids: ['ent-mt-elena', 'ent-mt-folio'],
    notes: 'Shown as an archival memory cut during Scene 02.',
  },
  {
    id: 'tl-mt-1',
    project_id: 'proj-midnight-transit',
    title: 'Plaza Crossing',
    storyTimestamp: 'Night · 02:15 AM',
    storyOrder: 2,
    screenplayOrder: 1,
    shootingOrder: 1,
    scene_id: 'sc-mt-1',
    entity_ids: ['ent-mt-elena', 'ent-mt-plaza'],
    notes: 'Elena arrives at Old Town Transit Plaza.',
  },
  {
    id: 'tl-mt-2',
    project_id: 'proj-midnight-transit',
    title: 'Locker 14B Drop & Mezzanine Watch',
    storyTimestamp: 'Night · 02:22 AM',
    storyOrder: 3,
    screenplayOrder: 2,
    shootingOrder: 3,
    simultaneousGroup: '02:22 AM Station Split',
    scene_id: 'sc-mt-2',
    entity_ids: ['ent-mt-elena', 'ent-mt-elias', 'ent-mt-folio'],
    notes: 'Simultaneous POV between concourse floor and mezzanine.',
  },
  {
    id: 'tl-sa-1',
    project_id: 'proj-salt-archive',
    title: 'Crate 419 Discovery',
    storyTimestamp: 'Day 1 · 23:10',
    storyOrder: 1,
    screenplayOrder: 1,
    shootingOrder: 2,
    scene_id: 'sc-sa-1',
    entity_ids: ['ent-sa-elena', 'ent-sa-tape'],
    notes: 'Interior studio set in Aberdeen.',
  },
  {
    id: 'tl-sa-2',
    project_id: 'proj-salt-archive',
    title: 'Drydock Berth Confrontation',
    storyTimestamp: 'Day 2 · 05:50',
    storyOrder: 2,
    screenplayOrder: 2,
    shootingOrder: 1,
    scene_id: 'sc-sa-2',
    entity_ids: ['ent-sa-elena', 'ent-sa-elias', 'ent-sa-berth'],
    notes: 'Scheduled first on shooting order due to coastal dawn weather.',
  },
];

export const INITIAL_CONTINUITY_FINDINGS: ContinuityFinding[] = [
  {
    id: 'cf-mt-1',
    project_id: 'proj-midnight-transit',
    scene_id: 'sc-mt-1',
    severity: 'Warning',
    summary: 'Shot 01B prompt card is still marked "Awaiting approval".',
    evidence: 'Card "SC-01 SHOT 01B – ELENA CROSSING TRACKS" is referenced by Shot 01B inside locked Scene SC-01.',
    affectedIds: ['sc-mt-1', 'sh-mt-102', 'card-mt-elena-vid'],
    status: 'Open',
  },
  {
    id: 'cf-mt-2',
    project_id: 'proj-midnight-transit',
    scene_id: 'sc-mt-3',
    severity: 'Note',
    summary: 'Scene SC-03 has no linked visual reference cards yet.',
    evidence: 'Platform 4 Eastbound has 2 cast entities linked but 0 visual reference cards.',
    affectedIds: ['sc-mt-3'],
    status: 'Open',
  },
];

export const INITIAL_VERSIONS: VersionEntry[] = [
  {
    id: 'ver-mt-4',
    project_id: 'proj-midnight-transit',
    targetKind: 'scene',
    targetId: 'sc-mt-1',
    label: 'Prompt Pass — Wet Stone Continuity',
    kind: 'AI checkpoint',
    timestamp: 'Today, 13:18',
    author: 'Dramora',
    description:
      'Refined Scene 01 camera lens targets to 40mm/50mm Cooke Anamorphic and locked 2200K sodium temperature.',
    snapshotJson: { scene: 'SC-01', shots: ['01A', '01B'] },
    snapshotLines: [
      'SC-01 | Shot 01A | 40mm Cooke Anamorphic | Slow Steadicam push-in (6s)',
      'SC-01 | Shot 01B | 50mm Anamorphic | Lateral rail track (5s)',
      'Lighting: 2200K Sodium Vapor Practicals · Zero cyan fill',
    ],
  },
  {
    id: 'ver-mt-3',
    project_id: 'proj-midnight-transit',
    targetKind: 'project',
    targetId: 'proj-midnight-transit',
    label: 'Scene 02 Locker Partition Added',
    kind: 'Named version',
    timestamp: 'Today, 10:42',
    author: 'Maya Lin',
    description: 'Added Central Station Concourse scene and Kling 2.1 reflection guide.',
    snapshotJson: { scenes: 2 },
    snapshotLines: [
      'SC-01 | Shot 01A | 35mm Wide | Dolly forward (6s)',
      'SC-02 | Shot 02A | 75mm Prime | Locked tripod rack focus (5s)',
      'Lighting: Warm practicals + misty rain',
    ],
  },
  {
    id: 'ver-sa-3',
    project_id: 'proj-salt-archive',
    targetKind: 'screenplay',
    targetId: 'sp-salt-archive',
    label: 'Draft 2.4 — Drydock Confrontation Tightened',
    kind: 'Named version',
    timestamp: 'Today, 12:04',
    author: 'Maya Lin',
    description:
      'Trimmed opening exposition in Scene 02 and sharpened Elias’s subtext around the burn order.',
    snapshotJson: {},
    snapshotLines: [
      'INT. ABERDEEN MARITIME ARCHIVE - NIGHT',
      'EXT. DRYDOCK BERTH 3 - DAWN',
      'ELENA: The inquiry listed three hydrophone reels from Sector 7.',
      'ELIAS: Then whoever packed the crate left you something they meant to burn.',
    ],
  },
  {
    id: 'ver-sa-2',
    project_id: 'proj-salt-archive',
    targetKind: 'screenplay',
    targetId: 'sp-salt-archive',
    label: 'Autosaved working draft',
    kind: 'Autosaved working draft',
    timestamp: 'Yesterday, 19:10',
    author: 'Maya Lin',
    description: 'Working draft prior to Scene 02 subtext revision.',
    snapshotJson: {},
    snapshotLines: [
      'INT. ABERDEEN MARITIME ARCHIVE - NIGHT',
      'EXT. DRYDOCK BERTH 3 - DAWN',
      'ELENA: There is a fourth hydrophone reel from Sector 7.',
      'ELIAS: Leave it on the dock and walk away.',
    ],
  },
];

export const INITIAL_ACTIVITY: ActivityEvent[] = [
  {
    id: 'act-1',
    project_id: 'proj-midnight-transit',
    projectTitle: 'Midnight Transit',
    studio: 'ai_video',
    action: 'Dramora checkpoint staged for Scene 01 2200K sodium pass',
    timestamp: 'Today, 13:18',
  },
  {
    id: 'act-2',
    project_id: 'proj-salt-archive',
    projectTitle: 'The Salt Archive',
    studio: 'film',
    action: 'Named version "Draft 2.4 — Drydock Confrontation Tightened" saved',
    timestamp: 'Today, 12:04',
  },
  {
    id: 'act-3',
    project_id: 'proj-signal-social',
    projectTitle: 'Signal 9:16 Launch Loop',
    studio: 'ai_video',
    action: 'Updated 9:16 macro dial prompt card',
    timestamp: 'Today, 10:05',
  },
];

const SESSION_STORAGE_KEY = 'dramora_mock_auth_session_v1';

export function loadPersistedSession(): AuthSession {
  if (typeof window === 'undefined') {
    return { signedIn: false, user: null, sessionExpired: false };
  }
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return { signedIn: false, user: null, sessionExpired: false };
    return JSON.parse(raw) as AuthSession;
  } catch {
    return { signedIn: false, user: null, sessionExpired: false };
  }
}

export function savePersistedSession(session: AuthSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota failures in prototype
  }
}

export function createUntitledProject(studio: StudioType, ownerId: string): Project {
  const id = uid('proj');
  const now = formatDateStamp();
  return {
    id,
    owner_id: ownerId,
    title: 'Untitled project',
    studio,
    status: 'active',
    created_at: now,
    updated_at: 'Just now',
    // Aspect ratio is intentionally unset by default (Item 4)
    settings: {
      aspectRatio: undefined,
      recommendedAspectRatio: studio === 'ai_video' ? '16:9' : '16:9',
      recommendationReason:
        studio === 'ai_video'
          ? 'Dramora suggests 16:9 widescreen as a balanced starting frame unless you are targeting 9:16 social feeds.'
          : 'Dramora suggests leaving aspect ratio flexible until visual lookbook framing is locked.',
      recommendationDismissed: false,
    },
    description:
      studio === 'ai_video'
        ? 'New AI Video Studio production workspace.'
        : 'New Film Studio production workspace.',
    stage: 'Drafting',
    visibility: 'Private',
    logline: '',
    synopsis: '',
    themes: [],
    plotSummary: '',
    treatmentSummary: '',
    storyBeats: [],
    productionPrep: {
      breakdownNotes: '',
      castList: [],
      locationsList: [],
      propsList: [],
      wardrobeNotes: '',
      shootingScheduleNotes: '',
      productionNotes: '',
      callSheetSummary: '',
    },
    bibleSections: [
      {
        id: uid('bib'),
        title: 'Project Intent',
        summary: 'Define tone, visual rules, and key constraints here.',
        active: true,
      },
    ],
    coverTone:
      studio === 'ai_video'
        ? 'from-[#1F2735] via-[#1A1C20] to-[#131314]'
        : 'from-[#22252A] via-[#1A1B1E] to-[#131314]',
  };
}
