import { useEffect } from 'react';
import { useNodesState, useEdgesState } from '@xyflow/react';
import { nanoid } from 'nanoid';

export function useNodeEditor({ storageKey = 'beken_game_nodes', onChange }) {
    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);

    // Cargar desde localStorage
    useEffect(() => {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
            const { nodes: savedNodes, edges: savedEdges } = JSON.parse(saved);
            setNodes(savedNodes || []);
            setEdges(savedEdges || []);
        }
    }, [storageKey]);

    // Guardar automáticamente en localStorage
    useEffect(() => {
        const data = JSON.stringify({ nodes, edges });
        localStorage.setItem(storageKey, data);
        if (onChange) onChange({ nodes, edges });
    }, [nodes, edges]);

    // Agregar nuevo nodo
    const addNode = (type, position, data = {}) => {
        const id = nanoid();
        const newNode = { id, type, position, data };
        setNodes((nds) => [...nds, newNode]);
    };

    return {
        nodes,
        edges,
        onNodesChange,
        onEdgesChange,
        addNode,
    };
}
