import { useCallback, useMemo, useState } from 'react';
import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import '../../styles/xyflow-atelier.css';

type PipeKind = 'source' | 'cache' | 'limiter' | 'worker' | 'db';

interface PipeNodeData extends Record<string, unknown> {
  label: string;
  kind: PipeKind;
  baseMs: number;
  capacityRps: number;
  inRps: number;
  outRps: number;
  nodeMs: number;
  overloaded: boolean;
  paramLabel?: string;
  paramVal?: number;
  paramMin?: number;
  paramMax?: number;
  paramUnit?: string;
  onParamChange?: (val: number) => void;
}

function PipeNode({ data }: NodeProps<Node<PipeNodeData>>) {
  const accent = data.overloaded
    ? 'var(--red)'
    : data.kind === 'cache'
      ? 'var(--blue)'
      : data.kind === 'source'
        ? 'var(--ochre)'
        : 'var(--ink)';

  return (
    <div
      className="min-w-[195px] border-2 px-3 py-2.5"
      style={{
        background: 'var(--bg)',
        borderColor: data.overloaded ? 'var(--red)' : 'var(--hair-strong)',
        borderTopWidth: '4px',
        borderTopColor: accent,
        boxShadow: data.overloaded ? '0 0 0 4px color-mix(in srgb, var(--red) 22%, transparent)' : 'none',
      }}
    >
      {data.kind !== 'source' && <Handle type="target" position={Position.Left} />}
      {data.kind !== 'db' && <Handle type="source" position={Position.Right} />}

      <div className="font-mono-arch flex items-center justify-between text-[10px]">
        <span style={{ color: data.overloaded ? 'var(--red)' : 'var(--mute)', fontWeight: 700 }}>
          {data.overloaded ? '▲ OVERLOADED' : data.kind.toUpperCase()}
        </span>
        <span style={{ color: 'var(--ink)' }}>{Math.round(data.inRps)} RPS</span>
      </div>

      <div className="font-display mt-0.5 text-base font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
        {data.label}
      </div>

      <div className="font-mono-arch mt-1 flex justify-between text-[10px]" style={{ color: 'var(--ink-soft)' }}>
        <span>LAT: <strong>{data.nodeMs}ms</strong></span>
        <span>CAP: {data.capacityRps} rps</span>
      </div>

      {data.paramLabel && typeof data.paramVal === 'number' && data.onParamChange && (
        <label
          className="font-mono-arch mt-2 block border-t pt-1.5 text-[10px]"
          style={{ borderColor: 'var(--hair)', color: 'var(--mute)' }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between">
            <span>{data.paramLabel}</span>
            <strong style={{ color: 'var(--ink)' }}>
              {data.paramVal}{data.paramUnit || ''}
            </strong>
          </div>
          <input
            type="range"
            className="nodrag mt-0.5 w-full cursor-pointer"
            min={data.paramMin ?? 0}
            max={data.paramMax ?? 100}
            value={data.paramVal}
            onChange={(e) => data.onParamChange?.(Number(e.target.value))}
            style={{ accentColor: accent }}
          />
        </label>
      )}
    </div>
  );
}

const nodeTypes = { pipeNode: PipeNode };

const INITIAL_NODES: Array<{ id: string; label: string; kind: PipeKind; x: number; y: number; baseMs: number; capacityRps: number }> = [
  { id: 'client', label: 'Client Traffic', kind: 'source', x: 20, y: 125, baseMs: 5, capacityRps: 2000 },
  { id: 'cache', label: 'Edge Cache', kind: 'cache', x: 270, y: 30, baseMs: 8, capacityRps: 1500 },
  { id: 'limiter', label: 'Rate Limiter', kind: 'limiter', x: 270, y: 225, baseMs: 6, capacityRps: 1200 },
  { id: 'worker', label: 'App Worker', kind: 'worker', x: 540, y: 125, baseMs: 32, capacityRps: 420 },
  { id: 'db', label: 'Origin Database', kind: 'db', x: 800, y: 125, baseMs: 68, capacityRps: 260 },
];

type PresetId = 'direct' | 'cached' | 'resilient';

const PRESET_EDGES: Record<PresetId, Edge[]> = {
  direct: [
    { id: 'e-c-w', source: 'client', target: 'worker', animated: true },
    { id: 'e-w-db', source: 'worker', target: 'db', animated: true },
  ],
  cached: [
    { id: 'e-c-ca', source: 'client', target: 'cache', animated: true },
    { id: 'e-ca-w', source: 'cache', target: 'worker', animated: true },
    { id: 'e-w-db', source: 'worker', target: 'db', animated: true },
  ],
  resilient: [
    { id: 'e-c-ca', source: 'client', target: 'cache', animated: true },
    { id: 'e-ca-lim', source: 'cache', target: 'limiter', animated: true },
    { id: 'e-lim-w', source: 'limiter', target: 'worker', animated: true },
    { id: 'e-w-db', source: 'worker', target: 'db', animated: true },
  ],
};

function WorkbenchInner() {
  const [trafficRps, setTrafficRps] = useState(520);
  const [cacheHitPct, setCacheHitPct] = useState(72);
  const [limiterCap, setLimiterCap] = useState(240);
  const [preset, setPreset] = useState<PresetId>('direct');

  const [edges, setEdges, onEdgesChange] = useEdgesState(PRESET_EDGES.direct);
  const [rawNodes, , onNodesChange] = useNodesState(
    INITIAL_NODES.map((n) => ({
      id: n.id,
      type: 'pipeNode',
      position: { x: n.x, y: n.y },
      data: {} as PipeNodeData,
    }))
  );

  // Propagate synthetic RPS & latency forward through current graph wiring
  const sim = useMemo(() => {
    const inRps: Record<string, number> = { client: trafficRps, cache: 0, limiter: 0, worker: 0, db: 0 };
    const outRps: Record<string, number> = { client: trafficRps, cache: 0, limiter: 0, worker: 0, db: 0 };

    // Relax up to 5 topological hops
    for (let pass = 0; pass < 5; pass++) {
      const nextIn: Record<string, number> = { client: trafficRps, cache: 0, limiter: 0, worker: 0, db: 0 };
      const outDeg: Record<string, number> = {};
      edges.forEach((e) => { outDeg[e.source] = (outDeg[e.source] || 0) + 1; });

      edges.forEach((e) => {
        const share = (outRps[e.source] || 0) / Math.max(1, outDeg[e.source] || 1);
        nextIn[e.target] = (nextIn[e.target] || 0) + share;
      });

      Object.assign(inRps, nextIn);
      outRps.client = inRps.client;
      outRps.cache = inRps.cache * (1 - cacheHitPct / 100);
      outRps.limiter = Math.min(inRps.limiter, limiterCap);
      outRps.worker = inRps.worker;
      outRps.db = inRps.db;
    }

    const nodeMetrics: Record<string, { ms: number; overloaded: boolean }> = {};
    let totalP95 = 0;
    let bottlenecks = 0;

    INITIAL_NODES.forEach((n) => {
      const load = inRps[n.id] || 0;
      const cap = n.id === 'limiter' ? limiterCap : n.capacityRps;
      const util = load / Math.max(1, cap);
      const overloaded = n.id !== 'limiter' && util > 1;
      if (overloaded) bottlenecks++;
      const queuePenalty = util > 0.7 ? Math.round((util - 0.7) * 180) : 0;
      const ms = load > 0 ? n.baseMs + queuePenalty : 0;
      nodeMetrics[n.id] = { ms, overloaded };
      if (load > 0) totalP95 += ms;
    });

    // If cache absorbs traffic, effective p95 blends fast cache hits with origin misses
    const cacheUsed = inRps.cache > 0;
    const effectiveP95 = cacheUsed
      ? Math.round((cacheHitPct / 100) * 14 + (1 - cacheHitPct / 100) * totalP95)
      : Math.round(totalP95);

    const droppedRps = Math.max(0, Math.round(inRps.limiter - outRps.limiter));

    return { inRps, outRps, nodeMetrics, effectiveP95, bottlenecks, droppedRps };
  }, [edges, trafficRps, cacheHitPct, limiterCap]);

  const hydratedNodes: Node<PipeNodeData>[] = useMemo(
    () =>
      rawNodes.map((rn) => {
        const spec = INITIAL_NODES.find((n) => n.id === rn.id)!;
        const m = sim.nodeMetrics[rn.id];
        return {
          ...rn,
          data: {
            label: spec.label,
            kind: spec.kind,
            baseMs: spec.baseMs,
            capacityRps: spec.id === 'limiter' ? limiterCap : spec.capacityRps,
            inRps: sim.inRps[rn.id] || 0,
            outRps: sim.outRps[rn.id] || 0,
            nodeMs: m?.ms || 0,
            overloaded: Boolean(m?.overloaded),
            paramLabel:
              spec.id === 'client'
                ? 'Traffic Load'
                : spec.id === 'cache'
                  ? 'Cache Hit Rate'
                  : spec.id === 'limiter'
                    ? 'Throttle Cap'
                    : undefined,
            paramVal:
              spec.id === 'client'
                ? trafficRps
                : spec.id === 'cache'
                  ? cacheHitPct
                  : spec.id === 'limiter'
                    ? limiterCap
                    : undefined,
            paramMin: spec.id === 'client' ? 100 : spec.id === 'cache' ? 0 : 80,
            paramMax: spec.id === 'client' ? 900 : spec.id === 'cache' ? 95 : 500,
            paramUnit: spec.id === 'cache' ? '%' : ' rps',
            onParamChange:
              spec.id === 'client'
                ? setTrafficRps
                : spec.id === 'cache'
                  ? setCacheHitPct
                  : spec.id === 'limiter'
                    ? setLimiterCap
                    : undefined,
          },
        };
      }),
    [rawNodes, sim, trafficRps, cacheHitPct, limiterCap]
  );

  const styledEdges: Edge[] = useMemo(
    () =>
      edges.map((e) => {
        const flow = sim.outRps[e.source] || 0;
        const hot = Boolean(sim.nodeMetrics[e.target]?.overloaded);
        return {
          ...e,
          animated: flow > 0,
          label: `${Math.round(flow)} rps`,
          style: {
            stroke: hot ? 'var(--red)' : flow > 0 ? 'var(--blue)' : 'var(--hair-strong)',
            strokeWidth: Math.min(4, Math.max(1.5, flow / 180)),
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: hot ? 'var(--red)' : flow > 0 ? 'var(--blue)' : 'var(--hair-strong)',
          },
        };
      }),
    [edges, sim]
  );

  const onConnect = useCallback(
    (conn: Connection) => {
      if (conn.source === conn.target) return;
      setEdges((eds) => addEdge({ ...conn, animated: true }, eds));
    },
    [setEdges]
  );

  const onEdgeClick = useCallback(
    (_: unknown, edge: Edge) => {
      setEdges((eds) => eds.filter((item) => item.id !== edge.id));
    },
    [setEdges]
  );

  const loadPreset = (id: PresetId) => {
    setPreset(id);
    setEdges(PRESET_EDGES[id]);
  };

  return (
    <div className="my-6 flex flex-col border" style={{ borderColor: 'var(--hair-strong)', background: 'var(--bg)' }}>
      {/* Top Bar */}
      <div
        className="font-mono-arch flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2 text-[11px]"
        style={{ borderColor: 'var(--hair)', background: 'var(--bg-elev)' }}
      >
        <span className="font-bold" style={{ color: 'var(--blue)' }}>
          REWIREABLE PIPELINE // DRAG HANDLES TO CONNECT · CLICK EDGE TO CUT
        </span>
        <div className="flex flex-wrap gap-1.5">
          {([
            ['direct', 'Direct Origin'],
            ['cached', '+ Edge Cache'],
            ['resilient', 'Cache + Limiter'],
          ] as [PresetId, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => loadPreset(id)}
              aria-pressed={preset === id}
              className="cursor-pointer border px-2 py-0.5 text-[10px] uppercase"
              style={{
                borderColor: preset === id ? 'var(--ink)' : 'var(--hair-strong)',
                background: preset === id ? 'var(--ink)' : 'var(--bg)',
                color: preset === id ? 'var(--bg)' : 'var(--ink)',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Telemetry Strip */}
      <div
        className="font-mono-arch grid grid-cols-2 gap-3 border-b px-4 py-2.5 text-xs sm:grid-cols-4"
        style={{ borderColor: 'var(--hair)', background: 'var(--bg)' }}
      >
        <div>
          <div className="text-[10px]" style={{ color: 'var(--mute)' }}>EFFECTIVE P95</div>
          <div className="font-display text-xl font-bold" style={{ color: sim.effectiveP95 > 160 ? 'var(--red)' : 'var(--blue)' }}>
            {sim.effectiveP95} ms
          </div>
        </div>
        <div>
          <div className="text-[10px]" style={{ color: 'var(--mute)' }}>ORIGIN DB LOAD</div>
          <div className="font-display text-xl font-bold" style={{ color: sim.nodeMetrics.db?.overloaded ? 'var(--red)' : 'var(--ink)' }}>
            {Math.round(sim.inRps.db)} rps
          </div>
        </div>
        <div>
          <div className="text-[10px]" style={{ color: 'var(--mute)' }}>SHED BY LIMITER</div>
          <div className="font-display text-xl font-bold" style={{ color: 'var(--ochre)' }}>
            {sim.droppedRps} rps
          </div>
        </div>
        <div>
          <div className="text-[10px]" style={{ color: 'var(--mute)' }}>HEALTH</div>
          <div className="font-display text-xl font-bold" style={{ color: sim.bottlenecks > 0 ? 'var(--red)' : 'var(--blue)' }}>
            {sim.bottlenecks > 0 ? `${sim.bottlenecks} SATURATED` : 'NOMINAL'}
          </div>
        </div>
      </div>

      {/* Interactive Rewireable Canvas */}
      <div className="atelier-flow" style={{ height: 420, border: 0 }}>
        <ReactFlow
          nodes={hydratedNodes}
          edges={styledEdges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onEdgeClick={onEdgeClick}
          fitView
          fitViewOptions={{ padding: 0.16 }}
          proOptions={{ hideAttribution: true }}
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="var(--hair-strong)" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
    </div>
  );
}

export default function DataflowWorkbench() {
  return (
    <ReactFlowProvider>
      <WorkbenchInner />
    </ReactFlowProvider>
  );
}
