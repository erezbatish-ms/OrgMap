'use client';

import { useCallback, useEffect, useMemo, memo } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  BackgroundVariant,
  Panel,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  type Node,
  type Edge,
} from 'reactflow';
import 'reactflow/dist/style.css';
import dagre from 'dagre';

import PersonNode from './PersonNode';
import type { PersonNodeData } from './PersonNode';
import DepartmentGroup from './DepartmentGroup';
import Toolbar from './Toolbar';
import type { OrgChartNode } from '@/lib/api';
import { useOrgChartStore } from '@/stores/orgChartStore';

const NODE_WIDTH = 280;
const NODE_HEIGHT = 140;

const nodeTypes = {
  person: PersonNode,
  departmentGroup: DepartmentGroup,
};

/** Recursively count all employees in the tree */
export function countEmployees(root: OrgChartNode): number {
  let count = 1;
  for (const child of root.children) {
    count += countEmployees(child);
  }
  return count;
}

/** Flatten the OrgChartNode tree into React Flow nodes and edges */
function flattenOrgChart(root: OrgChartNode) {
  const nodes: Node<PersonNodeData>[] = [];
  const edges: Edge[] = [];

  function traverse(node: OrgChartNode, parentId?: string) {
    const emp = node.employee;

    nodes.push({
      id: emp.id,
      type: 'person',
      data: { employee: emp, confidence: node.confidence_score },
      position: { x: 0, y: 0 },
    });

    if (parentId) {
      const isLowConfidence = node.confidence_score < 0.5;
      const isDotted = node.relationship_type === 'dotted_line';

      edges.push({
        id: `e-${parentId}-${emp.id}`,
        source: parentId,
        target: emp.id,
        style: {
          stroke: isLowConfidence
            ? '#f59e0b'
            : isDotted
              ? '#6b7280'
              : '#64748b',
          strokeWidth: isDotted ? 1.5 : 2,
          strokeDasharray:
            isDotted || isLowConfidence ? '6 3' : undefined,
        },
        animated: isLowConfidence,
      });
    }

    for (const child of node.children) {
      traverse(child, emp.id);
    }
  }

  traverse(root);
  return { nodes, edges };
}

/** Apply dagre layout to position nodes in a top-to-bottom hierarchy */
function getLayoutedElements(
  nodes: Node[],
  edges: Edge[]
): { nodes: Node[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'TB', nodesep: 60, ranksep: 100 });

  for (const node of nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }

  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }

  dagre.layout(g);

  const layoutedNodes = nodes.map((node) => {
    const pos = g.node(node.id);
    return {
      ...node,
      position: {
        x: pos.x - NODE_WIDTH / 2,
        y: pos.y - NODE_HEIGHT / 2,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
}

// ─── Inner component (needs ReactFlowProvider context) ──────────────────────

interface OrgChartCanvasInnerProps {
  orgChart: OrgChartNode;
  companyName: string;
  employeeCount: number;
  onRefresh: () => void;
  isRefreshing: boolean;
}

function OrgChartCanvasInner({
  orgChart,
  companyName,
  employeeCount,
  onRefresh,
  isRefreshing,
}: OrgChartCanvasInnerProps) {
  const { fitView } = useReactFlow();
  const setSelectedEmployee = useOrgChartStore((s) => s.setSelectedEmployee);

  // Compute initial layout
  const initialLayout = useMemo(() => {
    const { nodes, edges } = flattenOrgChart(orgChart);
    return getLayoutedElements(nodes, edges);
  }, [orgChart]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialLayout.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialLayout.edges);

  // Re-layout when orgChart data changes
  useEffect(() => {
    const { nodes: flat, edges: flatEdges } = flattenOrgChart(orgChart);
    const { nodes: ln, edges: le } = getLayoutedElements(flat, flatEdges);
    setNodes(ln);
    setEdges(le);

    const timer = setTimeout(() => {
      fitView({ padding: 0.2, duration: 300 });
    }, 50);
    return () => clearTimeout(timer);
  }, [orgChart, setNodes, setEdges, fitView]);

  const onNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      if (node.type === 'person' && node.data?.employee) {
        setSelectedEmployee(node.data.employee);
      }
    },
    [setSelectedEmployee]
  );

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={onNodeClick}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.2 }}
      minZoom={0.1}
      maxZoom={2}
      proOptions={{ hideAttribution: true }}
      className="bg-background"
    >
      <Panel position="top-center" className="!m-2">
        <Toolbar
          companyName={companyName}
          employeeCount={employeeCount}
          onRefresh={onRefresh}
          isRefreshing={isRefreshing}
        />
      </Panel>
      <Controls className="!bg-card !border-border !shadow-md [&>button]:!bg-card [&>button]:!border-border [&>button]:!text-foreground" />
      <MiniMap
        className="!bg-card !border-border"
        nodeColor="#64748b"
        maskColor="rgba(0, 0, 0, 0.2)"
      />
      <Background
        variant={BackgroundVariant.Dots}
        gap={20}
        size={1}
        color="#334155"
      />
    </ReactFlow>
  );
}

// ─── Outer wrapper (provides ReactFlowProvider) ─────────────────────────────

interface OrgChartCanvasProps {
  orgChart: OrgChartNode;
  companyName: string;
  employeeCount: number;
  onRefresh: () => void;
  isRefreshing: boolean;
}

function OrgChartCanvas({
  orgChart,
  companyName,
  employeeCount,
  onRefresh,
  isRefreshing,
}: OrgChartCanvasProps) {
  return (
    <ReactFlowProvider>
      <OrgChartCanvasInner
        orgChart={orgChart}
        companyName={companyName}
        employeeCount={employeeCount}
        onRefresh={onRefresh}
        isRefreshing={isRefreshing}
      />
    </ReactFlowProvider>
  );
}

export default memo(OrgChartCanvas);
