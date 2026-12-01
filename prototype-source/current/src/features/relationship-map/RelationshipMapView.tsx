import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  GitBranch,
  Minus,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import type {
  EntityRecord,
  ProjectDocument,
  ReferenceCard,
  SceneRecord,
  ShotRecord,
  WorkspaceSurface,
} from '../../types';
import { getDerivedSceneCode, getDerivedShotCode } from '../../lib/ordering';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';

type NodeKind = 'entity' | 'scene' | 'shot' | 'card' | 'document';
type FocusPreset =
  | 'overall'
  | 'character_relationships'
  | 'scene_shot_structure'
  | 'reference_dependencies';

interface GraphNode {
  id: string;
  label: string;
  subtitle: string;
  kind: NodeKind;
  x: number;
  y: number;
  targetSurface: WorkspaceSurface;
}

interface GraphEdge {
  id: string;
  from: string;
  to: string;
  label: string;
}

interface RelationshipMapViewProps {
  entities: EntityRecord[];
  scenes: SceneRecord[];
  shots: ShotRecord[];
  cards: ReferenceCard[];
  documents: ProjectDocument[];
  onNavigateSurface: (surface: WorkspaceSurface, targetId?: string) => void;
}

const NODE_COLORS: Record<NodeKind, { fill: string; stroke: string; label: string }> = {
  entity: { fill: '#1F2A3A', stroke: '#A8C7FA', label: 'Entities' },
  scene: { fill: '#222823', stroke: '#81C995', label: 'Scenes' },
  shot: { fill: '#27242D', stroke: '#C58AF9', label: 'Shots' },
  card: { fill: '#2D251C', stroke: '#FDD663', label: 'Ref Cards' },
  document: { fill: '#232426', stroke: '#9AA0A6', label: 'Docs' },
};

export const RelationshipMapView: React.FC<RelationshipMapViewProps> = ({
  entities,
  scenes,
  shots,
  cards,
  documents,
  onNavigateSurface,
}) => {
  const [focusView, setFocusView] = useState<FocusPreset>('overall');
  const [search, setSearch] = useState('');
  const [visibleKinds, setVisibleKinds] = useState<Record<NodeKind, boolean>>({
    entity: true,
    scene: true,
    shot: true,
    card: true,
    document: true,
  });
  const [collapsedKinds, setCollapsedKinds] = useState<Record<NodeKind, boolean>>({
    entity: false,
    scene: false,
    shot: true,
    card: false,
    document: true,
  });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [customPositions, setCustomPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});

  const dragStateRef = useRef<{
    type: 'pan' | 'node';
    nodeId?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const { nodes, edges } = useMemo(() => {
    const rawNodes: GraphNode[] = [];
    const rawEdges: GraphEdge[] = [];

    const addGroupNodes = (
      items: Array<{
        id: string;
        label: string;
        subtitle: string;
        kind: NodeKind;
        targetSurface: WorkspaceSurface;
      }>,
      kind: NodeKind,
      colX: number
    ) => {
      if (!visibleKinds[kind]) return;
      if (collapsedKinds[kind] && items.length > 0) {
        const groupId = `group-${kind}`;
        rawNodes.push({
          id: groupId,
          label: `${NODE_COLORS[kind].label} (${items.length})`,
          subtitle: 'Collapsed group — click Expand to inspect items',
          kind,
          x: customPositions[groupId]?.x ?? colX,
          y: customPositions[groupId]?.y ?? 180,
          targetSurface: items[0].targetSurface,
        });
        return;
      }

      items.forEach((item, idx) => {
        rawNodes.push({
          ...item,
          x: customPositions[item.id]?.x ?? colX,
          y: customPositions[item.id]?.y ?? 70 + idx * 86,
        });
      });
    };

    const showEntities =
      focusView === 'overall' ||
      focusView === 'character_relationships' ||
      focusView === 'reference_dependencies';
    const showScenes =
      focusView === 'overall' ||
      focusView === 'character_relationships' ||
      focusView === 'scene_shot_structure';
    const showShots =
      focusView === 'overall' || focusView === 'scene_shot_structure';
    const showCards =
      focusView === 'overall' || focusView === 'reference_dependencies';
    const showDocs =
      focusView === 'overall' || focusView === 'character_relationships';

    if (showEntities) {
      addGroupNodes(
        entities.map((e) => ({
          id: e.id,
          label: e.name,
          subtitle: `${e.type} · ${e.canonStatus}`,
          kind: 'entity',
          targetSurface: 'entities',
        })),
        'entity',
        100
      );
    }

    if (showScenes) {
      addGroupNodes(
        scenes.map((sc, i) => ({
          id: sc.id,
          label: `${getDerivedSceneCode(i)} ${sc.title}`,
          subtitle: `${sc.location} · ${sc.status}`,
          kind: 'scene',
          targetSurface: 'scenes',
        })),
        'scene',
        340
      );
    }

    if (showShots) {
      addGroupNodes(
        shots.map((sh) => {
          const scIdx = Math.max(
            0,
            scenes.findIndex((s) => s.id === sh.scene_id)
          );
          const scShots = shots.filter((s) => s.scene_id === sh.scene_id);
          const shIdx = Math.max(
            0,
            scShots.findIndex((s) => s.id === sh.id)
          );
          return {
            id: sh.id,
            label: `${getDerivedShotCode(scIdx, shIdx)} ${sh.framing}`,
            subtitle: `${sh.lens} · ${sh.durationSec}s`,
            kind: 'shot',
            targetSurface: 'scenes',
          };
        }),
        'shot',
        580
      );
    }

    if (showCards) {
      addGroupNodes(
        cards
          .filter((c) => c.status !== 'Archived')
          .map((c) => ({
            id: c.id,
            label: c.title,
            subtitle: `${c.mediaKind} · ${c.status}`,
            kind: 'card',
            targetSurface: 'references',
          })),
        'card',
        820
      );
    }

    if (showDocs) {
      addGroupNodes(
        documents
          .filter((d) => !d.archived)
          .map((d) => ({
            id: d.id,
            label: d.title,
            subtitle: `${d.category} · ${d.provenance}`,
            kind: 'document',
            targetSurface: 'documents',
          })),
        'document',
        580
      );
    }

    const resolveEndpoint = (id: string, kind: NodeKind): string | null => {
      if (rawNodes.some((n) => n.id === id)) return id;
      if (collapsedKinds[kind] && rawNodes.some((n) => n.id === `group-${kind}`)) {
        return `group-${kind}`;
      }
      return null;
    };

    for (const sc of scenes) {
      const scEndpoint = resolveEndpoint(sc.id, 'scene');
      if (!scEndpoint) continue;
      for (const eid of sc.entity_ids) {
        const entEndpoint = resolveEndpoint(eid, 'entity');
        if (entEndpoint) {
          rawEdges.push({
            id: `e-${entEndpoint}-${scEndpoint}`,
            from: entEndpoint,
            to: scEndpoint,
            label: 'appears in',
          });
        }
      }
      for (const cid of sc.reference_card_ids) {
        const cardEndpoint = resolveEndpoint(cid, 'card');
        if (cardEndpoint) {
          rawEdges.push({
            id: `e-${scEndpoint}-${cardEndpoint}`,
            from: scEndpoint,
            to: cardEndpoint,
            label: 'visual ref',
          });
        }
      }
    }

    for (const sh of shots) {
      const shEndpoint = resolveEndpoint(sh.id, 'shot');
      const scEndpoint = resolveEndpoint(sh.scene_id, 'scene');
      if (shEndpoint && scEndpoint) {
        rawEdges.push({
          id: `e-${scEndpoint}-${shEndpoint}`,
          from: scEndpoint,
          to: shEndpoint,
          label: 'contains shot',
        });
      }
      for (const cid of sh.reference_card_ids) {
        const cardEndpoint = resolveEndpoint(cid, 'card');
        if (shEndpoint && cardEndpoint) {
          rawEdges.push({
            id: `e-${shEndpoint}-${cardEndpoint}`,
            from: shEndpoint,
            to: cardEndpoint,
            label: 'uses prompt',
          });
        }
      }
    }

    for (const c of cards) {
      const cardEndpoint = resolveEndpoint(c.id, 'card');
      if (!cardEndpoint) continue;
      if (c.entity_id) {
        const entEndpoint = resolveEndpoint(c.entity_id, 'entity');
        if (entEndpoint) {
          rawEdges.push({
            id: `e-${entEndpoint}-${cardEndpoint}`,
            from: entEndpoint,
            to: cardEndpoint,
            label: 'visual identity',
          });
        }
      }
    }

    for (const doc of documents) {
      const docEndpoint = resolveEndpoint(doc.id, 'document');
      if (!docEndpoint) continue;
      for (const eid of doc.related_entity_ids) {
        const entEndpoint = resolveEndpoint(eid, 'entity');
        if (entEndpoint) {
          rawEdges.push({
            id: `e-${entEndpoint}-${docEndpoint}`,
            from: entEndpoint,
            to: docEndpoint,
            label: 'documented in',
          });
        }
      }
    }

    // Deduplicate collapsed group edges
    const seen = new Set<string>();
    const dedupedEdges = rawEdges.filter((edge) => {
      if (edge.from === edge.to) return false;
      const key = `${edge.from}->${edge.to}:${edge.label}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return { nodes: rawNodes, edges: dedupedEdges };
  }, [
    entities,
    scenes,
    shots,
    cards,
    documents,
    focusView,
    visibleKinds,
    collapsedKinds,
    customPositions,
  ]);

  const query = search.trim().toLowerCase();
  const matchedNodeIds = new Set(
    query
      ? nodes
          .filter(
            (n) =>
              n.label.toLowerCase().includes(query) ||
              n.subtitle.toLowerCase().includes(query)
          )
          .map((n) => n.id)
      : []
  );

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const relatedEdgeIds = new Set(
    selectedNodeId
      ? edges
          .filter((e) => e.from === selectedNodeId || e.to === selectedNodeId)
          .map((e) => e.id)
      : []
  );
  const relatedNodeIds = new Set<string>(
    selectedNodeId
      ? [
          selectedNodeId,
          ...edges
            .filter((e) => e.from === selectedNodeId || e.to === selectedNodeId)
            .flatMap((e) => [e.from, e.to]),
        ]
      : []
  );

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setCustomPositions({});
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#F1F3F4]">
            Production Relationship Map
          </h2>
          <p className="text-xs text-[#80868B]">
            Built from live entity, scene, shot, reference card, and document IDs.
            Drag nodes or pan canvas; click any node to inspect and jump.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'overall', label: 'Overall' },
              { id: 'character_relationships', label: 'Characters & Scenes' },
              { id: 'scene_shot_structure', label: 'Scene / Shot Tree' },
              { id: 'reference_dependencies', label: 'Reference Dependencies' },
            ] as const
          ).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setFocusView(preset.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                focusView === preset.id
                  ? 'bg-[#282A2C] text-[#F1F3F4]'
                  : 'text-[#9AA0A6] hover:text-[#E3E3E3]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-52">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#80868B]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find node..."
              aria-label="Search relationship map nodes"
              className="h-8 pl-8 text-xs"
            />
          </div>

          {(Object.keys(NODE_COLORS) as NodeKind[]).map((kind) => {
            const visible = visibleKinds[kind];
            const collapsed = collapsedKinds[kind];
            return (
              <div
                key={kind}
                className="inline-flex items-center rounded-full border border-white/10 bg-[#18191B] text-[11px]"
              >
                <button
                  type="button"
                  onClick={() =>
                    setVisibleKinds((prev) => ({ ...prev, [kind]: !prev[kind] }))
                  }
                  className={`flex items-center gap-1.5 rounded-l-full px-2.5 py-1 transition-opacity ${
                    visible ? 'opacity-100 text-[#E3E3E3]' : 'opacity-40 text-[#80868B]'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: NODE_COLORS[kind].stroke }}
                  />
                  <span>{NODE_COLORS[kind].label}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedKinds((prev) => ({
                      ...prev,
                      [kind]: !prev[kind],
                    }))
                  }
                  aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${NODE_COLORS[kind].label}`}
                  className="border-l border-white/10 px-1.5 py-1 text-[#80868B] hover:text-[#E3E3E3]"
                  title={collapsed ? 'Expand group' : 'Collapse group'}
                >
                  {collapsed ? (
                    <ChevronRight className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
            className="h-8 w-8"
          >
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <span className="w-12 text-center text-[11px] text-[#9AA0A6] tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
            className="h-8 w-8"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetView}
            className="h-8 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        {/* Interactive SVG Canvas */}
        <div className="relative h-[500px] overflow-hidden rounded-2xl border border-white/10 bg-[#141517]">
          <svg
            data-testid="relationship-map-svg"
            className="h-full w-full cursor-grab active:cursor-grabbing select-none"
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('[data-graph-node="true"]')) {
                return;
              }
              dragStateRef.current = {
                type: 'pan',
                startX: e.clientX,
                startY: e.clientY,
                origX: pan.x,
                origY: pan.y,
              };
            }}
            onPointerMove={(e) => {
              const drag = dragStateRef.current;
              if (!drag) return;
              const dx = e.clientX - drag.startX;
              const dy = e.clientY - drag.startY;
              if (drag.type === 'pan') {
                setPan({ x: drag.origX + dx, y: drag.origY + dy });
              } else if (drag.type === 'node' && drag.nodeId) {
                setCustomPositions((prev) => ({
                  ...prev,
                  [drag.nodeId!]: {
                    x: Math.round(drag.origX + dx / zoom),
                    y: Math.round(drag.origY + dy / zoom),
                  },
                }));
              }
            }}
            onPointerUp={() => {
              dragStateRef.current = null;
            }}
          >
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Edges */}
              {edges.map((edge) => {
                const from = nodes.find((n) => n.id === edge.from);
                const to = nodes.find((n) => n.id === edge.to);
                if (!from || !to) return null;
                const isHighlighted =
                  !selectedNodeId || relatedEdgeIds.has(edge.id);
                const mx = (from.x + to.x) / 2;
                const pathD = `M ${from.x + 80} ${from.y + 24} C ${mx + 40} ${
                  from.y + 24
                }, ${mx + 40} ${to.y + 24}, ${to.x + 80} ${to.y + 24}`;
                return (
                  <g key={edge.id} opacity={isHighlighted ? 0.9 : 0.16}>
                    <path
                      d={pathD}
                      fill="none"
                      stroke={
                        relatedEdgeIds.has(edge.id) ? '#A8C7FA' : '#4E535B'
                      }
                      strokeWidth={relatedEdgeIds.has(edge.id) ? 2 : 1.25}
                    />
                  </g>
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const style = NODE_COLORS[node.kind];
                const isSelected = selectedNodeId === node.id;
                const isDimmed =
                  (selectedNodeId && !relatedNodeIds.has(node.id)) ||
                  (query && !matchedNodeIds.has(node.id));
                return (
                  <g
                    key={node.id}
                    data-graph-node="true"
                    transform={`translate(${node.x}, ${node.y})`}
                    opacity={isDimmed ? 0.28 : 1}
                    className="cursor-pointer"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedNodeId(node.id);
                      dragStateRef.current = {
                        type: 'node',
                        nodeId: node.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: node.x,
                        origY: node.y,
                      };
                    }}
                  >
                    <rect
                      width={176}
                      height={52}
                      rx={12}
                      fill={style.fill}
                      stroke={isSelected ? '#F1F3F4' : style.stroke}
                      strokeWidth={isSelected ? 2 : 1.2}
                    />
                    <text
                      x={12}
                      y={22}
                      fill="#F1F3F4"
                      fontSize={11.5}
                      fontWeight={600}
                    >
                      {node.label.length > 22
                        ? `${node.label.slice(0, 21)}…`
                        : node.label}
                    </text>
                    <text x={12} y={39} fill="#9AA0A6" fontSize={10}>
                      {node.subtitle.length > 26
                        ? `${node.subtitle.slice(0, 25)}…`
                        : node.subtitle}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Node Inspector */}
        <aside className="rounded-2xl border border-white/10 bg-[#18191B] p-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F1F3F4]">
            <GitBranch className="h-3.5 w-3.5 text-[#A8C7FA]" />
            <span>Node Inspector</span>
          </div>

          {selectedNode ? (
            <div className="space-y-3">
              <div className="space-y-1">
                <Badge variant="accent">
                  {NODE_COLORS[selectedNode.kind].label}
                </Badge>
                <h3 className="font-display text-sm font-semibold text-[#F1F3F4]">
                  {selectedNode.label}
                </h3>
                <p className="text-xs text-[#9AA0A6]">{selectedNode.subtitle}</p>
              </div>

              <div className="space-y-1.5 border-t border-white/[0.06] pt-3">
                <p className="text-[11px] font-medium text-[#80868B] uppercase tracking-wider">
                  Direct Links ({relatedEdgeIds.size})
                </p>
                {edges
                  .filter((e) => relatedEdgeIds.has(e.id))
                  .slice(0, 8)
                  .map((edge) => {
                    const otherId =
                      edge.from === selectedNode.id ? edge.to : edge.from;
                    const other = nodes.find((n) => n.id === otherId);
                    if (!other) return null;
                    return (
                      <button
                        key={edge.id}
                        type="button"
                        onClick={() => setSelectedNodeId(other.id)}
                        className="flex w-full items-center justify-between rounded-lg bg-[#202124] px-2.5 py-1.5 text-left text-xs text-[#C4C7C5] hover:bg-[#282A2C]"
                      >
                        <span className="truncate">{other.label}</span>
                        <span className="text-[10px] text-[#80868B]">
                          {edge.label}
                        </span>
                      </button>
                    );
                  })}
              </div>

              <Button
                type="button"
                size="sm"
                className="w-full"
                onClick={() =>
                  onNavigateSurface(selectedNode.targetSurface, selectedNode.id)
                }
              >
                <span>Open in Workspace</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <p className="text-xs text-[#80868B] leading-relaxed">
              Click any node on the map to highlight its direct edges, inspect
              linked records, or jump straight to its workspace surface.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
};
