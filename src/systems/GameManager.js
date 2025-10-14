import * as THREE from 'three';
import { Game } from '../game/Game.js';
import { AssetLoader } from '../utils/AssetLoader.js';
import { CameraController } from './CameraController.js';

export class GameManager {
    constructor() {
        this.initializeProperties();
        this.setupGlobalReferences();
    }

    initializeProperties() {
        // Configuración base
        this.config = {
            shadows: true,
            lights: {
                ambient: { color: 0x404040, intensity: 1.0 },
                directional: { color: 0xfff4e6, intensity: 2.0, position: [15, 20, 10] },
                hemisphere: { skyColor: 0x87CEEB, groundColor: 0x8B4513, intensity: 2.0 },
                fill: { color: 0x4cc9f0, intensity: 0.3, position: [-10, 10, -5] }
            },
            camera: {
                fov: 50, near: 0.1, far: 1000,
                position: [-3.10, 9, 0.05], target: [10, 9, 9]
            }
        };

        this.wheelConfig = {
            rotationSpeed: 1.0,
            wheelRadius: 4,
            wheelHeight: 4
        };

        this.playerConfig = {
            speed: 5.0,
            baseHeight: 2.7,
            movementRange: 0.75
        };

        // Estado del juego
        this.game = null;
        this.assetLoader = new AssetLoader();
        this.cameraController = null;
        this.playerMesh = null;
        this.wheelMesh = null;
        this.wheelModel = null;
        this.gameplayWindow = null;

        // Animación
        this.wheelRotationSpeed = 0;
        this.lastTime = 0;
        this.clock = new THREE.Clock();
        this.sceneReady = false;
    }

    setupGlobalReferences() {
        window.gameplayManager = this;
        window.gameManager = this;
    }

    async initialize() {
        try {
            console.log('🚀 Iniciando GameConstruct...');

            await this.loadConfigFromLocalStorage();
            await this.initializeGame();
            await this.loadAssets();
            this.createScene();
            this.setupCameraController();
            this.createUI();
            this.startGameSystems();

            console.log('✅ GameConstruct listo!');

        } catch (error) {
            console.error('❌ Error en GameManager.initialize:', error);
            this.hideLoadingScreen();
            throw error;
        }
    }

    async loadConfigFromLocalStorage() {
        try {
            const storedConfig = localStorage.getItem('gameplayConfig');
            if (storedConfig) {
                const gameplayConfig = JSON.parse(storedConfig);
                console.log('⚙️ Configuración cargada desde localStorage:', gameplayConfig);

                // Combinar configuraciones
                Object.assign(this.config, {
                    wheel: gameplayConfig.wheel || { rotationSpeed: 0 },
                    environment: gameplayConfig.environment || {}
                });

                if (gameplayConfig.wheel?.rotationSpeed !== undefined) {
                    this.wheelConfig.rotationSpeed = gameplayConfig.wheel.rotationSpeed;
                    this.wheelRotationSpeed = gameplayConfig.wheel.rotationSpeed;
                }
            }
        } catch (e) {
            console.warn('⚠️ No se pudo cargar gameplayConfig:', e);
        }
    }

    async initializeGame() {
        this.game = new Game(this.config);
        await this.game.init();
    }

    async loadAssets() {
        await this.loadHamsterWheelModel();
    }

    createScene() {
        if (this.wheelModel) {
            this.setupGLTFWheel();
        } else {
            this.createProceduralWheel();
        }

        this.createPlayer();
        this.sceneReady = true;
        console.log('🎬 Escena de prueba creada');
    }

    setupCameraController() {
        this.cameraController = new CameraController(this);
        this.cameraController.initialize();
    }

    createUI() {
        this.createTopButtons();
        this.createControlInterface();
        this.hideLoadingScreen();
    }

    startGameSystems() {
        window.addEventListener('resize', () => this.game.onWindowResize());
        this.startGameLoop();
        this.setupGlobalFunctions();
    }

    // 🔥 BOTONES PRINCIPALES
    createTopButtons() {
        const buttons = [
            { id: 'new-window-btn', text: '🎮 Abrir Vista Gameplay', action: () => this.openGameplayWindow(), gradient: 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)' },
            { id: 'constructor-btn', text: '🎛️ Abrir Constructor', action: () => this.openConstructorView(), gradient: 'linear-gradient(45deg, #ff6a00 0%, #ee0979 100%)' },
            { id: 'card-editor-btn', text: '🃏 Abrir Editor Cartas', action: () => this.openCardEditorView(), gradient: 'linear-gradient(45deg, #00b09b 0%, #96c93d 100%)' }
        ];

        buttons.forEach(({ id, text, action, gradient }) => {
            const button = document.createElement('button');
            button.id = id;
            button.innerHTML = text;
            button.style.background = gradient;
            button.addEventListener('click', action);
            document.querySelector('#top-button-container').appendChild(button);
        });
    }

    // 🔥 VISTAS ESPECIALES
    openConstructorView() {
        this.hideGameElements();
        this.showConstructorUI();
        document.title = 'Constructor de Nodos - GameConstruct';
    }

    openCardEditorView() {
        this.hideGameElements();
        this.showCardEditorUI();
        document.title = 'Editor de Cartas - GameConstruct';
    }

    closeSpecialViews() {
        this.hideAllSpecialViews();
        this.showGameElements();
        document.title = 'Three.js Game';
    }

    hideGameElements() {
        ['game-container', 'side-panel', 'top-button-container'].forEach(id => {
            const element = document.getElementById(id);
            if (element) element.style.display = 'none';
        });

        if (this.game?.renderer) {
            this.game.renderer.domElement.style.display = 'none';
        }
    }

    showGameElements() {
        ['game-container', 'side-panel', 'top-button-container'].forEach(id => {
            const element = document.getElementById(id);
            if (element) element.style.display = 'block';
        });

        if (this.game?.renderer) {
            this.game.renderer.domElement.style.display = 'block';
        }
    }

    hideAllSpecialViews() {
        ['constructor-ui', 'card-editor-ui'].forEach(id => {
            const element = document.getElementById(id);
            if (element) element.style.display = 'none';
        });
    }

    // 🔥 CONSTRUCTOR CON REACT FLOW
    showConstructorUI() {
        let constructorUI = document.getElementById('constructor-ui');
        if (!constructorUI) {
            constructorUI = this.createConstructorUI();
        }
        constructorUI.style.display = 'block';
        this.initializeReactFlow();
    }

    createConstructorUI() {
        const div = document.createElement('div');
        div.id = 'constructor-ui';
        div.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: #202020;
            z-index: 10000;
            display: none;
            font-family: Arial, sans-serif;
        `;

        div.innerHTML = this.getConstructorHTML();
        document.body.appendChild(div);

        this.setupConstructorEventListeners();
        return div;
    }

    getConstructorHTML() {
        return `
            <style>
                ${this.getConstructorStyles()}
            </style>
            <div class="constructor-container">
                <div class="constructor-header">
                    <h1 class="constructor-title">🎛️ Constructor de Nodos</h1>
                    <button id="close-constructor-btn" class="back-button">← Volver al Juego</button>
                </div>
                
                <div class="constructor-content">
                    <div class="constructor-toolbar">
                        <h3>🧰 Herramientas</h3>
                        <div class="add-buttons">
                            <button class="add-button" onclick="window.flowManager?.addSetBackgroundNode()">
                                🔧 Acción Cambiar Fondo
                            </button>
                            <button class="add-button color-value" onclick="window.flowManager?.addColorValueNode()">
                                🎨 Valor Color HEX
                            </button>
                            <button class="add-button" onclick="window.flowManager?.addWheelSpeedActionNode()">
                                🎡 Acción Velocidad Rueda
                            </button>
                            <button class="add-button color-value" onclick="window.flowManager?.addWheelSpeedValueNode()">
                                ⚙️ Valor Velocidad
                            </button>
                        </div>
                    </div>
                    
                    <div class="constructor-workspace">
                        <div id="constructor-root"></div>
                    </div>
                </div>
            </div>
        `;
    }

    getConstructorStyles() {
        return `
            .constructor-container { width: 100%; height: 100%; display: flex; flex-direction: column; }
            .constructor-header { background: #2d3748; padding: 15px 20px; border-bottom: 2px solid #4a5568; display: flex; justify-content: space-between; align-items: center; color: white; }
            .constructor-title { margin: 0; color: #63b3ed; display: flex; align-items: center; gap: 10px; }
            .constructor-content { flex: 1; display: flex; }
            .constructor-toolbar { width: 250px; background: #1a202c; padding: 20px; border-right: 1px solid #4a5568; }
            .constructor-workspace { flex: 1; background: #2d3748; position: relative; }
            .back-button { background: #e53e3e; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-weight: bold; }
            .add-buttons { display: flex; flex-direction: column; gap: 10px; margin-top: 20px; }
            .add-button { padding: 12px; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: bold; transition: all 0.3s ease; }
            .add-button { background: #4299e1; }
            .add-button.color-value { background: #38a169; }
            .add-button:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.3); }
            
            /* React Flow Styles */
            .react-flow__node { background: #2d3748; border: 2px solid #4a5568; border-radius: 8px; color: white; }
            .set-bg-color-node, .color-value-node { background: #2d3748; border: 2px solid #4a5568; border-radius: 8px; padding: 12px; min-width: 200px; color: white; }
            .set-bg-color-node h3 { margin: 0 0 10px 0; font-size: 14px; color: #63b3ed; }
            .color-value-node h3 { margin: 0 0 8px 0; font-size: 12px; color: #68d391; }
            .color-preview { width: 100%; height: 30px; border-radius: 4px; margin-bottom: 8px; border: 1px solid #4a5568; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: bold; cursor: pointer; }
            .color-input { width: 100%; padding: 6px; border: 1px solid #4a5568; border-radius: 4px; background: #1a202c; color: white; font-size: 12px; }
            .code-snippet { background: #1a202c; padding: 8px; border-radius: 4px; font-family: monospace; font-size: 12px; color: #cbd5e0; margin: 8px 0; border: 1px solid #4a5568; }
            .react-flow__handle { width: 8px; height: 8px; background: #4299e1; border: 2px solid white; }
        `;
    }

    setupConstructorEventListeners() {
        setTimeout(() => {
            const closeBtn = document.getElementById('close-constructor-btn');
            if (closeBtn) {
                closeBtn.addEventListener('click', () => this.closeSpecialViews());
            }
        }, 100);
    }

    // 🔥 REACT FLOW INTEGRATION
    initializeReactFlow() {
        if (window.React && window.ReactFlow) {
            this.createFlowApp();
            return;
        }

        this.loadReactFlowDependencies();
    }

    loadReactFlowDependencies() {
        const scripts = [
            'https://esm.sh/react@18',
            'https://esm.sh/react-dom@18/client',
            'https://esm.sh/reactflow'
        ];

        scripts.forEach(src => {
            const script = document.createElement('script');
            script.src = src;
            script.type = 'module';
            document.head.appendChild(script);
        });

        // Esperar a que cargue React Flow
        const checkReady = setInterval(() => {
            if (window.React && window.ReactFlow) {
                clearInterval(checkReady);
                setTimeout(() => this.createFlowApp(), 100);
            }
        }, 100);
    }

    createFlowApp() {
        const flowScript = document.createElement('script');
        flowScript.type = 'module';
        flowScript.textContent = this.getReactFlowScript();
        document.head.appendChild(flowScript);
    }

    getReactFlowScript() {
        return `
            import React from "https://esm.sh/react";
            import ReactDOM from "https://esm.sh/react-dom/client";
            import ReactFlow, { addEdge, Background, Handle, Position, useNodesState, useEdgesState } from "https://esm.sh/reactflow";

            ${this.getNodeComponents()}
            ${this.getFlowAppScript()}
        `;
    }

    getNodeComponents() {
        return `
            // 🔧 Nodo ACCIÓN: Cambiar Fondo
            const SetBackgroundColorNode = ({ data, id }) => {
                return React.createElement(
                    'div',
                    { className: 'set-bg-color-node' },
                    [
                        React.createElement(Handle, {
                            key: 'target',
                            type: 'target',
                            position: Position.Top,
                            id: 'color-input'
                        }),
                        React.createElement('h3', { key: 'title' }, '🎨 Cambiar Fondo'),
                        React.createElement('div', {
                            key: 'preview',
                            className: 'color-preview',
                            style: {
                                backgroundColor: data.currentColor !== 'Ninguno' ? data.currentColor : '#4a5568'
                            }
                        }, data.currentColor !== 'Ninguno' ? data.currentColor : 'Conectar color'),
                        React.createElement('div', {
                            key: 'code',
                            className: 'code-snippet'
                        }, \\\`sceneManager.setBackgroundColor('\\\${data.currentColor !== 'Ninguno' ? data.currentColor : ''}')\\\`),
                        React.createElement('div', {
                            key: 'status',
                            style: {
                                fontSize: '10px',
                                color: data.currentColor !== 'Ninguno' ? '#68d391' : '#e53e3e',
                                textAlign: 'center',
                                marginTop: '5px'
                            }
                        }, data.currentColor !== 'Ninguno' ? '✅ Listo para ejecutar' : '⏳ Esperando color'),
                        React.createElement(Handle, {
                            key: 'source',
                            type: 'source',
                            position: Position.Bottom,
                            id: 'execute'
                        })
                    ]
                );
            };

            // 🎨 Nodo VALOR: Color hexadecimal
            const ColorValueNode = ({ data, id }) => {
                const [color, setColor] = React.useState(data.color || '#ff6600');
                const [hexColor, setHexColor] = React.useState(data.color || '#ff6600');

                React.useEffect(() => {
                    if (data.color && data.color !== color) {
                        setColor(data.color);
                        setHexColor(data.color);
                    }
                }, [data.color]);

                const handleHexChange = (e) => {
                    const newColor = e.target.value;
                    setHexColor(newColor);
                    if (/^#[0-9A-F]{6}$/i.test(newColor)) {
                        setColor(newColor);
                        if (data.onChange) {
                            data.onChange(id, newColor);
                        }
                    }
                };

                const handleColorChange = (e) => {
                    const newColor = e.target.value;
                    setColor(newColor);
                    setHexColor(newColor);
                    if (data.onChange) {
                        data.onChange(id, newColor);
                    }
                };

                return React.createElement(
                    'div',
                    { className: 'color-value-node' },
                    [
                        React.createElement('h3', { key: 'title' }, '🎨 Color HEX'),
                        React.createElement('div', {
                            key: 'preview',
                            className: 'color-preview',
                            style: { backgroundColor: color },
                            onClick: () => document.getElementById(\\\`color-picker-\\\${id}\\\`).click()
                        }, color),
                        React.createElement('input', {
                            key: 'hex',
                            type: 'text',
                            className: 'color-input',
                            placeholder: '#HEX',
                            value: hexColor,
                            onChange: handleHexChange,
                            maxLength: 7,
                            style: { marginBottom: '8px' }
                        }),
                        React.createElement('input', {
                            key: 'picker',
                            id: \\\`color-picker-\\\${id}\\\`,
                            type: 'color',
                            className: 'color-input',
                            value: color,
                            onChange: handleColorChange,
                            style: {
                                minHeight: '35px',
                                padding: '4px',
                                cursor: 'pointer'
                            }
                        }),
                        React.createElement(Handle, {
                            key: 'source',
                            type: 'source',
                            position: Position.Bottom,
                            id: 'color-output'
                        })
                    ]
                );
            };

            // ⚙️ Nodo ACCIÓN: Aplicar velocidad a la rueda
            const SetWheelSpeedNode = ({ data, id }) => {
                return React.createElement(
                    'div',
                    { className: 'set-bg-color-node' },
                    [
                        React.createElement(Handle, {
                            key: 'target',
                            type: 'target',
                            position: Position.Top,
                            id: 'speed-input'
                        }),
                        React.createElement('h3', { key: 'title' }, '🎡 Aplicar Velocidad Rueda'),
                        React.createElement('div', {
                            key: 'preview',
                            className: 'color-preview',
                            style: { backgroundColor: '#2d3748', height: '30px' }
                        }, \\\`\\\${data.currentSpeed ?? 'Ninguno'} rad/seg\\\`),
                        React.createElement('div', {
                            key: 'code',
                            className: 'code-snippet'
                        }, \\\`wheel.rotationSpeed = \\\${data.currentSpeed ?? 'Ninguno'}\\\`),
                        React.createElement('div', {
                            key: 'status',
                            style: {
                                fontSize: '10px',
                                color: data.currentSpeed ? '#68d391' : '#e53e3e',
                                textAlign: 'center',
                                marginTop: '5px'
                            }
                        }, data.currentSpeed ? '✅ Listo para ejecutar' : '⏳ Esperando velocidad'),
                        React.createElement(Handle, {
                            key: 'source',
                            type: 'source',
                            position: Position.Bottom,
                            id: 'execute'
                        })
                    ]
                );
            };

            // 🎛️ Nodo VALOR: Velocidad de rotación
            const WheelSpeedValueNode = ({ data, id }) => {
                const [speed, setSpeed] = React.useState(data.speed || 1.5);

                const handleChange = (e) => {
                    const newSpeed = parseFloat(e.target.value);
                    setSpeed(newSpeed);
                    if (data.onChange) {
                        data.onChange(id, newSpeed);
                    }
                };

                return React.createElement(
                    'div',
                    { className: 'color-value-node' },
                    [
                        React.createElement('h3', { key: 'title' }, '⚙️ Velocidad Rueda'),
                        React.createElement('input', {
                            key: 'speed',
                            type: 'number',
                            step: 0.1,
                            value: speed,
                            onChange: handleChange,
                            className: 'color-input',
                            style: { textAlign: 'center', marginBottom: '8px' }
                        }),
                        React.createElement('div', {
                            key: 'unit',
                            style: { textAlign: 'center', fontSize: '12px', color: '#a0aec0' }
                        }, 'rad/seg'),
                        React.createElement(Handle, {
                            key: 'source',
                            type: 'source',
                            position: Position.Bottom,
                            id: 'speed-output'
                        })
                    ]
                );
            };
        `;
    }

    getFlowAppScript() {
        return `
            const nodeTypes = {
                setBackgroundColor: SetBackgroundColorNode,
                colorValue: ColorValueNode,
                setWheelSpeed: SetWheelSpeedNode,
                wheelSpeedValue: WheelSpeedValueNode
            };

            // 🔥 FUNCIÓN QUE APLICA EL COLOR INMEDIATAMENTE
            const applyBackgroundColor = (color) => {
                console.log(\\\`🎨 Aplicando color de fondo: \\\${color}\\\`);
                
                const gameContainer = document.querySelector('#game-container') || document.body;
                gameContainer.style.backgroundColor = color;
                
                let config = {};
                try {
                    const stored = localStorage.getItem('gameplayConfig');
                    if (stored) config = JSON.parse(stored);
                } catch (e) {
                    console.warn('No se pudo leer gameplayConfig:', e);
                }

                config.environment = config.environment || {};
                config.environment.backgroundColor = color;
                localStorage.setItem('gameplayConfig', JSON.stringify(config));
                console.log('✅ Color aplicado y guardado:', color);
            };

            const FlowApp = () => {
                const savedNodes = localStorage.getItem("flow-nodes");
                let initialNodes = [];
                try {
                    const rawNodes = savedNodes ? JSON.parse(savedNodes) : [];
                    initialNodes = rawNodes.map((node, index) => {
                        if (!node.type || node.type === "dimensions" || !node.position) {
                            let realType = "default";
                            if (node.id && node.id.includes('set-bg')) realType = "setBackgroundColor";
                            else if (node.id && node.id.includes('color')) realType = "colorValue";
                            else if (node.id && node.id.includes('set-wheel')) realType = "setWheelSpeed";
                            else if (node.id && node.id.includes('wheel-value')) realType = "wheelSpeedValue";

                            let nodeData = node.data || {};
                            if (realType === "setBackgroundColor" && !nodeData.currentColor) nodeData.currentColor = 'Ninguno';
                            else if (realType === "colorValue" && !nodeData.color) nodeData.color = '#ff6600';
                            else if (realType === "setWheelSpeed" && !nodeData.currentSpeed) nodeData.currentSpeed = null;
                            else if (realType === "wheelSpeedValue" && !nodeData.speed) nodeData.speed = 1.5;

                            return {
                                id: node.id || \\\`node-\\\${index}-\\\${Date.now()}\\\`,
                                type: realType,
                                position: node.position || { x: 100 + index * 200, y: 100 },
                                data: nodeData
                            };
                        }
                        return node;
                    });
                } catch { initialNodes = []; }

                const savedEdges = localStorage.getItem("flow-edges");
                let initialEdges = [];
                try { initialEdges = savedEdges ? JSON.parse(savedEdges) : []; } 
                catch { initialEdges = []; }

                const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
                const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

                // 🔥 FUNCIÓN QUE GUARDA COLOR EN gameplayConfig
                const saveColorToGameplayConfig = (color, showAlert = false) => {
                    let config = {};
                    try {
                        const stored = localStorage.getItem('gameplayConfig');
                        if (stored) config = JSON.parse(stored);
                    } catch (e) {
                        console.warn('No se pudo leer gameplayConfig:', e);
                    }

                    config.environment = config.environment || {};
                    config.environment.backgroundColor = color;
                    localStorage.setItem('gameplayConfig', JSON.stringify(config));
                    
                    applyBackgroundColor(color);

                    if (showAlert) {
                        setTimeout(() => {
                            alert(\\\`🎨 Color guardado en gameplayConfig: \\\${color}\\\n\\\\nEl color se ha aplicado inmediatamente.\\\`);
                        }, 100);
                    }
                };

                // 🔥 FUNCIÓN QUE GUARDA VELOCIDAD EN gameplayConfig
                const saveSpeedToGameplayConfig = (speed, showAlert = false) => {
                    let config = {};
                    try {
                        const stored = localStorage.getItem('gameplayConfig');
                        if (stored) config = JSON.parse(stored);
                    } catch (e) {
                        console.warn('No se pudo leer gameplayConfig:', e);
                    }

                    config.wheel = config.wheel || {};
                    config.wheel.rotationSpeed = speed;
                    localStorage.setItem('gameplayConfig', JSON.stringify(config));

                    if (showAlert) {
                        setTimeout(() => {
                            alert(\\\`⚙️ Velocidad guardada en gameplayConfig: \\\${speed} rad/seg\\\n\\\\nEl juego se actualizará al refrescar.\\\`);
                        }, 100);
                    }
                };

                // 🔥 MANEJAR CONEXIONES
                const onConnect = React.useCallback((params) => {
                    setEdges((eds) => addEdge(params, eds));

                    setTimeout(() => {
                        const sourceNode = nodes.find(n => n.id === params.source);
                        const targetNode = nodes.find(n => n.id === params.target);

                        if (sourceNode && targetNode && sourceNode.type === 'colorValue' && targetNode.type === 'setBackgroundColor') {
                            const color = sourceNode.data?.color || '#ff6600';
                            saveColorToGameplayConfig(color);
                            setNodes(nds => nds.map(node => node.id === targetNode.id ? { ...node, data: { ...node.data, currentColor: color } } : node));
                        }
                        else if (sourceNode && targetNode && sourceNode.type === 'wheelSpeedValue' && targetNode.type === 'setWheelSpeed') {
                            const speed = parseFloat(sourceNode.data?.speed || 1.5);
                            saveSpeedToGameplayConfig(speed);
                            setNodes(nds => nds.map(node => node.id === targetNode.id ? { ...node, data: { ...node.data, currentSpeed: speed } } : node));
                        }
                    }, 100);
                }, [setEdges, nodes, setNodes]);

                // 🔥 EFECTOS PARA SINCRONIZAR
                React.useEffect(() => {
                    edges.forEach(edge => {
                        const sourceNode = nodes.find(n => n.id === edge.source);
                        const targetNode = nodes.find(n => n.id === edge.target);

                        if (sourceNode && targetNode && sourceNode.type === 'colorValue' && targetNode.type === 'setBackgroundColor') {
                            saveColorToGameplayConfig(sourceNode.data?.color || '#ff6600');
                        }
                        else if (sourceNode && targetNode && sourceNode.type === 'wheelSpeedValue' && targetNode.type === 'setWheelSpeed') {
                            saveSpeedToGameplayConfig(parseFloat(sourceNode.data?.speed || 1.5));
                        }
                    });
                }, [edges, nodes]);

                // 🔥 MÉTODOS PARA AGREGAR NODOS
                const addSetBackgroundNode = () => {
                    const newNode = {
                        id: \\\`set-bg-\\\${Date.now()}\\\`,
                        type: 'setBackgroundColor',
                        position: { x: Math.random() * 300 + 100, y: Math.random() * 300 + 100 },
                        data: { currentColor: 'Ninguno' }
                    };
                    setNodes((nds) => [...nds, newNode]);
                };

                const addColorValueNode = () => {
                    const newNode = {
                        id: \\\`color-\\\${Date.now()}\\\`,
                        type: 'colorValue',
                        position: { x: Math.random() * 300 + 100, y: Math.random() * 300 + 100 },
                        data: {
                            color: '#ff6600',
                            onChange: (nodeId, newColor) => {
                                setNodes(nds => nds.map(node => node.id === nodeId ? { ...node, data: { ...node.data, color: newColor } } : node));
                                if (edges.some(edge => edge.source === nodeId)) saveColorToGameplayConfig(newColor, true);
                            }
                        }
                    };
                    setNodes((nds) => [...nds, newNode]);
                };

                const addWheelSpeedActionNode = () => {
                    const newNode = {
                        id: \\\`set-wheel-\\\${Date.now()}\\\`,
                        type: 'setWheelSpeed',
                        position: { x: Math.random() * 300 + 100, y: Math.random() * 300 + 100 },
                        data: { currentSpeed: null }
                    };
                    setNodes((nds) => [...nds, newNode]);
                };

                const addWheelSpeedValueNode = () => {
                    const newNode = {
                        id: \\\`wheel-value-\\\${Date.now()}\\\`,
                        type: 'wheelSpeedValue',
                        position: { x: Math.random() * 300 + 100, y: Math.random() * 300 + 100 },
                        data: {
                            speed: 1.5,
                            onChange: (nodeId, newSpeed) => {
                                setNodes(nds => nds.map(node => node.id === nodeId ? { ...node, data: { ...node.data, speed: newSpeed } } : node));
                                if (edges.some(edge => edge.source === nodeId)) saveSpeedToGameplayConfig(newSpeed, true);
                            }
                        }
                    };
                    setNodes((nds) => [...nds, newNode]);
                };

                // 🔥 GUARDAR ESTADO
                React.useEffect(() => {
                    const nodesToSave = nodes.map(node => ({ id: node.id, type: node.type, position: node.position, data: node.data }));
                    localStorage.setItem("flow-nodes", JSON.stringify(nodesToSave));
                }, [nodes]);

                React.useEffect(() => {
                    localStorage.setItem("flow-edges", JSON.stringify(edges));
                }, [edges]);

                // Hacer métodos disponibles globalmente
                window.flowManager = {
                    addSetBackgroundNode,
                    addColorValueNode,
                    addWheelSpeedActionNode,
                    addWheelSpeedValueNode
                };

                return React.createElement(
                    'div',
                    { style: { width: '100%', height: '100%' } },
                    [
                        React.createElement(
                            ReactFlow,
                            {
                                key: 'flow',
                                nodes,
                                edges,
                                nodeTypes,
                                onNodesChange,
                                onEdgesChange,
                                onConnect,
                                fitView: true,
                                children: React.createElement(Background)
                            }
                        )
                    ]
                );
            };

            const root = ReactDOM.createRoot(document.getElementById("constructor-root"));
            root.render(React.createElement(FlowApp));
        `;
    }

    // 🔥 EDITOR DE CARTAS (SIMPLIFICADO)
    showCardEditorUI() {
        let cardEditorUI = document.getElementById('card-editor-ui');
        if (!cardEditorUI) {
            cardEditorUI = this.createCardEditorUI();
        }
        cardEditorUI.style.display = 'block';
    }

    createCardEditorUI() {
        const div = document.createElement('div');
        div.id = 'card-editor-ui';
        div.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: linear-gradient(135deg, #1a2a3a 0%, #2d1b69 100%);
            color: white;
            z-index: 10000;
            display: none;
            padding: 20px;
            font-family: Arial, sans-serif;
            overflow-y: auto;
        `;

        div.innerHTML = `
            <div style="max-width: 1400px; margin: 0 auto;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; border-bottom: 2px solid #00b09b; padding-bottom: 20px;">
                    <h1 style="margin: 0; color: #00b09b;">🃏 Editor de Cartas</h1>
                    <button onclick="window.gameManager.closeSpecialViews()" style="background: #ff4444; color: white; border: none; padding: 12px 24px; border-radius: 8px; cursor: pointer; font-weight: bold;">← Volver al Juego</button>
                </div>
                <div style="text-align: center; padding: 60px 20px;">
                    <div style="font-size: 48px; margin-bottom: 20px;">🃏</div>
                    <h2 style="color: #00b09b;">Editor de Cartas</h2>
                    <p style="font-size: 18px; opacity: 0.8;">Interfaz de editor de cartas en desarrollo</p>
                </div>
            </div>
        `;

        document.body.appendChild(div);
        return div;
    }

    // 🔥 MÉTODOS DE ASSETS Y ESCENA (MANTENIDOS)
    async loadHamsterWheelModel() {
        try {
            console.log('🔄 Cargando modelo de rueda...');
            this.wheelModel = await this.assetLoader.loadGLTF('/assets/models/rueda-hamster.glb',
                (progress) => this.updateLoadingProgress(progress)
            );
            console.log('✅ Modelo de rueda cargado');
        } catch (error) {
            console.error('❌ Error cargando modelo de rueda:', error);
            this.wheelModel = null;
        }
    }

    setupGLTFWheel() {
        this.wheelMesh = this.wheelModel.scene || this.wheelModel;
        if (this.wheelMesh.position) this.wheelMesh.position.set(0, 0, 0);
        if (this.wheelMesh.scale) this.wheelMesh.scale.set(1, 1, 1);

        this.wheelMesh.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = child.receiveShadow = true;
                if (child.material) {
                    child.material.metalness = 0.2;
                    child.material.roughness = 0.8;
                }
            }
        });

        const bbox = new THREE.Box3().setFromObject(this.wheelMesh);
        const size = bbox.getSize(new THREE.Vector3());
        const scale = 8 / Math.max(size.x, size.y, size.z);
        this.wheelMesh.scale.setScalar(scale);
        this.wheelMesh.position.set(0, this.wheelConfig.wheelHeight, 0);
        this.game.addObjectToScene(this.wheelMesh);
    }

    createProceduralWheel() {
        const wheelGroup = new THREE.Group();
        const wheelGeometry = new THREE.TorusGeometry(this.wheelConfig.wheelRadius, 0.2, 16, 32);
        const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513, metalness: 0.2, roughness: 0.8 });

        this.wheelMesh = new THREE.Mesh(wheelGeometry, wheelMaterial);
        this.wheelMesh.castShadow = this.wheelMesh.receiveShadow = true;

        // Rayos
        const spokeGeometry = new THREE.CylinderGeometry(0.05, 0.05, this.wheelConfig.wheelRadius * 2, 8);
        const spokeMaterial = new THREE.MeshStandardMaterial({ color: 0xD2691E });

        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const spoke = new THREE.Mesh(spokeGeometry, spokeMaterial);
            spoke.rotation.z = angle;
            spoke.castShadow = true;
            this.wheelMesh.add(spoke);
        }

        wheelGroup.add(this.wheelMesh);
        wheelGroup.position.y = this.wheelConfig.wheelHeight;
        this.wheelMesh = wheelGroup;
        this.game.addObjectToScene(this.wheelMesh);
    }

    createPlayer() {
        const playerGeometry = new THREE.BoxGeometry(0.3, 1, 0.3);
        const playerMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000, metalness: 0.3, roughness: 0.7 });

        this.playerMesh = new THREE.Mesh(playerGeometry, playerMaterial);
        this.playerMesh.castShadow = this.playerMesh.receiveShadow = true;
        this.playerMesh.name = "Player";
        this.playerMesh.position.set(-1, this.wheelConfig.wheelHeight + this.playerConfig.baseHeight, 0);
        this.game.addObjectToScene(this.playerMesh);
    }

    // 🔥 GAME LOOP (OPTIMIZADO)
    startGameLoop() {
        this.lastTime = 0;
        this.gameLoop = this.gameLoop.bind(this);
        this.gameLoop();
    }

    gameLoop(currentTime = 0) {
        requestAnimationFrame(this.gameLoop);
        const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1);
        this.lastTime = currentTime;
        this.update(deltaTime);
    }

    update(deltaTime) {
        if (this.playerMesh && this.wheelMesh) {
            this.updatePlayerMovement(deltaTime);
            this.updateWheelRotation(deltaTime);
        }
    }

    updatePlayerMovement(deltaTime) {
        if (!this.playerMesh || !this.game.inputManager) return;

        const movement = this.game.inputManager.getMovement();

        // Movimiento Z (frontal/back)
        this.playerMesh.position.z += movement.x * this.playerConfig.speed * deltaTime;
        this.playerMesh.position.z = THREE.MathUtils.clamp(this.playerMesh.position.z, -this.playerConfig.movementRange, this.playerConfig.movementRange);

        // Movimiento Y (vertical)
        this.playerMesh.position.y += movement.y * this.playerConfig.speed * deltaTime;
        const minHeight = this.wheelConfig.wheelHeight + 0.5;
        const maxHeight = this.wheelConfig.wheelHeight + 3.0;
        this.playerMesh.position.y = THREE.MathUtils.clamp(this.playerMesh.position.y, minHeight, maxHeight);

        // Rotación
        if (movement.x !== 0) {
            this.playerMesh.rotation.y = movement.x > 0 ? 0 : Math.PI;
        }
    }

    updateWheelRotation(deltaTime) {
        if (!this.wheelMesh) return;

        // Leer velocidad actualizada
        try {
            const storedConfig = localStorage.getItem('gameplayConfig');
            if (storedConfig) {
                const parsed = JSON.parse(storedConfig);
                if (parsed.wheel?.rotationSpeed !== undefined) {
                    this.wheelConfig.rotationSpeed = parsed.wheel.rotationSpeed;
                    this.wheelRotationSpeed = parsed.wheel.rotationSpeed;
                }
            }
        } catch (err) {
            console.warn('⚠️ Error al leer configuración de rueda:', err);
        }

        // Aplicar rotación
        if (this.wheelRotationSpeed !== 0) {
            this.wheelMesh.rotation.z += this.wheelRotationSpeed * deltaTime;
        }
    }

    // 🔥 MÉTODOS RESTANTES NECESARIOS
    createControlInterface() {
        const controlPanel = document.createElement('div');
        controlPanel.id = 'camera-control-panel';
        controlPanel.style.cssText = `
            position: fixed; top: 90px; right: 20px; background: rgba(0,0,0,0.9); color: white; padding: 15px; border-radius: 10px;
            font-family: Arial, sans-serif; font-size: 12px; z-index: 9999; min-width: 280px; border: 2px solid #6c3cff; backdrop-filter: blur(10px);
        `;

        controlPanel.innerHTML = `
            <h3 style="margin: 0 0 10px 0; color: #6c3cff;">🎯 Control de Cámara</h3>
            <div style="margin-bottom: 8px;"><strong>Controles:</strong><br>• WASD/Flechas: Mover marcador<br>• Espacio: Subir | Shift+Espacio: Bajar<br>• R: Resetear posición<br>• Click + Arrastrar: Mover libremente</div>
            <div style="margin-bottom: 8px;"><button id="toggle-camera-control" style="background: #6c3cff; color: black; border: none; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-weight: bold; width: 100%; margin-bottom: 5px;">🎮 Activar Control de Cámara</button></div>
            <div id="camera-info" style="font-size: 10px; opacity: 0.8; background: rgba(255,255,255,0.1); padding: 5px; border-radius: 3px;">Posición: Calculando...</div>
        `;

        document.body.appendChild(controlPanel);
        document.getElementById('toggle-camera-control').addEventListener('click', () => this.toggleCameraControl());
        setInterval(() => this.updateCameraInfo(), 100);
    }

    toggleCameraControl() {
        const button = document.getElementById('toggle-camera-control');
        const isActive = this.cameraController.isControlling;
        this.cameraController.setControlling(!isActive);
        button.textContent = !isActive ? '⏸️ Desactivar Control' : '🎮 Activar Control de Cámara';
        button.style.background = !isActive ? '#ff4444' : '#6c3cff';
    }

    updateCameraInfo() {
        const infoElement = document.getElementById('camera-info');
        if (infoElement && this.cameraController?.marker) {
            const pos = this.cameraController.marker.position;
            const camPos = this.cameraController.cameraView.position;
            infoElement.innerHTML = `
                <strong>Marcador:</strong> X:${pos.x.toFixed(1)} Y:${pos.y.toFixed(1)} Z:${pos.z.toFixed(1)}<br>
                <strong>Cámara:</strong> X:${camPos.x.toFixed(1)} Y:${camPos.y.toFixed(1)} Z:${camPos.z.toFixed(1)}<br>
                <strong>Estado:</strong> ${this.cameraController.isControlling ? '🎮 CONTROlando' : '⚙️ Configurando'}
            `;
        }
    }

    hideLoadingScreen() {
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.style.opacity = '0';
            setTimeout(() => loadingScreen.style.display = 'none', 500);
        }
    }

    updateLoadingProgress(percent) {
        const progressBar = document.querySelector('.progress');
        const loadingText = document.querySelector('.loading-text');
        if (progressBar) progressBar.style.width = `${percent}%`;
        if (loadingText) loadingText.textContent = `${percent}%`;
    }

    setupGlobalFunctions() {
        // Funciones globales esenciales
        window.setWheelSpeed = (speed) => { this.wheelConfig.rotationSpeed = speed; this.wheelRotationSpeed = speed; };
        window.stopWheel = () => this.setWheelSpeed(0);
        window.startWheel = (speed = 1.0) => this.setWheelSpeed(speed);
        window.captureCameraPosition = () => this.captureCameraPosition();

        console.log('✅ Funciones globales configuradas');
    }

    captureCameraPosition() {
        const camera = this.game.sceneManager.currentCamera;
        const controls = this.game.sceneManager.controls;
        const cameraPos = camera.position.clone();
        const cameraTarget = controls.target.clone();

        const configCode = `camera: {
    position: [${cameraPos.x.toFixed(2)}, ${cameraPos.y.toFixed(2)}, ${cameraPos.z.toFixed(2)}],
    target: [${cameraTarget.x.toFixed(2)}, ${cameraTarget.y.toFixed(2)}, ${cameraTarget.z.toFixed(2)}]
}`;

        try {
            navigator.clipboard.writeText(configCode);
            console.log('📋 Configuración copiada al portapapeles!');
        } catch (error) {
            console.log('📋 Copia manualmente este código:', configCode);
        }

        return { position: cameraPos, target: cameraTarget };
    }

    // 🔥 MÉTODOS DE GAMEPLAY WINDOW (MANTENIDOS)
    openGameplayWindow() {
        console.log('🪟 Abriendo ventana Gameplay...');

        let gameplayConfig = {};
        try {
            const storedConfig = localStorage.getItem('gameplayConfig');
            if (storedConfig) gameplayConfig = JSON.parse(storedConfig);
        } catch (e) {
            console.warn('⚠️ No se pudo cargar gameplayConfig:', e);
        }

        const initialCameraData = this.cameraController ? this.cameraController.getCameraData() : {
            position: [-2, 8, 5], target: [0, 5, 0]
        };

        const gameViewConfig = {
            shadows: true,
            lights: {
                ambient: { color: 0xffffff, intensity: 1.0 },
                directional: { color: 0xceb6f5, intensity: 1.5, position: [10, 15, 5] },
                hemisphere: { skyColor: 0xceb6f5, groundColor: 0xaa99cc, intensity: 3.0 },
                fill: { color: 0xceb6f5, intensity: 0.4, position: [-5, 8, -3] }
            },
            camera: {
                fov: 60, near: 0.1, far: 1000,
                position: initialCameraData.position,
                target: initialCameraData.target
            },
            showUI: true,
            cameraData: initialCameraData,
            environment: { backgroundColor: 0xceb6f5, fogColor: 0xceb6f5, fogDensity: 0.001 },
            wheel: gameplayConfig.wheel || { rotationSpeed: 0 }
        };

        const configString = encodeURIComponent(JSON.stringify(gameViewConfig));
        this.gameplayWindow = window.open(window.location.href + '?gameplay=true&config=' + configString, '_blank',
            'width=1200,height=800,left=100,top=100,menubar=no,toolbar=no,location=no,status=no'
        );

        if (!this.gameplayWindow) {
            alert('Por favor permite ventanas emergentes para esta función');
            return;
        }

        window.addEventListener('message', (event) => {
            if (event.data.type === 'GAMEPLAY_READY' && this.cameraController) {
                this.cameraController.broadcastCameraPosition();
            }
        });
    }

    // Métodos estáticos
    static isGameplayMode() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('gameplay') === 'true';
    }

    // 🔥 MÉTODO CORREGIDO - GameManager.js
    static async initializeAsGameplay() {
        console.log('🎮 Inicializando en modo Gameplay...');

        const urlParams = new URLSearchParams(window.location.search);
        const configString = urlParams.get('config');

        let config;
        if (configString) {
            config = JSON.parse(decodeURIComponent(configString));
            console.log('🎮 Configuración de gameplay cargada desde URL:', config);
        } else {
            // Configuración por defecto para gameplay
            config = {
                shadows: true,
                lights: {
                    ambient: { color: 0xffffff, intensity: 1.0 },
                    directional: { color: 0xceb6f5, intensity: 1.5, position: [10, 15, 5] },
                    hemisphere: { skyColor: 0xceb6f5, groundColor: 0xaa99cc, intensity: 3.0 },
                    fill: { color: 0xceb6f5, intensity: 0.4, position: [0, 0, 0] }
                },
                camera: {
                    fov: 60, near: 0.1, far: 1000,
                    position: [0, 0, 0], target: [0, 0, 0]
                },
                showUI: true
            };
        }

        const gameplayManager = new GameManager();

        // 🔥 CARGAR CONFIGURACIÓN DE LOCALSTORAGE Y COMBINAR
        try {
            const storedConfig = localStorage.getItem('gameplayConfig');
            if (storedConfig) {
                const gameplayConfig = JSON.parse(storedConfig);
                console.log('⚙️ Configuración de localStorage cargada en Gameplay:', gameplayConfig);

                // 🔥 COMBINAR CONFIGURACIONES
                config = {
                    ...config,
                    wheel: gameplayConfig.wheel || config.wheel,
                    environment: gameplayConfig.environment || config.environment
                };

                // 🔥 APLICAR VELOCIDAD DIRECTAMENTE
                if (gameplayConfig.wheel && gameplayConfig.wheel.rotationSpeed !== undefined) {
                    gameplayManager.wheelConfig.rotationSpeed = gameplayConfig.wheel.rotationSpeed;
                    gameplayManager.wheelRotationSpeed = gameplayConfig.wheel.rotationSpeed;
                    console.log('🎡 Velocidad de rueda aplicada desde localStorage:', gameplayConfig.wheel.rotationSpeed);
                }
            }
        } catch (e) {
            console.warn('⚠️ No se pudo cargar gameplayConfig en modo Gameplay:', e);
        }

        // Usar configuración específica para gameplay
        gameplayManager.config = config;
        gameplayManager.game = new Game(config);

        try {
            await gameplayManager.game.init();

            // 🔥 CORRECCIÓN: Cargar recursos y crear escena usando los métodos de la instancia
            await gameplayManager.loadHamsterWheelModel();

            // 🔥 CORRECCIÓN: Llamar al método correcto para crear la escena
            if (gameplayManager.wheelModel) {
                gameplayManager.setupGLTFWheel();
            } else {
                gameplayManager.createProceduralWheel();
            }

            gameplayManager.createPlayer();
            gameplayManager.sceneReady = true;
            console.log('🎬 Escena de gameplay creada');

            // 🔥 INICIAR GAME LOOP EXPLÍCITAMENTE EN MODO GAMEPLAY
            gameplayManager.startGameLoop();
            console.log('🎯 Game loop iniciado en modo Gameplay');

            // Configurar interfaz de gameplay
            gameplayManager.setupGameplayUI();

            // Configurar comunicación con GameConstruct
            gameplayManager.setupGameplayCommunication();

            // Ocultar loading screen
            gameplayManager.hideLoadingScreen();

            console.log('✅ Gameplay inicializado correctamente con velocidad:', gameplayManager.wheelRotationSpeed);
            return gameplayManager;

        } catch (error) {
            console.error('❌ Error en initializeAsGameplay:', error);
            gameplayManager.hideLoadingScreen();
            throw error;
        }
    }

    setupGameplayUI() {
        // Ocultar elementos de GameConstruct
        const constructUI = document.getElementById('camera-control-panel');
        const constructButton = document.getElementById('new-window-btn');

        if (constructUI) constructUI.style.display = 'none';
        if (constructButton) constructButton.style.display = 'none';

        // Crear interfaz específica para gameplay
        const gameplayUI = document.createElement('div');
        gameplayUI.id = 'gameplay-ui';
        gameplayUI.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: rgba(0, 0, 0, 0.9);
            color: white;
            padding: 15px;
            border - radius: 10px;
            font - family: Arial, sans - serif;
            font - size: 12px;
            z - index: 10000;
            min - width: 250px;
            border: 2px solid #dc6434;
            backdrop - filter: blur(10px);
            `;

        gameplayUI.innerHTML = `
                < h3 style = "margin: 0 0 10px 0; color: #dc6434;" >🎮 Gameplay Mode</h3 >
                    <div style="margin-bottom: 8px;">
                        <strong>Vista en Tiempo Real</strong><br>
                            • Cámara controlada desde GameConstruct<br>
                                • Modo solo visualización
                            </div>
                            <div id="gameplay-info" style="font-size: 10px; opacity: 0.8; background: rgba(255,255,255,0.1); padding: 5px; border-radius: 3px;">
                                Esperando conexión...
                            </div>
                            `;

        document.body.appendChild(gameplayUI);
    }

    setupGameplayCommunication() {
        // Notificar a GameConstruct que estamos listos
        if (window.opener && !window.opener.closed) {
            window.opener.postMessage({ type: 'GAMEPLAY_READY' }, '*');
        }

        // Escuchar mensajes de GameConstruct
        window.addEventListener('message', (event) => {
            if (event.data.type === 'CAMERA_UPDATE') {
                this.handleCameraUpdate(event.data.data);
            }
        });

        // Actualizar info de conexión
        setInterval(() => this.updateGameplayInfo(), 100);
    }

    handleCameraUpdate(cameraData) {
        if (this.game && this.game.sceneManager) {
            const camera = this.game.sceneManager.currentCamera;
            const controls = this.game.sceneManager.controls;

            camera.position.set(...cameraData.position);
            controls.target.set(...cameraData.target);
            controls.update();

            // Actualizar UI
            const infoElement = document.getElementById('gameplay-info');
            if (infoElement) {
                infoElement.innerHTML = `
                    <strong>Cámara en Vivo:</strong><br>
                    Pos: X:${cameraData.position[0].toFixed(1)} Y:${cameraData.position[1].toFixed(1)} Z:${cameraData.position[2].toFixed(1)}<br>
                    Target: X:${cameraData.target[0].toFixed(1)} Y:${cameraData.target[1].toFixed(1)} Z:${cameraData.target[2].toFixed(1)}<br>
                    <strong>Estado:</strong> 🟢 Conectado
                `;
            }
        }
    }

    updateGameplayInfo() {
        const infoElement = document.getElementById('gameplay-info');
        if (infoElement && !infoElement.innerHTML.includes('Cámara en Vivo')) {
            const connectionStatus = window.opener && !window.opener.closed ? '🟢 Conectado' : '🔴 Sin conexión';
            infoElement.innerHTML = `
                            <strong>Estado:</strong> ${connectionStatus}<br>
                                <strong>Modo:</strong> Gameplay Activo
                                `;
        }
    }

    // 🔥 FUNCIONES AUXILIARES
    generateCardLibrary() {
        const cards = [
            { name: 'Carta Básica', emoji: '🃏', power: 5, color: '#667eea' },
            { name: 'Carta de Fuego', emoji: '🔥', power: 8, color: '#e53e3e' },
            { name: 'Carta de Agua', emoji: '💧', power: 7, color: '#3182ce' },
            { name: 'Carta de Aire', emoji: '🌪️', power: 6, color: '#68d391' },
            { name: 'Carta de Tierra', emoji: '🌍', power: 9, color: '#d69e2e' }
        ];

        return cards.map(card => `
                                <div class="library-card" data-card='${JSON.stringify(card)}' style="
            background: ${card.color}20;
            border: 2px solid ${card.color};
            padding: 12px;
            border-radius: 8px;
            cursor: pointer;
            transition: all 0.3s ease;
        " onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
                                    <div style="display: flex; align-items: center; gap: 10px;">
                                        <span style="font-size: 20px;">${card.emoji}</span>
                                        <div>
                                            <strong>${card.name}</strong>
                                            <div style="font-size: 12px; opacity: 0.8;">Poder: ${card.power}</div>
                                        </div>
                                    </div>
                                </div>
                                `).join('');
    }

    setupCardEditorInteractions() {
        // Conectar inputs con vista previa
        const titleInput = document.getElementById('card-title-input');
        const descInput = document.getElementById('card-desc-input');
        const powerInput = document.getElementById('card-power-input');

        if (titleInput) {
            titleInput.addEventListener('input', () => {
                const titleElement = document.getElementById('card-title');
                if (titleElement) titleElement.textContent = titleInput.value || 'Título de Carta';
            });
        }

        if (descInput) {
            descInput.addEventListener('input', () => {
                const descElement = document.getElementById('card-description');
                if (descElement) descElement.textContent = descInput.value || 'Descripción de la carta';
            });
        }

        if (powerInput) {
            powerInput.addEventListener('input', () => {
                const statsElement = document.getElementById('card-stats');
                if (statsElement) statsElement.textContent = `Poder: ${powerInput.value || '10'}`;
            });
        }

        // Agregar interactividad a las cartas de la biblioteca
        document.querySelectorAll('.library-card').forEach(card => {
            card.addEventListener('click', () => {
                const cardData = JSON.parse(card.getAttribute('data-card'));
                this.loadCardIntoEditor(cardData);
            });
        });
    }

    loadCardIntoEditor(cardData) {
        const titleInput = document.getElementById('card-title-input');
        const descInput = document.getElementById('card-desc-input');
        const powerInput = document.getElementById('card-power-input');
        const cardPreview = document.getElementById('card-preview');

        if (titleInput) titleInput.value = cardData.name;
        if (descInput) descInput.value = `Una poderosa carta ${cardData.name.toLowerCase()}`;
        if (powerInput) powerInput.value = cardData.power;

        // Actualizar vista previa
        const titleElement = document.getElementById('card-title');
        const descElement = document.getElementById('card-description');
        const statsElement = document.getElementById('card-stats');

        if (titleElement) titleElement.textContent = cardData.name;
        if (descElement) descElement.textContent = `Una poderosa carta ${cardData.name.toLowerCase()}`;
        if (statsElement) statsElement.textContent = `Poder: ${cardData.power}`;

        // Actualizar estilo de la carta preview
        if (cardPreview) {
            cardPreview.style.background = `linear-gradient(45deg, ${cardData.color} 0%, ${this.lightenColor(cardData.color, 20)} 100%)`;
        }
    }

    lightenColor(color, percent) {
        // Función auxiliar para aclarar colores
        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
    }

    handleConstructorTool(tool) {
        console.log('🛠️ Herramienta seleccionada:', tool);

        const propertiesDiv = document.getElementById('constructor-properties');
        if (!propertiesDiv) return;

        const properties = {
            color: `
                                <h4>🎨 Cambiar Color de Fondo</h4>
                                <input type="color" id="bg-color-picker" value="#ceb6f5" style="width: 100%; margin-bottom: 10px;">
                                    <button onclick="window.gameManager.applyBackgroundColor()" style="
                background: #6c3cff;
                color: white;
                border: none;
                padding: 8px 12px;
                border-radius: 5px;
                cursor: pointer;
                width: 100%;
            ">Aplicar Color</button>
                                    `,
            speed: `
                                    <h4>⚙️ Controlar Velocidad de Rueda</h4>
                                    <input type="range" id="speed-slider" min="0" max="5" step="0.1" value="1.5" style="width: 100%; margin-bottom: 10px;">
                                        <div style="text-align: center; margin-bottom: 10px;">
                                            Velocidad: <span id="speed-value">1.5</span> rad/seg
                                        </div>
                                        <button onclick="window.gameManager.applyWheelSpeed()" style="
                background: #38a169;
                color: white;
                border: none;
                padding: 8px 12px;
                border-radius: 5px;
                cursor: pointer;
                width: 100%;
            ">Aplicar Velocidad</button>
                                        `,
            camera: `
                                        <h4>📷 Configurar Cámara</h4>
                                        <button onclick="window.gameManager.captureCameraPosition()" style="
                background: #ed8936;
                color: white;
                border: none;
                padding: 8px 12px;
                border-radius: 5px;
                cursor: pointer;
                width: 100%;
                margin-bottom: 8px;
            ">Capturar Posición Actual</button>
                                        <button onclick="window.gameManager.resetCamera()" style="
                background: #e53e3e;
                color: white;
                border: none;
                padding: 8px 12px;
                border-radius: 5px;
                cursor: pointer;
                width: 100%;
            ">Resetear Cámara</button>
                                        `
        };

        propertiesDiv.innerHTML = properties[tool] || '<p>Selecciona una herramienta</p>';

        // Configurar interactividad específica
        if (tool === 'speed') {
            const slider = document.getElementById('speed-slider');
            const value = document.getElementById('speed-value');
            if (slider && value) {
                slider.addEventListener('input', () => {
                    value.textContent = slider.value;
                });
            }
        }
    }

    // 🔥 FUNCIONES DE APLICACIÓN
    applyBackgroundColor() {
        const colorPicker = document.getElementById('bg-color-picker');
        if (colorPicker) {
            const color = colorPicker.value;
            console.log('🎨 Aplicando color de fondo:', color);

            // Aplicar color inmediatamente
            document.body.style.backgroundColor = color;

            // Guardar en configuración
            let config = JSON.parse(localStorage.getItem('gameplayConfig') || '{ }');
            config.environment = config.environment || {};
            config.environment.backgroundColor = color;
            localStorage.setItem('gameplayConfig', JSON.stringify(config));

            alert(`✅ Color de fondo aplicado: ${color}`);
        }
    }

    applyWheelSpeed() {
        const slider = document.getElementById('speed-slider');
        if (slider) {
            const speed = parseFloat(slider.value);
            console.log('⚙️ Aplicando velocidad de rueda:', speed);

            // Aplicar velocidad
            this.wheelRotationSpeed = speed;

            // Guardar en configuración
            let config = JSON.parse(localStorage.getItem('gameplayConfig') || '{ }');
            config.wheel = config.wheel || {};
            config.wheel.rotationSpeed = speed;
            localStorage.setItem('gameplayConfig', JSON.stringify(config));

            alert(`✅ Velocidad de rueda aplicada: ${speed} rad/seg`);
        }
    }
}