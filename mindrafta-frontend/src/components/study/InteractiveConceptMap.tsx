import React, { useState, useRef, useEffect, useCallback } from 'react';
import './InteractiveConceptMap.css';

interface ConceptNode {
    id: string;
    label: string;
    type: 'definition' | 'example' | 'process' | 'relationship' | 'fact';
    description?: string;
    children?: ConceptNode[];
}

interface ConceptMapData {
    root: ConceptNode;
}

interface PositionedNode extends ConceptNode {
    x: number;
    y: number;
    parentId?: string;
    angle?: number;
    level: number;
}

interface Props {
    mapData: ConceptMapData;
    onClose?: () => void;
}

// Color mapping for node types
const TYPE_COLORS: Record<string, string> = {
    definition: '#6c5ce7',
    example: '#00b894',
    process: '#fdcb6e',
    relationship: '#e17055',
    fact: '#74b9ff'
};

const InteractiveConceptMap: React.FC<Props> = ({ mapData, onClose }) => {
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [hoveredNode, setHoveredNode] = useState<PositionedNode | null>(null);
    const [selectedNode, setSelectedNode] = useState<string | null>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    const centerX = 400;
    const centerY = 300;

    // Calculate positions for nodes using radial layout
    const calculatePositions = useCallback((node: ConceptNode, level = 0, angle = 0, parentX = centerX, parentY = centerY): PositionedNode[] => {
        const nodes: PositionedNode[] = [];
        const radius = 120 + (level * 100);

        const x = level === 0 ? centerX : parentX + Math.cos(angle) * radius;
        const y = level === 0 ? centerY : parentY + Math.sin(angle) * radius;

        nodes.push({
            ...node,
            x,
            y,
            level,
            angle,
            parentId: level === 0 ? undefined : 'parent'
        });

        if (node.children && node.children.length > 0) {
            const childCount = node.children.length;
            const angleSpread = level === 0 ? Math.PI * 2 : Math.PI * 0.8;
            const startAngle = level === 0 ? 0 : angle - angleSpread / 2;

            node.children.forEach((child, index) => {
                const childAngle = startAngle + (angleSpread / (childCount - 1 || 1)) * index;
                const childNodes = calculatePositions(child, level + 1, childAngle, x, y);
                nodes.push(...childNodes);
            });
        }

        return nodes;
    }, []);

    // Early return if no valid data
    if (!mapData?.root) {
        return (
            <div className="concept-map-container">
                <div className="concept-map-header">
                    <h2>🧠 Concept Map</h2>
                    {onClose && <button onClick={onClose} className="close-btn">✕</button>}
                </div>
                <p style={{ color: '#fff', textAlign: 'center', padding: '2rem' }}>
                    No concept map data available. Please try again.
                </p>
            </div>
        );
    }

    const positionedNodes = calculatePositions(mapData.root);

    // Create connections between nodes
    const createConnections = (): { from: PositionedNode; to: PositionedNode }[] => {
        const connections: { from: PositionedNode; to: PositionedNode }[] = [];

        const traverse = (node: ConceptNode, parentPos?: PositionedNode) => {
            const currentPos = positionedNodes.find(n => n.id === node.id);
            if (parentPos && currentPos) {
                connections.push({ from: parentPos, to: currentPos });
            }
            if (node.children) {
                node.children.forEach(child => traverse(child, currentPos));
            }
        };

        traverse(mapData.root);
        return connections;
    };

    const connections = createConnections();

    // Handle mouse wheel zoom
    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        setZoom(prev => Math.min(Math.max(prev + delta, 0.5), 2));
    };

    // Handle pan
    const handleMouseDown = (e: React.MouseEvent) => {
        if (e.target === svgRef.current) {
            setIsDragging(true);
            setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (isDragging) {
            setPan({
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y
            });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    // Get node radius based on level
    const getNodeRadius = (level: number) => level === 0 ? 50 : 35;

    return (
        <div className="concept-map-container">
            <div className="concept-map-header">
                <h2>🧠 Concept Map</h2>
                <div className="map-controls">
                    <button onClick={() => setZoom(prev => Math.min(prev + 0.1, 2))} className="zoom-btn">+</button>
                    <span>{Math.round(zoom * 100)}%</span>
                    <button onClick={() => setZoom(prev => Math.max(prev - 0.1, 0.5))} className="zoom-btn">−</button>
                    <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="reset-btn">Reset</button>
                    {onClose && <button onClick={onClose} className="close-btn">✕</button>}
                </div>
            </div>

            <div className="map-legend">
                {Object.entries(TYPE_COLORS).map(([type, color]) => (
                    <span key={type} className="legend-item">
                        <span className="legend-dot" style={{ background: color }}></span>
                        {type}
                    </span>
                ))}
            </div>

            <div className="svg-wrapper">
                <svg
                    ref={svgRef}
                    width="100%"
                    height="500"
                    viewBox="0 0 800 600"
                    onWheel={handleWheel}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                >
                    <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                        {/* Draw connections */}
                        {connections.map((conn, i) => (
                            <line
                                key={`conn-${i}`}
                                x1={conn.from.x}
                                y1={conn.from.y}
                                x2={conn.to.x}
                                y2={conn.to.y}
                                stroke={TYPE_COLORS[conn.to.type] || '#ccc'}
                                strokeWidth="2"
                                opacity="0.6"
                                className="connection-line"
                            />
                        ))}

                        {/* Draw nodes */}
                        {positionedNodes.map(node => {
                            const radius = getNodeRadius(node.level);
                            const isHovered = hoveredNode?.id === node.id;
                            const isSelected = selectedNode === node.id;

                            return (
                                <g
                                    key={node.id}
                                    transform={`translate(${node.x}, ${node.y})`}
                                    onMouseEnter={() => setHoveredNode(node)}
                                    onMouseLeave={() => setHoveredNode(null)}
                                    onClick={() => setSelectedNode(node.id === selectedNode ? null : node.id)}
                                    style={{ cursor: 'pointer' }}
                                    className="concept-node"
                                >
                                    {/* Node circle */}
                                    <circle
                                        r={radius + (isHovered || isSelected ? 5 : 0)}
                                        fill={TYPE_COLORS[node.type] || '#888'}
                                        opacity={isHovered || isSelected ? 1 : 0.85}
                                        stroke={isSelected ? '#fff' : 'transparent'}
                                        strokeWidth="3"
                                        className={`node-circle ${isHovered ? 'hovered' : ''}`}
                                    />

                                    {/* Node label */}
                                    <text
                                        textAnchor="middle"
                                        dy="0.3em"
                                        fill="white"
                                        fontSize={node.level === 0 ? '12' : '10'}
                                        fontWeight="600"
                                        className="node-label"
                                    >
                                        {node.label.length > 12 ? node.label.substring(0, 10) + '...' : node.label}
                                    </text>
                                </g>
                            );
                        })}
                    </g>
                </svg>

                {/* Tooltip */}
                {hoveredNode && (
                    <div
                        className="node-tooltip"
                        style={{
                            left: (hoveredNode.x * zoom + pan.x) + 50,
                            top: (hoveredNode.y * zoom + pan.y) - 20
                        }}
                    >
                        <div className="tooltip-type" style={{ color: TYPE_COLORS[hoveredNode.type] }}>
                            {hoveredNode.type.toUpperCase()}
                        </div>
                        <div className="tooltip-label">{hoveredNode.label}</div>
                        <div className="tooltip-desc">{hoveredNode.description || 'No description'}</div>
                    </div>
                )}
            </div>

            {/* Selected node detail panel */}
            {selectedNode && (
                <div className="node-detail-panel">
                    {(() => {
                        const node = positionedNodes.find(n => n.id === selectedNode);
                        if (!node) return null;
                        return (
                            <>
                                <div className="detail-header" style={{ borderColor: TYPE_COLORS[node.type] }}>
                                    <span className="detail-type" style={{ background: TYPE_COLORS[node.type] }}>{node.type}</span>
                                    <span className="detail-title">{node.label}</span>
                                </div>
                                <p className="detail-desc">{node.description || 'No additional description available.'}</p>
                            </>
                        );
                    })()}
                </div>
            )}
        </div>
    );
};

export default InteractiveConceptMap;
