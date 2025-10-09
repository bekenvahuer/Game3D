import React from 'react';
import ReactFlow, { Background, Controls, MiniMap } from '@xyflow/react';
import { useNodeEditor } from '../hooks/useNodeEditor.js';
import '@xyflow/react/dist/style.css';

export default function ConstructorView() {
    const {
        nodes,
        edges,
        onNodesChange,
        onEdgesChange,
        addNode,
    } = useNodeEditor({
        storageKey: 'beken_game_nodes',
        onChange: (flow) => console.log('🧩 Nodos actualizados:', flow),
    });

    const handleAddBackgroundNode = () => {
        addNode('background', { x: 200, y: 100 }, { color: '#ff6600' });
    };

    return (
        <div style={{ width: '100%', height: '100vh', background: '#1e1e1e' }}>
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                fitView
            >
                <MiniMap />
                <Controls />
                <Background variant="dots" gap={12} size={1} />
            </ReactFlow>

            {/* Botones flotantes */}
            <div style={{
                position: 'absolute',
                bottom: '20px',
                right: '20px',
                display: 'flex',
                gap: '10px'
            }}>
                <button
                    onClick={handleAddBackgroundNode}
                    style={{
                        padding: '10px 16px',
                        background: '#ff6600',
                        color: 'white',
                        borderRadius: '10px',
                        border: 'none',
                        cursor: 'pointer'
                    }}
                >
                    + Nodo Fondo
                </button>
                <button
                    onClick={() => console.log(JSON.parse(localStorage.getItem('beken_game_nodes')))}
                    style={{
                        padding: '10px 16px',
                        background: '#2b6cb0',
                        color: 'white',
                        borderRadius: '10px',
                        border: 'none',
                        cursor: 'pointer'
                    }}
                >
                    📦 Ver JSON
                </button>
            </div>
        </div>
    );
}
