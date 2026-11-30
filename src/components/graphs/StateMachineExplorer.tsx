import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import '../../styles/xyflow-atelier.css';
import { createSlideWidgetSync } from '../../lib/slide-sync';

export interface StateDef {
  id: string;
  label: string;
  subtitle: string;
  x: number;
  y: number;
  kind?: 'initial' | 'normal' | 'terminal' | 'error';
}

export interface TransitionDef {
  id: string;
  from: string;
  to: string;
  event: string;
  guard?: string;
  sourceSide?: 'top' | 'right' | 'bottom' | 'left';
  targetSide?: 'top' | 'right' | 'bottom' | 'left';
}

interface StateNodeData extends Record<string, unknown> {
  label: string;
  subtitle: string;
  kind: 'initial' | 'normal' | 'terminal' | 'error';
  active: boolean;
  visits: number;
  outgoing: TransitionDef[];
  onFire: (t: TransitionDef) => void;
}

const DEFAULT_STATES: StateDef[] = [
  { id: 'idle', label: 'IDLE', subtitle: 'Awaiting user prompt', x: 20, y: 40, kind: 'initial' },
  { id: 'plan', label: 'PLAN', subtitle: 'Decompose goal & pick tool', x: 310, y: 40, kind: 'normal' },
  { id: 'act', label: 'CALL TOOL', subtitle: 'Execute sandbox / API call', x: 630, y: 40, kind: 'normal' },
  { id: 'retry', label: 'RECOVER', subtitle: 'Adapt query after error', x: 310, y: 255, kind: 'error' },
  { id: 'verify', label: 'VERIFY', subtitle: 'Audit output & grounding', x: 630, y: 255, kind: 'normal' },
  { id: 'done', label: 'COMPLETE', subtitle: 'Emit verified response', x: 940, y: 255, kind: 'terminal' },
];

const DEFAULT_TRANSITIONS: TransitionDef[] = [
  { id: 't1', from: 'idle', to: 'plan', event: 'PROMPT', sourceSide: 'right', targetSide: 'left' },
  { id: 't2', from: 'plan', to: 'act', event: 'DISPATCH', sourceSide: 'right', targetSide: 'left' },
  { id: 't3', from: 'act', to: 'verify', event: 'RESULT_OK', sourceSide: 'bottom', targetSide: 'top' },
  { id: 't4', from: 'act', to: 'retry', event: 'TOOL_ERR', guard: '< 3', sourceSide: 'left', targetSide: 'right' },
  { id: 't5', from: 'retry', to: 'plan', event: 'REPLAN', sourceSide: 'top', targetSide: 'bottom' },
  { id: 't6', from: 'verify', to: 'done', event: 'GROUNDED', sourceSide: 'right', targetSide: 'left' },
  { id: 't7', from: 'verify', to: 'retry', event: 'MISSING_FACT', sourceSide: 'left', targetSide: 'right' },
  { id: 't8', from: 'done', to: 'idle', event: 'RESET', sourceSide: 'top', targetSide: 'top' },
];

function StateNode({ data }: NodeProps<Node<StateNodeData>>) {
  const accent =
    data.kind === 'error'
      ? 'var(--red)'
      : data.kind === 'terminal'
        ? 'var(--blue)'
        : data.kind === 'initial'
          ? 'var(--ochre)'
          : 'var(--ink)';

  return (
    <div
      className="min-w-[196px] border-2 px-3 py-2.5 transition-shadow"
      style={{
        background: data.active ? 'var(--bg)' : 'color-mix(in srgb, var(--bg) 90%, var(--bg-elev))',
        borderColor: data.active ? 'var(--red)' : 'var(--hair-strong)',
        borderTopWidth: '4px',
        borderTopColor: data.active ? 'var(--red)' : accent,
        boxShadow: data.active ? '0 0 0 4px color-mix(in srgb, var(--red) 20%, transparent)' : 'none',
      }}
    >
      {/* Distinct source/target handle IDs on all 4 sides */}
      <Handle id="t-top" type="target" position={Position.Top} style={{ opacity: 0.65 }} />
      <Handle id="s-top" type="source" position={Position.Top} style={{ opacity: 0.65 }} />
      <Handle id="t-right" type="target" position={Position.Right} style={{ opacity: 0.65 }} />
      <Handle id="s-right" type="source" position={Position.Right} style={{ opacity: 0.65 }} />
      <Handle id="t-bottom" type="target" position={Position.Bottom} style={{ opacity: 0.65 }} />
      <Handle id="s-bottom" type="source" position={Position.Bottom} style={{ opacity: 0.65 }} />
      <Handle id="t-left" type="target" position={Position.Left} style={{ opacity: 0.65 }} />
      <Handle id="s-left" type="source" position={Position.Left} style={{ opacity: 0.65 }} />

      <div className="font-mono-arch flex items-center justify-between gap-2 text-[10px]">
        <span style={{ color: data.active ? 'var(--red)' : 'var(--mute)', fontWeight: 700 }}>
          {data.active ? '● ACTIVE' : data.kind.toUpperCase()}
        </span>
        <span style={{ color: 'var(--mute)' }}>×{data.visits}</span>
      </div>

      <div className="font-display mt-0.5 text-base font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
        {data.label}
      </div>
      <div className="text-[11px] leading-snug" style={{ color: 'var(--ink-soft)' }}>
        {data.subtitle}
      </div>

      {data.active && data.outgoing.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1 border-t pt-2" style={{ borderColor: 'var(--hair)' }}>
          {data.outgoing.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                data.onFire(t);
              }}
              className="nodrag font-mono-arch cursor-pointer border px-1.5 py-0.5 text-[9px] font-semibold uppercase"
              style={{
                background: 'var(--ink)',
                borderColor: 'var(--ink)',
                color: 'var(--bg)',
              }}
            >
              {t.event} →
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const nodeTypes = { stateNode: StateNode };

interface HistoryEntry {
  stateId: string;
  event: string;
  edgeId: string | null;
}

export type GraphInteraction = 'locked' | 'explore';

interface Props {
  title?: string;
  states?: StateDef[];
  transitions?: TransitionDef[];
  initialState?: string;
  interaction?: GraphInteraction;
  syncKey?: string;
  height?: number;
}

function StateMachineInner({
  title = 'EXECUTABLE STATE MACHINE // AGENT LOOP',
  states = DEFAULT_STATES,
  transitions = DEFAULT_TRANSITIONS,
  initialState,
  interaction = 'explore',
  syncKey,
  height = 440,
}: Props) {
  const startId = initialState || states[0]?.id || 'idle';
  const [history, setHistory] = useState<HistoryEntry[]>([{ stateId: startId, event: 'INIT', edgeId: null }]);
  const [cursor, setCursor] = useState(0);
  const [autoWalk, setAutoWalk] = useState(false);
  const [followActive, setFollowActive] = useState(false);
  const rf = useReactFlow();

  const currentEntry = history[cursor] || history[0];
  const activeStateId = currentEntry.stateId;
  const lastEdgeId = currentEntry.edgeId;

  const visitCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (let i = 0; i <= cursor; i++) {
      const sid = history[i].stateId;
      map.set(sid, (map.get(sid) || 0) + 1);
    }
    return map;
  }, [history, cursor]);

  const outgoing = useMemo(
    () => transitions.filter((t) => t.from === activeStateId),
    [transitions, activeStateId]
  );

  // Optional dual-window sync when embedded in a Slide Deck
  const [syncBridge, setSyncBridge] = useState<{ broadcast: (s: { history: HistoryEntry[]; cursor: number }) => void; close: () => void } | null>(null);

  useEffect(() => {
    if (!syncKey) return;
    const bridge = createSlideWidgetSync<{ history: HistoryEntry[]; cursor: number }>(syncKey, (payload) => {
      if (Array.isArray(payload.history) && typeof payload.cursor === 'number') {
        setHistory(payload.history);
        setCursor(payload.cursor);
      }
    });
    setSyncBridge(bridge);
    return () => {
      bridge.close();
      setSyncBridge(null);
    };
  }, [syncKey]);

  const commitState = useCallback(
    (nextHist: HistoryEntry[], nextCursor: number) => {
      setHistory(nextHist);
      setCursor(nextCursor);
      syncBridge?.broadcast({ history: nextHist, cursor: nextCursor });
    },
    [syncBridge]
  );

  const fireTransition = useCallback(
    (t: TransitionDef) => {
      const nextHist = [...history.slice(0, cursor + 1), { stateId: t.to, event: t.event, edgeId: t.id }];
      commitState(nextHist, nextHist.length - 1);
    },
    [history, cursor, commitState]
  );

  const fireRef = useRef(fireTransition);
  fireRef.current = fireTransition;

  // Use React Flow's own useNodesState so `measured` & drag positions are preserved cleanly!
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<StateNodeData>>(
    states.map((s) => ({
      id: s.id,
      type: 'stateNode',
      position: { x: s.x, y: s.y },
      data: {
        label: s.label,
        subtitle: s.subtitle,
        kind: s.kind || 'normal',
        active: s.id === startId,
        visits: s.id === startId ? 1 : 0,
        outgoing: s.id === startId ? transitions.filter((t) => t.from === startId) : [],
        onFire: (t: TransitionDef) => fireRef.current(t),
      },
    }))
  );

  // Sync active state & visit counts into existing nodes without overwriting `measured` or dragged positions
  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        data: {
          ...n.data,
          active: n.id === activeStateId,
          visits: visitCounts.get(n.id) || 0,
          outgoing: n.id === activeStateId ? outgoing : [],
        },
      }))
    );
  }, [activeStateId, visitCounts, outgoing, setNodes]);

  // Optional camera follow when active node changes
  useEffect(() => {
    if (!followActive) return;
    const node = rf.getNode(activeStateId);
    if (node) {
      void rf.setCenter(node.position.x + 100, node.position.y + 55, { zoom: 1.05, duration: 420 });
    }
  }, [activeStateId, followActive, rf]);

  // Auto-walk timer
  useEffect(() => {
    if (!autoWalk) return;
    const id = window.setInterval(() => {
      if (!outgoing.length) return;
      const pick = outgoing[Math.floor(Math.random() * outgoing.length)];
      fireTransition(pick);
    }, 1350);
    return () => window.clearInterval(id);
  }, [autoWalk, outgoing, fireTransition]);

  const edges: Edge[] = useMemo(
    () =>
      transitions.map((t) => {
        const isLast = t.id === lastEdgeId;
        const isAvailable = t.from === activeStateId;
        return {
          id: t.id,
          source: t.from,
          target: t.to,
          sourceHandle: `s-${t.sourceSide || 'right'}`,
          targetHandle: `t-${t.targetSide || 'left'}`,
          type: 'smoothstep',
          pathOptions: { borderRadius: 12, offset: t.id === 't8' ? 48 : 24 },
          label: t.guard ? `${t.event} [${t.guard}]` : t.event,
          labelBgPadding: [6, 3],
          labelBgBorderRadius: 2,
          animated: isLast || isAvailable,
          style: {
            stroke: isLast ? 'var(--red)' : isAvailable ? 'var(--blue)' : 'var(--hair-strong)',
            strokeWidth: isLast ? 2.5 : isAvailable ? 2 : 1.35,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isLast ? 'var(--red)' : isAvailable ? 'var(--blue)' : 'var(--hair-strong)',
          },
        };
      }),
    [transitions, lastEdgeId, activeStateId]
  );

  const reset = () => {
    setAutoWalk(false);
    setNodes((nds) =>
      nds.map((n) => {
        const orig = states.find((s) => s.id === n.id);
        return orig ? { ...n, position: { x: orig.x, y: orig.y } } : n;
      })
    );
    commitState([{ stateId: startId, event: 'INIT', edgeId: null }], 0);
    void rf.fitView({ padding: 0.16, duration: 320 });
  };

  const isLocked = interaction === 'locked';

  return (
    <div className="my-6 flex flex-col border" style={{ borderColor: 'var(--hair-strong)', background: 'var(--bg)' }}>
      {/* Top Bar */}
      <div
        className="font-mono-arch flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2 text-[11px]"
        style={{ borderColor: 'var(--hair)', background: 'var(--bg-elev)' }}
      >
        <span className="font-bold" style={{ color: 'var(--red)' }}>{title}</span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoWalk((v) => !v)}
            aria-pressed={autoWalk}
            className="cursor-pointer border px-2 py-0.5 text-[10px] uppercase"
            style={{
              borderColor: autoWalk ? 'var(--red)' : 'var(--hair-strong)',
              background: autoWalk ? 'var(--red)' : 'var(--bg)',
              color: autoWalk ? '#fff' : 'var(--ink)',
            }}
          >
            {autoWalk ? 'Stop Walk' : 'Auto-Walk'}
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !followActive;
              setFollowActive(next);
              if (!next) void rf.fitView({ padding: 0.16, duration: 360 });
            }}
            aria-pressed={followActive}
            className="cursor-pointer border px-2 py-0.5 text-[10px] uppercase"
            style={{
              borderColor: followActive ? 'var(--blue)' : 'var(--hair-strong)',
              background: followActive ? 'var(--blue)' : 'var(--bg)',
              color: followActive ? '#fff' : 'var(--ink)',
            }}
          >
            {followActive ? 'Camera: Follow' : 'Camera: Fit All'}
          </button>
          <button
            type="button"
            onClick={() => commitState(history, Math.max(0, cursor - 1))}
            disabled={cursor === 0}
            className="cursor-pointer border px-2 py-0.5 text-[10px] uppercase"
            style={{ borderColor: 'var(--hair)', opacity: cursor === 0 ? 0.4 : 1 }}
          >
            ← Back
          </button>
          <button
            type="button"
            onClick={() => commitState(history, Math.min(history.length - 1, cursor + 1))}
            disabled={cursor >= history.length - 1}
            className="cursor-pointer border px-2 py-0.5 text-[10px] uppercase"
            style={{ borderColor: 'var(--hair)', opacity: cursor >= history.length - 1 ? 0.4 : 1 }}
          >
            Fwd →
          </button>
          <button
            type="button"
            onClick={reset}
            className="cursor-pointer border px-2 py-0.5 text-[10px] uppercase"
            style={{ borderColor: 'var(--hair)' }}
          >
            Reset
          </button>
        </div>
      </div>

      {/* Interactive XYFlow Canvas (zoomOnScroll disabled so page scroll is never hijacked) */}
      <div className="atelier-flow" style={{ height, border: 0 }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={isLocked ? undefined : onNodesChange}
          fitView
          fitViewOptions={{ padding: 0.16 }}
          nodesDraggable={!isLocked}
          nodesConnectable={false}
          panOnDrag={!isLocked}
          zoomOnScroll={false}
          proOptions={{ hideAttribution: true }}
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="var(--hair-strong)" />
          {!isLocked && <Controls showInteractive={false} />}
        </ReactFlow>
      </div>

      {/* Time-Travel State Trace Bar */}
      <div
        className="font-mono-arch flex items-center gap-1.5 overflow-x-auto border-t px-3.5 py-2 text-[10px]"
        style={{ borderColor: 'var(--hair)', background: 'var(--bg-elev)' }}
        aria-label="Time-travel state history"
      >
        <span style={{ color: 'var(--mute)' }}>TRACE ({cursor + 1}/{history.length}):</span>
        {history.map((h, i) => (
          <button
            key={i}
            type="button"
            onClick={() => commitState(history, i)}
            className="cursor-pointer whitespace-nowrap border px-1.5 py-0.5"
            style={{
              borderColor: i === cursor ? 'var(--red)' : 'var(--hair)',
              background: i === cursor ? 'var(--red)' : 'var(--bg)',
              color: i === cursor ? '#fff' : i < cursor ? 'var(--ink)' : 'var(--mute)',
            }}
          >
            {i > 0 ? `${h.event} → ` : ''}{h.stateId.toUpperCase()}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function StateMachineExplorer(props: Props) {
  return (
    <ReactFlowProvider>
      <StateMachineInner {...props} />
    </ReactFlowProvider>
  );
}
