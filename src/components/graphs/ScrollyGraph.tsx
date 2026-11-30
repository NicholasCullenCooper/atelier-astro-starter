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

export interface ScrollyNodeSpec {
  id: string;
  label: string;
  role: string;
  x: number;
  y: number;
  accent?: 'red' | 'blue' | 'ochre' | 'ink';
}

export interface ScrollyEdgeSpec {
  id: string;
  from: string;
  to: string;
  label?: string;
  sourceSide?: 'top' | 'right' | 'bottom' | 'left';
  targetSide?: 'top' | 'right' | 'bottom' | 'left';
}

export interface ScrollyStepSpec {
  id: string;
  kicker: string;
  heading: string;
  body: string;
  activeNodes: string[];
  activeEdges: string[];
  focusNodes?: string[];
  badgeByNode?: Record<string, string>;
  tone?: 'normal' | 'warn' | 'error' | 'ok';
}

interface ScrollyNodeData extends Record<string, unknown> {
  label: string;
  role: string;
  accent: 'red' | 'blue' | 'ochre' | 'ink';
  active: boolean;
  dimmed: boolean;
  badge?: string;
  tone: 'normal' | 'warn' | 'error' | 'ok';
}

const DEFAULT_NODES: ScrollyNodeSpec[] = [
  { id: 'client', label: 'Browser Client', role: 'Requests /api/search', x: 0, y: 120, accent: 'ochre' },
  { id: 'breaker', label: 'Circuit Breaker', role: 'Guards upstream calls', x: 270, y: 120, accent: 'blue' },
  { id: 'upstream', label: 'Search Service', role: 'Primary compute cluster', x: 560, y: 30, accent: 'ink' },
  { id: 'fallback', label: 'Cached Fallback', role: 'Stale-while-revalidate', x: 560, y: 230, accent: 'blue' },
  { id: 'telemetry', label: 'Health Window', role: 'Rolling 10s error rate', x: 270, y: 310, accent: 'red' },
];

const DEFAULT_EDGES: ScrollyEdgeSpec[] = [
  { id: 'e-c-b', from: 'client', to: 'breaker', label: 'REQ', sourceSide: 'right', targetSide: 'left' },
  { id: 'e-b-u', from: 'breaker', to: 'upstream', label: 'FORWARD', sourceSide: 'right', targetSide: 'left' },
  { id: 'e-b-f', from: 'breaker', to: 'fallback', label: 'FAST-FAIL', sourceSide: 'right', targetSide: 'left' },
  { id: 'e-u-t', from: 'upstream', to: 'telemetry', label: 'STATUS', sourceSide: 'bottom', targetSide: 'right' },
  { id: 'e-t-b', from: 'telemetry', to: 'breaker', label: 'TRIP / RESET', sourceSide: 'top', targetSide: 'bottom' },
];

const DEFAULT_STEPS: ScrollyStepSpec[] = [
  {
    id: 's1',
    kicker: '01 // CLOSED STATE',
    heading: 'Healthy traffic flows straight through',
    body: 'Under normal load, the Circuit Breaker stays CLOSED. Every browser request passes directly to the primary Search Service while the rolling Health Window quietly records latency and status codes.',
    activeNodes: ['client', 'breaker', 'upstream'],
    activeEdges: ['e-c-b', 'e-b-u'],
    focusNodes: ['client', 'breaker', 'upstream'],
    badgeByNode: { client: '120 RPS', breaker: 'CLOSED', upstream: '24ms · OK' },
    tone: 'ok',
  },
  {
    id: 's2',
    kicker: '02 // DEGRADATION',
    heading: 'Upstream stalls and error rates spike',
    body: 'A downstream lock stalls the Search Service. Requests pile up past the 2-second timeout, and every failed response feeds into the rolling 10-second Health Window.',
    activeNodes: ['upstream', 'telemetry'],
    activeEdges: ['e-u-t'],
    focusNodes: ['upstream', 'telemetry'],
    badgeByNode: { upstream: '2400ms · 503', telemetry: '64% ERR' },
    tone: 'error',
  },
  {
    id: 's3',
    kicker: '03 // TRIPPING OPEN',
    heading: 'The breaker trips OPEN before threads exhaust',
    body: 'Once the Health Window crosses its 50% failure threshold, it signals the Circuit Breaker to flip OPEN. Instead of waiting 2 seconds per user, the breaker stops calling the struggling upstream altogether.',
    activeNodes: ['telemetry', 'breaker'],
    activeEdges: ['e-t-b'],
    focusNodes: ['telemetry', 'breaker'],
    badgeByNode: { telemetry: 'THRESHOLD HIT', breaker: 'OPEN (30s)' },
    tone: 'error',
  },
  {
    id: 's4',
    kicker: '04 // GRACEFUL FALLBACK',
    heading: 'Traffic diverts instantly to Cached Fallback',
    body: 'While OPEN, incoming requests bypass the failing cluster and hit the stale-while-revalidate Cached Fallback in 9 milliseconds. Users stay unblocked and the Search Service gets breathing room to recover.',
    activeNodes: ['client', 'breaker', 'fallback'],
    activeEdges: ['e-c-b', 'e-b-f'],
    focusNodes: ['client', 'breaker', 'fallback'],
    badgeByNode: { client: '120 RPS', breaker: 'OPEN · DIVERT', fallback: '9ms · STALE OK' },
    tone: 'warn',
  },
  {
    id: 's5',
    kicker: '05 // HALF-OPEN PROBE',
    heading: 'A single canary tests recovery—then closes the loop',
    body: 'After the 30-second cooldown, the breaker enters HALF-OPEN and lets a small probe through to the Search Service. When the probe succeeds cleanly, the Health Window clears and full traffic resumes.',
    activeNodes: ['client', 'breaker', 'upstream', 'fallback', 'telemetry'],
    activeEdges: ['e-c-b', 'e-b-u', 'e-u-t', 'e-t-b'],
    focusNodes: ['client', 'breaker', 'upstream', 'fallback', 'telemetry'],
    badgeByNode: { client: '120 RPS', breaker: 'HALF-OPEN → CLOSED', upstream: '28ms · HEALED', telemetry: '0% ERR' },
    tone: 'ok',
  },
];

function ScrollyNode({ data }: NodeProps<Node<ScrollyNodeData>>) {
  const accentColor =
    data.tone === 'error' && data.active
      ? 'var(--red)'
      : data.tone === 'warn' && data.active
        ? 'var(--ochre)'
        : data.accent === 'red'
          ? 'var(--red)'
          : data.accent === 'blue'
            ? 'var(--blue)'
            : data.accent === 'ochre'
              ? 'var(--ochre)'
              : 'var(--ink)';

  return (
    <div
      className="min-w-[192px] border-2 px-3 py-2.5 transition-all duration-300"
      style={{
        background: 'var(--bg)',
        borderColor: data.active ? accentColor : 'var(--hair-strong)',
        borderTopWidth: '4px',
        borderTopColor: accentColor,
        opacity: data.dimmed ? 0.26 : 1,
        boxShadow: data.active ? `0 0 0 4px color-mix(in srgb, ${accentColor} 20%, transparent)` : 'none',
      }}
    >
      <Handle id="t-top" type="target" position={Position.Top} style={{ opacity: 0.5 }} />
      <Handle id="s-top" type="source" position={Position.Top} style={{ opacity: 0.5 }} />
      <Handle id="t-right" type="target" position={Position.Right} style={{ opacity: 0.5 }} />
      <Handle id="s-right" type="source" position={Position.Right} style={{ opacity: 0.5 }} />
      <Handle id="t-bottom" type="target" position={Position.Bottom} style={{ opacity: 0.5 }} />
      <Handle id="s-bottom" type="source" position={Position.Bottom} style={{ opacity: 0.5 }} />
      <Handle id="t-left" type="target" position={Position.Left} style={{ opacity: 0.5 }} />
      <Handle id="s-left" type="source" position={Position.Left} style={{ opacity: 0.5 }} />

      <div className="font-mono-arch flex items-center justify-between gap-2 text-[9px]">
        <span style={{ color: 'var(--mute)' }}>{data.role}</span>
      </div>
      <div className="font-display mt-0.5 text-base font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
        {data.label}
      </div>
      {data.badge && (
        <div
          className="font-mono-arch mt-1.5 inline-block px-1.5 py-0.5 text-[10px] font-bold uppercase"
          style={{
            background: data.active ? accentColor : 'var(--bg-elev)',
            color: data.active ? '#fff' : 'var(--ink-soft)',
          }}
        >
          {data.badge}
        </div>
      )}
    </div>
  );
}

const nodeTypes = { scrollyNode: ScrollyNode };

interface Props {
  title?: string;
  nodes?: ScrollyNodeSpec[];
  edges?: ScrollyEdgeSpec[];
  steps?: ScrollyStepSpec[];
}

function ScrollyGraphInner({
  title = 'SCROLLY-GRAPH // CIRCUIT BREAKER WALKTHROUGH',
  nodes: nodeSpecs = DEFAULT_NODES,
  edges: edgeSpecs = DEFAULT_EDGES,
  steps = DEFAULT_STEPS,
}: Props) {
  const [stepIdx, setStepIdx] = useState(0);
  const [freeExplore, setFreeExplore] = useState(false);
  const stepRefs = useRef<Array<HTMLElement | null>>([]);
  const rf = useReactFlow();
  const step = steps[stepIdx] || steps[0];

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<ScrollyNodeData>>(
    nodeSpecs.map((n) => ({
      id: n.id,
      type: 'scrollyNode',
      position: { x: n.x, y: n.y },
      data: {
        label: n.label,
        role: n.role,
        accent: n.accent || 'ink',
        active: step.activeNodes.includes(n.id),
        dimmed: !step.activeNodes.includes(n.id),
        badge: step.badgeByNode?.[n.id],
        tone: step.tone || 'normal',
      },
    }))
  );

  // Sync visual highlight + live step badges into nodes while preserving React Flow `measured`
  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => {
        const isActive = step.activeNodes.includes(n.id);
        return {
          ...n,
          data: {
            ...n.data,
            active: isActive,
            dimmed: !isActive,
            badge: step.badgeByNode?.[n.id],
            tone: step.tone || 'normal',
          },
        };
      })
    );
  }, [step, setNodes]);

  // Cinematic camera choreography on step change (when not in free-explore mode)
  useEffect(() => {
    if (freeExplore) return;
    const focus = step.focusNodes?.length ? step.focusNodes : step.activeNodes;
    const timer = window.setTimeout(() => {
      void rf.fitView({
        nodes: focus.map((id) => ({ id })),
        padding: 0.34,
        duration: 620,
        maxZoom: 1.25,
      });
    }, 40);
    return () => window.clearTimeout(timer);
  }, [step, freeExplore, rf]);

  // Scroll-driven step detection via IntersectionObserver
  useEffect(() => {
    const els = stepRefs.current.filter(Boolean) as HTMLElement[];
    if (!els.length || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.stepIdx);
            if (!Number.isNaN(idx)) setStepIdx(idx);
          }
        });
      },
      { rootMargin: '-38% 0px -42% 0px', threshold: 0.05 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [steps.length]);

  const edges: Edge[] = useMemo(() => {
    const toneColor =
      step.tone === 'error' ? 'var(--red)' : step.tone === 'warn' ? 'var(--ochre)' : 'var(--blue)';
    return edgeSpecs.map((e) => {
      const isActive = step.activeEdges.includes(e.id);
      return {
        id: e.id,
        source: e.from,
        target: e.to,
        sourceHandle: `s-${e.sourceSide || 'right'}`,
        targetHandle: `t-${e.targetSide || 'left'}`,
        type: 'smoothstep',
        pathOptions: { borderRadius: 12, offset: 24 },
        label: e.label,
        labelBgPadding: [6, 3],
        animated: isActive,
        style: {
          stroke: isActive ? toneColor : 'var(--hair-strong)',
          strokeWidth: isActive ? 2.6 : 1.2,
          opacity: isActive ? 1 : 0.25,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isActive ? toneColor : 'var(--hair-strong)',
        },
      };
    });
  }, [edgeSpecs, step]);

  // Clicking a node in the sticky graph jumps to the first step featuring it
  const onNodeClick = useCallback(
    (_: unknown, node: Node) => {
      const targetIdx = steps.findIndex((s) => s.activeNodes.includes(node.id));
      if (targetIdx >= 0) {
        setStepIdx(targetIdx);
        stepRefs.current[targetIdx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    },
    [steps]
  );

  return (
    <div className="my-4 grid gap-6 p-4 md:grid-cols-12 md:items-start">
      {/* Left Narrative Column */}
      <div className="flex flex-col gap-6 md:col-span-5">
        {steps.map((s, idx) => {
          const active = idx === stepIdx;
          return (
            <article
              key={s.id}
              ref={(el) => { stepRefs.current[idx] = el; }}
              data-step-idx={idx}
              onClick={() => setStepIdx(idx)}
              className="flex cursor-pointer flex-col justify-center border-l-4 px-4 py-5 transition-all"
              style={{
                borderColor: active ? 'var(--red)' : 'var(--hair)',
                background: active ? 'var(--bg)' : 'transparent',
                opacity: active ? 1 : 0.56,
                minHeight: '14rem',
              }}
            >
              <div className="font-mono-arch text-[11px] font-bold" style={{ color: active ? 'var(--red)' : 'var(--mute)' }}>
                {s.kicker}
              </div>
              <h3 className="font-display mt-1 mb-2 text-lg font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
                {s.heading}
              </h3>
              <p className="m-0 text-sm leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
                {s.body}
              </p>
            </article>
          );
        })}
      </div>

      {/* Right Sticky XYFlow Stage */}
      <div
        className="flex flex-col border md:col-span-7"
        style={{
          position: 'sticky',
          top: '5rem',
          alignSelf: 'start',
          borderColor: 'var(--hair-strong)',
          background: 'var(--bg)',
        }}
      >
        <div
          className="font-mono-arch flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2 text-[10px]"
          style={{ borderColor: 'var(--hair)', background: 'var(--bg-elev)' }}
        >
          <span className="font-bold" style={{ color: 'var(--ink)' }}>{title}</span>
          <div className="flex items-center gap-2">
            <span style={{ color: 'var(--mute)' }}>STEP {stepIdx + 1}/{steps.length}</span>
            <button
              type="button"
              onClick={() => setFreeExplore((v) => !v)}
              aria-pressed={freeExplore}
              className="cursor-pointer border px-2 py-0.5 text-[10px] uppercase"
              style={{
                borderColor: freeExplore ? 'var(--blue)' : 'var(--hair-strong)',
                background: freeExplore ? 'var(--blue)' : 'var(--bg)',
                color: freeExplore ? '#fff' : 'var(--ink)',
              }}
            >
              {freeExplore ? 'Unlocked: Pan/Drag' : 'Guided Camera'}
            </button>
          </div>
        </div>

        <div className="atelier-flow" style={{ height: 470, border: 0 }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={freeExplore ? onNodesChange : undefined}
            onNodeClick={onNodeClick}
            nodesDraggable={freeExplore}
            nodesConnectable={false}
            panOnDrag={freeExplore}
            zoomOnScroll={false}
            fitView
            fitViewOptions={{ padding: 0.25 }}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="var(--hair-strong)" />
            {freeExplore && <Controls showInteractive={false} />}
          </ReactFlow>
        </div>

        <div
          className="font-mono-arch flex items-center justify-between border-t px-3.5 py-2 text-[10px]"
          style={{ borderColor: 'var(--hair)', background: 'var(--bg-elev)', color: 'var(--mute)' }}
        >
          <span>SCROLL PROSE TO PAN CAMERA · CLICK ANY NODE TO JUMP</span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              disabled={stepIdx === 0}
              className="cursor-pointer border px-1.5 py-0.5"
              style={{ borderColor: 'var(--hair)', opacity: stepIdx === 0 ? 0.4 : 1 }}
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              disabled={stepIdx >= steps.length - 1}
              className="cursor-pointer border px-1.5 py-0.5"
              style={{ borderColor: 'var(--hair)', opacity: stepIdx >= steps.length - 1 ? 0.4 : 1 }}
            >
              →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ScrollyGraph(props: Props) {
  return (
    <ReactFlowProvider>
      <ScrollyGraphInner {...props} />
    </ReactFlowProvider>
  );
}
