// 📁 src/systems/GameManager.js
import * as THREE from 'three';
import { Game } from '../game/Game.js';
import { AssetLoader } from '../utils/AssetLoader.js';
import { CameraController } from './CameraController.js';

export class GameManager {
    constructor() {
        this.game = null;
        this.assetLoader = new AssetLoader();
        this.cameraController = null;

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

        this.playerMesh = null;
        this.wheelMesh = null;
        this.wheelModel = null;
        this.lastTime = 0;
        this.gameplayWindow = null;

        // 🔥 NUEVAS PROPIEDADES PARA LA ROTACIÓN
        this.wheelRotationSpeed = 0;
        this.clock = new THREE.Clock();
        this.sceneReady = false;

        // 🔥 AGREGAR REFERENCIA GLOBAL PARA DEBUG
        window.gameplayManager = this;
    }

    async initialize() {
        try {
            console.log('🚀 Iniciando GameConstruct...');

            // 🔥 HACER GLOBAL PARA QUE LOS BOTONES FUNCIONEN
            window.gameManager = this;

            // 🔥 LEER CONFIGURACIÓN DE LOCALSTORAGE ANTES DE INICIALIZAR
            await this.loadConfigFromLocalStorage();

            // Inicializar juego
            this.game = new Game(this.config);
            await this.game.init();

            // 🔥 CARGAR MODELO ANTES DE CREAR LA ESCENA
            await this.loadHamsterWheelModel();

            // Crear escena de prueba
            this.createTestScene();

            // Inicializar controlador de cámara
            this.cameraController = new CameraController(this);
            this.cameraController.initialize();

            // Crear botón e interfaz
            this.createNewWindowButton();
            this.createControlInterface();
            this.createConstructorButton();
            this.createCardEditorButton();

            // Ocultar loading screen
            this.hideLoadingScreen();

            // Manejar resize
            window.addEventListener('resize', () => this.game.onWindowResize());

            // Iniciar game loop
            this.startGameLoop();

            // Configurar funciones globales
            this.setupGlobalFunctions();

            console.log('✅ GameConstruct listo!');

        } catch (error) {
            console.error('❌ Error en GameManager.initialize:', error);
            this.hideLoadingScreen();
            throw error;
        }
    }

    // 🔥 NUEVO MÉTODO PARA CARGAR CONFIGURACIÓN DESDE LOCALSTORAGE
    async loadConfigFromLocalStorage() {
        try {
            const storedConfig = localStorage.getItem('gameplayConfig');
            if (storedConfig) {
                const gameplayConfig = JSON.parse(storedConfig);
                console.log('⚙️ Configuración cargada desde localStorage:', gameplayConfig);

                // 🔥 COMBINAR CON LA CONFIGURACIÓN EXISTENTE
                this.config = {
                    ...this.config,
                    wheel: gameplayConfig.wheel || { rotationSpeed: 0 },
                    environment: gameplayConfig.environment || {}
                };

                // 🔥 ACTUALIZAR VELOCIDAD DE RUEDA
                if (gameplayConfig.wheel && gameplayConfig.wheel.rotationSpeed !== undefined) {
                    this.wheelConfig.rotationSpeed = gameplayConfig.wheel.rotationSpeed;
                    this.wheelRotationSpeed = gameplayConfig.wheel.rotationSpeed;
                }
            }
        } catch (e) {
            console.warn('⚠️ No se pudo cargar gameplayConfig:', e);
        }
    }

    // 🔥 MODIFICAR LOS BOTONES EXISTENTES
    createConstructorButton() {
        console.log('🔄 Creando botón de Constructor de Nodos...');

        const button = document.createElement('button');
        button.id = 'constructor-btn';
        button.innerHTML = '🎛️ Abrir Constructor';
        button.style.background = 'linear-gradient(45deg, #ff6a00 0%, #ee0979 100%)';

        button.addEventListener('click', () => {
            this.openConstructorView();
        });

        document.querySelector('#top-button-container').appendChild(button);
        console.log('✅ Botón de Constructor creado exitosamente');
    }

    createCardEditorButton() {
        console.log('🔄 Creando botón de Editor de Cartas...');

        const button = document.createElement('button');
        button.id = 'card-editor-btn';
        button.innerHTML = '🃏 Abrir Editor Cartas';
        button.style.background = 'linear-gradient(45deg, #00b09b 0%, #96c93d 100%)';

        button.addEventListener('click', () => {
            this.openCardEditorView();
        });

        document.querySelector('#top-button-container').appendChild(button);
        console.log('✅ Botón de Editor de Cartas creado exitosamente');
    }

    openConstructorWindow() {
        const url = './src/constructor.html'; // ruta según tu estructura
        const win = window.open(url, 'constructorWindow', 'width=1200,height=800');
        if (win) console.log('🧩 Ventana de Constructor abierta');
        else alert('⚠️ No se pudo abrir la ventana (bloqueada por el navegador)');
    }

    createNewWindowButton() {
        console.log('🔄 Creando botón de Gameplay...');

        const button = document.createElement('button');
        button.id = 'new-window-btn';
        button.innerHTML = '🎮 Abrir Vista Gameplay';
        button.style.background = 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)';

        button.addEventListener('click', () => this.openGameplayWindow());

        document.querySelector('#top-button-container').appendChild(button);
        console.log('✅ Botón de Gameplay creado exitosamente');
    }

    createControlInterface() {
        const controlPanel = document.createElement('div');
        controlPanel.id = 'camera-control-panel';
        controlPanel.style.cssText = `
            position: fixed;
            top: 90px;
            right: 20px;
            background: rgba(0,0,0,0.9);
            color: white;
            padding: 15px;
            border-radius: 10px;
            font-family: Arial, sans-serif;
            font-size: 12px;
            z-index: 9999;
            min-width: 280px;
            border: 2px solid #6c3cff;
            backdrop-filter: blur(10px);
        `;

        controlPanel.innerHTML = `
            <h3 style="margin: 0 0 10px 0; color: #6c3cff;">🎯 Control de Cámara</h3>
            <div style="margin-bottom: 8px;">
                <strong>Controles:</strong><br>
                • WASD/Flechas: Mover marcador<br>
                • Espacio: Subir | Shift+Espacio: Bajar<br>
                • R: Resetear posición<br>
                • Click + Arrastrar: Mover libremente
            </div>
            <div style="margin-bottom: 8px;">
                <button id="toggle-camera-control" style="
                    background: #6c3cff; 
                    color: black; 
                    border: none; 
                    padding: 8px 12px; 
                    border-radius: 5px; 
                    cursor: pointer;
                    font-weight: bold;
                    width: 100%;
                    margin-bottom: 5px;
                ">🎮 Activar Control de Cámara</button>
            </div>
            <div id="camera-info" style="font-size: 10px; opacity: 0.8; background: rgba(255,255,255,0.1); padding: 5px; border-radius: 3px;">
                Posición: Calculando...
            </div>
        `;

        document.body.appendChild(controlPanel);

        document.getElementById('toggle-camera-control').addEventListener('click', () => {
            this.toggleCameraControl();
        });

        setInterval(() => this.updateCameraInfo(), 100);
        console.log('✅ Panel de control de cámara creado');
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
        if (infoElement && this.cameraController && this.cameraController.marker) {
            const pos = this.cameraController.marker.position;
            const camPos = this.cameraController.cameraView.position;
            infoElement.innerHTML = `
                <strong>Marcador:</strong> X:${pos.x.toFixed(1)} Y:${pos.y.toFixed(1)} Z:${pos.z.toFixed(1)}<br>
                <strong>Cámara:</strong> X:${camPos.x.toFixed(1)} Y:${camPos.y.toFixed(1)} Z:${camPos.z.toFixed(1)}<br>
                <strong>Estado:</strong> ${this.cameraController.isControlling ? '🎮 CONTROlando' : '⚙️ Configurando'}
            `;
        }
    }

    async loadHamsterWheelModel() {
        try {
            console.log('🔄 Cargando modelo de rueda...');
            this.wheelModel = await this.assetLoader.loadGLTF('/assets/models/rueda-hamster.glb',
                (progress) => this.updateLoadingProgress(progress)
            );
            console.log('✅ Modelo de rueda cargado exitosamente');
        } catch (error) {
            console.error('❌ Error cargando modelo de rueda:', error);
            this.wheelModel = null;
        }
    }

    createTestScene() {
        console.log('🎬 Creando escena de prueba...');

        // 🔥 VERIFICAR QUE EL MODELO ESTÉ CARGADO ANTES DE USARLO
        if (this.wheelModel) {
            console.log('⚙️ Velocidad de rueda aplicada:', this.wheelRotationSpeed, 'rad/seg');

            // 🔥 USAR EL MODELO GLTF DIRECTAMENTE
            this.wheelMesh = this.wheelModel.scene || this.wheelModel;

            // 🔥 VERIFICAR QUE LOS MÉTODOS EXISTAN ANTES DE LLAMARLOS
            if (this.wheelMesh.position && typeof this.wheelMesh.position.set === 'function') {
                this.wheelMesh.position.set(0, 0, 0);
            }

            if (this.wheelMesh.scale && typeof this.wheelMesh.scale.set === 'function') {
                this.wheelMesh.scale.set(1, 1, 1);
            }

            console.log('✅ Modelo de rueda colocado en escena con velocidad:', this.wheelRotationSpeed);
        } else {
            console.warn('⚠️ No hay modelo de rueda para mostrar, creando rueda procedural');
        }

        this.createPlayer();
        this.createHamsterWheel();
        console.log('🎮 Player de prueba creado (cubo rojo)');
        console.log('🎡 Rueda de hamster creada');

        this.sceneReady = true;
    }

    createPlayer() {
        const playerGeometry = new THREE.BoxGeometry(0.3, 1, 0.3);
        const playerMaterial = new THREE.MeshStandardMaterial({
            color: 0xff0000,
            metalness: 0.3,
            roughness: 0.7
        });

        this.playerMesh = new THREE.Mesh(playerGeometry, playerMaterial);
        this.playerMesh.castShadow = true;
        this.playerMesh.receiveShadow = true;
        this.playerMesh.name = "Player";

        this.playerMesh.position.set(-1, this.wheelConfig.wheelHeight + this.playerConfig.baseHeight, 0);
        this.game.addObjectToScene(this.playerMesh);
    }

    createHamsterWheel() {
        if (this.wheelModel && this.wheelMesh) {
            this.createWheelFromGLTF();
        } else {
            this.createProceduralWheel();
        }
    }

    createWheelFromGLTF() {
        console.log('🎯 Usando modelo GLTF para la rueda');

        this.wheelMesh.name = "HamsterWheelGLTF";

        this.wheelMesh.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                if (child.material) {
                    child.material.metalness = 0.2;
                    child.material.roughness = 0.8;
                }
            }
        });

        const bbox = new THREE.Box3().setFromObject(this.wheelMesh);
        const size = bbox.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const targetSize = 8;
        const scale = targetSize / maxDim;
        this.wheelMesh.scale.setScalar(scale);

        this.wheelMesh.position.set(0, this.wheelConfig.wheelHeight, 0);
        this.game.addObjectToScene(this.wheelMesh);
    }

    createProceduralWheel() {
        console.log('🎯 Usando rueda procedural');

        const wheelGroup = new THREE.Group();
        wheelGroup.name = "HamsterWheelProcedural";

        const wheelGeometry = new THREE.TorusGeometry(this.wheelConfig.wheelRadius, 0.2, 16, 32);
        const wheelMaterial = new THREE.MeshStandardMaterial({
            color: 0x8B4513,
            metalness: 0.2,
            roughness: 0.8
        });

        this.wheelMesh = new THREE.Mesh(wheelGeometry, wheelMaterial);
        this.wheelMesh.castShadow = true;
        this.wheelMesh.receiveShadow = true;

        // Rayos de la rueda
        const spokeGeometry = new THREE.CylinderGeometry(0.05, 0.05, this.wheelConfig.wheelRadius * 2, 8);
        const spokeMaterial = new THREE.MeshStandardMaterial({ color: 0xD2691E });

        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const spoke = new THREE.Mesh(spokeGeometry, spokeMaterial);
            spoke.rotation.z = angle;
            spoke.castShadow = true;
            this.wheelMesh.add(spoke);
        }

        // Plataformas para caminar
        const platformGeometry = new THREE.BoxGeometry(0.8, 0.1, 0.8);
        const platformMaterial = new THREE.MeshStandardMaterial({ color: 0x696969 });

        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const platform = new THREE.Mesh(platformGeometry, platformMaterial);
            platform.rotation.z = angle;
            platform.position.x = Math.cos(angle) * (this.wheelConfig.wheelRadius - 0.5);
            platform.position.y = Math.sin(angle) * (this.wheelConfig.wheelRadius - 0.5);
            platform.castShadow = true;
            platform.receiveShadow = true;
            this.wheelMesh.add(platform);
        }

        wheelGroup.add(this.wheelMesh);
        wheelGroup.position.y = this.wheelConfig.wheelHeight;
        this.wheelMesh = wheelGroup;

        this.game.addObjectToScene(this.wheelMesh);
    }

    startGameLoop() {
        this.lastTime = 0;
        // 🔥 HACER BIND AL LLAMAR EL MÉTODO EN LUGAR DE EN EL CONSTRUCTOR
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

        // MOVIMIENTO FRONTAL/BACK (eje Z)
        this.playerMesh.position.z += movement.x * this.playerConfig.speed * deltaTime;
        this.playerMesh.position.z = THREE.MathUtils.clamp(
            this.playerMesh.position.z,
            -this.playerConfig.movementRange,
            this.playerConfig.movementRange
        );

        // MOVIMIENTO VERTICAL (eje Y)
        this.playerMesh.position.y += movement.y * this.playerConfig.speed * deltaTime;
        const minHeight = this.wheelConfig.wheelHeight + 0.5;
        const maxHeight = this.wheelConfig.wheelHeight + 3.0;
        this.playerMesh.position.y = THREE.MathUtils.clamp(
            this.playerMesh.position.y,
            minHeight,
            maxHeight
        );

        // Rotar player
        if (movement.x !== 0) {
            this.playerMesh.rotation.y = movement.x > 0 ? 0 : Math.PI;
        }

        // Debug ocasional
        if ((movement.x !== 0 || movement.y !== 0) && Math.random() < 0.1) {
            console.log('🎮 Player moviéndose:', {
                x: this.playerMesh.position.x.toFixed(2),
                y: this.playerMesh.position.y.toFixed(2),
                z: this.playerMesh.position.z.toFixed(2),
                frontal: movement.x.toFixed(2),
                vertical: movement.y.toFixed(2)
            });
        }
    }

    updateWheelRotation(deltaTime) {
        if (!this.wheelMesh) return;

        // 🔥 LEER VELOCIDAD ACTUALIZADA DESDE LOCALSTORAGE EN TIEMPO REAL
        const storedConfig = localStorage.getItem('gameplayConfig');
        if (storedConfig) {
            try {
                const parsed = JSON.parse(storedConfig);
                if (parsed.wheel && parsed.wheel.rotationSpeed !== undefined) {
                    this.wheelConfig.rotationSpeed = parsed.wheel.rotationSpeed;
                    this.wheelRotationSpeed = parsed.wheel.rotationSpeed;

                    // Debug para verificar que se está aplicando
                    if (Math.random() < 0.01) { // Solo mostrar ocasionalmente para no saturar la consola
                        console.log('⚡ Velocidad actualizada en Gameplay:', this.wheelRotationSpeed, 'rad/seg');
                    }
                }
            } catch (err) {
                console.warn('⚠️ Error al leer configuración de rueda:', err);
            }
        }

        // 🔄 APLICAR ROTACIÓN
        if (this.wheelMesh && this.wheelRotationSpeed !== 0) {
            this.wheelMesh.rotation.z += this.wheelRotationSpeed * deltaTime;

            // Debug para verificar que está rotando
            if (Math.random() < 0.02) {
                console.log('🎡 Rueda rotando - velocidad:', this.wheelRotationSpeed.toFixed(2),
                    'rad/seg, ángulo:', this.wheelMesh.rotation.z.toFixed(2));
            }
        }
    }

    openGameplayWindow() {
        console.log('🪟 Abriendo ventana Gameplay...');

        // 🔥 LEER CONFIGURACIÓN ACTUALIZADA DESDE LOCALSTORAGE
        let gameplayConfig = {};
        try {
            const storedConfig = localStorage.getItem('gameplayConfig');
            if (storedConfig) {
                gameplayConfig = JSON.parse(storedConfig);
                console.log('⚙️ Configuración cargada desde localStorage:', gameplayConfig);
            }
        } catch (e) {
            console.warn('⚠️ No se pudo cargar gameplayConfig:', e);
        }

        const initialCameraData = this.cameraController ? this.cameraController.getCameraData() : {
            position: [-2, 8, 5],
            target: [0, 5, 0]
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
            environment: {
                backgroundColor: 0xceb6f5,
                fogColor: 0xceb6f5,
                fogDensity: 0.001
            },
            // 🔥 AGREGAR CONFIGURACIÓN DE RUEDA DESDE LOCALSTORAGE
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

        window.gameplayWindow = this.gameplayWindow;
        console.log('✅ Ventana Gameplay abierta con velocidad de rueda:', gameViewConfig.wheel.rotationSpeed);

        window.addEventListener('message', (event) => {
            this.handleGameplayMessage(event);
        });
    }

    // 🔥 INTERFAZ DEL CONSTRUCTOR
    showConstructorUI() {
        let constructorUI = document.getElementById('constructor-ui');

        if (!constructorUI) {
            constructorUI = this.createConstructorUI();
        }

        constructorUI.style.display = 'block';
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
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        color: white;
        z-index: 10000;
        display: none;
        padding: 20px;
        font-family: Arial, sans-serif;
        overflow-y: auto;
    `;

        div.innerHTML = `
        <div style="max-width: 1200px; margin: 0 auto;">
            <!-- Header -->
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; border-bottom: 2px solid #6c3cff; padding-bottom: 20px;">
                <h1 style="margin: 0; color: #6c3cff; display: flex; align-items: center; gap: 10px;">
                    🎛️ Constructor de Nodos
                </h1>
                <button id="close-constructor-btn" style="
                    background: #ff4444;
                    color: white;
                    border: none;
                    padding: 12px 24px;
                    border-radius: 8px;
                    cursor: pointer;
                    font-weight: bold;
                    font-size: 16px;
                ">← Volver al Juego</button>
            </div>
            
            <!-- Contenido del Constructor -->
            <div style="display: grid; grid-template-columns: 250px 1fr; gap: 20px; height: calc(100vh - 150px);">
                <!-- Panel de herramientas -->
                <div style="background: rgba(0,0,0,0.3); padding: 20px; border-radius: 10px;">
                    <h3 style="color: #6c3cff; margin-top: 0;">🧰 Herramientas</h3>
                    
                    <div style="display: flex; flex-direction: column; gap: 10px;">
                        <button class="constructor-tool" data-tool="color" style="
                            background: #4299e1;
                            color: white;
                            border: none;
                            padding: 12px;
                            border-radius: 8px;
                            cursor: pointer;
                            text-align: left;
                        ">
                            🎨 Cambiar Color Fondo
                        </button>
                        
                        <button class="constructor-tool" data-tool="speed" style="
                            background: #38a169;
                            color: white;
                            border: none;
                            padding: 12px;
                            border-radius: 8px;
                            cursor: pointer;
                            text-align: left;
                        ">
                            ⚙️ Controlar Velocidad
                        </button>
                        
                        <button class="constructor-tool" data-tool="camera" style="
                            background: #ed8936;
                            color: white;
                            border: none;
                            padding: 12px;
                            border-radius: 8px;
                            cursor: pointer;
                            text-align: left;
                        ">
                            📷 Configurar Cámara
                        </button>
                    </div>
                    
                    <!-- Panel de propiedades -->
                    <div id="constructor-properties" style="margin-top: 30px; background: rgba(255,255,255,0.1); padding: 15px; border-radius: 8px;">
                        <h4 style="color: #6c3cff; margin-top: 0;">📋 Propiedades</h4>
                        <p style="opacity: 0.7; font-size: 14px;">Selecciona una herramienta para configurar</p>
                    </div>
                </div>
                
                <!-- Área de trabajo -->
                <div style="background: rgba(0,0,0,0.2); border-radius: 10px; padding: 20px; position: relative;">
                    <div id="constructor-workspace" style="height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                        <div style="text-align: center; opacity: 0.7;">
                            <div style="font-size: 48px; margin-bottom: 20px;">🛠️</div>
                            <h3 style="color: #6c3cff;">Área de Trabajo</h3>
                            <p>Arrastra herramientas aquí para crear tu configuración</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

        document.body.appendChild(div);

        // Agregar event listeners
        setTimeout(() => {
            document.getElementById('close-constructor-btn').addEventListener('click', () => {
                this.closeSpecialViews();
            });

            // Agregar interactividad a las herramientas
            document.querySelectorAll('.constructor-tool').forEach(button => {
                button.addEventListener('click', (e) => {
                    this.handleConstructorTool(e.target.getAttribute('data-tool'));
                });
            });
        }, 100);

        return div;
    }

    // 🔥 INTERFAZ DEL EDITOR DE CARTAS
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
            <!-- Header -->
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; border-bottom: 2px solid #00b09b; padding-bottom: 20px;">
                <h1 style="margin: 0; color: #00b09b; display: flex; align-items: center; gap: 10px;">
                    🃏 Editor de Cartas
                </h1>
                <button id="close-card-editor-btn" style="
                    background: #ff4444;
                    color: white;
                    border: none;
                    padding: 12px 24px;
                    border-radius: 8px;
                    cursor: pointer;
                    font-weight: bold;
                    font-size: 16px;
                ">← Volver al Juego</button>
            </div>
            
            <!-- Contenido del Editor de Cartas -->
            <div style="display: grid; grid-template-columns: 300px 1fr 300px; gap: 20px; height: calc(100vh - 150px);">
                <!-- Biblioteca de cartas -->
                <div style="background: rgba(0,0,0,0.3); padding: 20px; border-radius: 10px;">
                    <h3 style="color: #00b09b; margin-top: 0;">📚 Biblioteca</h3>
                    <div style="display: flex; flex-direction: column; gap: 10px; max-height: 500px; overflow-y: auto;">
                        ${this.generateCardLibrary()}
                    </div>
                    <button style="
                        background: #00b09b;
                        color: white;
                        border: none;
                        padding: 12px;
                        border-radius: 8px;
                        cursor: pointer;
                        width: 100%;
                        margin-top: 15px;
                        font-weight: bold;
                    ">➕ Nueva Carta</button>
                </div>
                
                <!-- Vista previa de carta -->
                <div style="display: flex; flex-direction: column; gap: 20px;">
                    <div style="background: rgba(0,0,0,0.3); padding: 30px; border-radius: 10px; flex: 1; display: flex; justify-content: center; align-items: center;">
                        <div id="card-preview" style="
                            width: 300px;
                            height: 420px;
                            background: linear-gradient(45deg, #667eea 0%, #764ba2 100%);
                            border-radius: 15px;
                            border: 3px solid gold;
                            display: flex;
                            flex-direction: column;
                            justify-content: center;
                            align-items: center;
                            box-shadow: 0 10px 30px rgba(0,0,0,0.5);
                            padding: 20px;
                            text-align: center;
                        ">
                            <h3 id="card-title" style="margin: 0 0 15px 0; font-size: 24px; color: white;">Título de Carta</h3>
                            <div style="width: 80px; height: 80px; background: gold; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 15px 0; font-size: 24px;">
                                ⚡
                            </div>
                            <p id="card-description" style="margin: 0; color: white; font-size: 14px;">Descripción de la carta</p>
                            <div id="card-stats" style="margin-top: 20px; font-weight: bold; color: gold;">Poder: 10</div>
                        </div>
                    </div>
                    
                    <!-- Controles de edición -->
                    <div style="background: rgba(0,0,0,0.3); padding: 20px; border-radius: 10px;">
                        <h3 style="color: #00b09b; margin-top: 0;">✏️ Editar Carta</h3>
                        <div style="display: grid; gap: 10px;">
                            <input type="text" id="card-title-input" placeholder="Título de la carta" style="padding: 10px; border-radius: 5px; border: none; background: rgba(255,255,255,0.9);">
                            <textarea id="card-desc-input" placeholder="Descripción" style="padding: 10px; border-radius: 5px; border: none; background: rgba(255,255,255,0.9); height: 80px;"></textarea>
                            <input type="number" id="card-power-input" placeholder="Poder" style="padding: 10px; border-radius: 5px; border: none; background: rgba(255,255,255,0.9);">
                            <button style="background: #00b09b; color: white; border: none; padding: 12px; border-radius: 5px; cursor: pointer; font-weight: bold;">
                                💾 Guardar Carta
                            </button>
                        </div>
                    </div>
                </div>
                
                <!-- Cartas creadas -->
                <div style="background: rgba(0,0,0,0.3); padding: 20px; border-radius: 10px;">
                    <h3 style="color: #00b09b; margin-top: 0;">🃏 Tus Cartas</h3>
                    <div style="display: flex; flex-direction: column; gap: 10px; max-height: 500px; overflow-y: auto;">
                        <div class="user-card" style="background: rgba(255,255,255,0.1); padding: 15px; border-radius: 8px;">
                            <strong>🔥 Carta de Fuego</strong>
                            <div style="font-size: 12px; opacity: 0.8;">Poder: 8</div>
                        </div>
                        <div class="user-card" style="background: rgba(255,255,255,0.1); padding: 15px; border-radius: 8px;">
                            <strong>💧 Carta de Agua</strong>
                            <div style="font-size: 12px; opacity: 0.8;">Poder: 7</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

        document.body.appendChild(div);

        // Agregar event listeners
        setTimeout(() => {
            document.getElementById('close-card-editor-btn').addEventListener('click', () => {
                this.closeSpecialViews();
            });

            // Conectar inputs con vista previa
            this.setupCardEditorInteractions();
        }, 100);

        return div;
    }

    // 🔥 NUEVOS MÉTODOS PARA MANEJAR VISTAS
    openConstructorView() {
        console.log('🎛️ Abriendo Constructor de Nodos...');
        this.hideGameElements();
        this.showConstructorUI();
        document.title = 'Constructor de Nodos - GameConstruct';
    }

    openCardEditorView() {
        console.log('🃏 Abriendo Editor de Cartas...');
        this.hideGameElements();
        this.showCardEditorUI();
        document.title = 'Editor de Cartas - GameConstruct';
    }

    closeSpecialViews() {
        console.log('🔙 Cerrando vistas especiales...');
        this.hideAllSpecialViews();
        this.showGameElements();
        document.title = 'Three.js Game';
    }

    hideGameElements() {
        // Ocultar elementos del juego principal
        const elementsToHide = ['game-container', 'side-panel', 'top-button-container'];
        elementsToHide.forEach(id => {
            const element = document.getElementById(id);
            if (element) element.style.display = 'none';
        });

        // Ocultar canvas de Three.js
        if (this.game && this.game.renderer) {
            this.game.renderer.domElement.style.display = 'none';
        }
    }

    showGameElements() {
        // Mostrar elementos del juego principal
        const elementsToShow = ['game-container', 'side-panel', 'top-button-container'];
        elementsToShow.forEach(id => {
            const element = document.getElementById(id);
            if (element) element.style.display = 'block';
        });

        // Mostrar canvas de Three.js
        if (this.game && this.game.renderer) {
            this.game.renderer.domElement.style.display = 'block';
        }
    }

    hideAllSpecialViews() {
        // Ocultar todas las vistas especiales
        const specialViews = ['constructor-ui', 'card-editor-ui'];
        specialViews.forEach(id => {
            const element = document.getElementById(id);
            if (element) element.style.display = 'none';
        });
    }

    handleGameplayMessage(event) {
        if (event.data.type === 'GAMEPLAY_READY') {
            console.log('🎮 Gameplay listo, enviando datos iniciales...');
            if (this.cameraController) {
                this.cameraController.broadcastCameraPosition();
            }
        }
    }

    hideLoadingScreen() {
        const loadingScreen = document.getElementById('loading-screen');
        const ui = document.getElementById('ui');

        if (loadingScreen) {
            loadingScreen.style.opacity = '0';
            setTimeout(() => {
                loadingScreen.style.display = 'none';
                if (ui) ui.classList.remove('ui-hidden');
            }, 500);
        }
    }

    updateLoadingProgress(percent) {
        const progressBar = document.querySelector('.progress');
        const loadingText = document.querySelector('.loading-text');

        if (progressBar) progressBar.style.width = `${percent}%`;
        if (loadingText) loadingText.textContent = `${percent}%`;
    }

    setupGlobalFunctions() {
        window.sceneManager = this.sceneManager; // 🔥 acceso completo

        window.setBackgroundColor = (color) => this.sceneManager.setBackgroundColor(color);

        window.captureCameraPosition = () => this.captureCameraPosition();
        window.setCameraPosition = (x, y, z, targetX, targetY, targetZ) =>
            this.setCameraPosition(x, y, z, targetX, targetY, targetZ);

        window.game = this.game;
        window.player = this.playerMesh;
        window.wheel = this.wheelMesh;
        window.wheelConfig = this.wheelConfig;

        window.setWheelSpeed = (speed) => this.setWheelSpeed(speed);
        window.stopWheel = () => this.stopWheel();
        window.startWheel = (speed = 1.0) => this.startWheel(speed);

        // ✅ Nueva función para cambiar y guardar el color de fondo
        window.setSceneBackground = (color) => {
            if (!this.scene) return console.warn('⚠️ No se encontró la escena.');

            // Aplicar el nuevo color
            this.scene.background = new THREE.Color(color);

            // Leer configuración existente o crear una nueva
            let gameplayConfig = JSON.parse(localStorage.getItem('gameplayConfig')) || { environment: {} };

            // Actualizar el color en el JSON
            gameplayConfig.environment.backgroundColor = color;

            // Guardar nuevamente en localStorage
            localStorage.setItem('gameplayConfig', JSON.stringify(gameplayConfig));

            console.log(`🎨 Fondo cambiado y guardado en localStorage: ${color}`);
        };

        // ✅ Permitir inspeccionar la configuración directamente
        window.getGameplayConfig = () => {
            const cfg = JSON.parse(localStorage.getItem('gameplayConfig'));
            console.log('📜 Configuración actual:', cfg);
            return cfg;
        };

        // ✅ Permitir restaurar valores por defecto
        window.resetGameplayConfig = () => {
            localStorage.removeItem('gameplayConfig');
            console.log('♻️ Configuración restaurada a valores por defecto. Recarga la página.');
        };

        // 🔥 AGREGAR debugWheel AL ÁMBITO GLOBAL
        window.debugWheel = () => {
            console.log('🔍 Debug de Rueda - Gameplay Mode:');
            console.log('- wheelMesh existe:', !!this.wheelMesh);
            console.log('- wheelRotationSpeed:', this.wheelRotationSpeed);
            console.log('- wheelConfig.rotationSpeed:', this.wheelConfig.rotationSpeed);

            // 🔥 LEER DIRECTAMENTE DE LOCALSTORAGE
            const storedConfig = localStorage.getItem('gameplayConfig');
            console.log('- Config en localStorage:', storedConfig);

            if (storedConfig) {
                try {
                    const parsed = JSON.parse(storedConfig);
                    console.log('- Wheel config parsed:', parsed.wheel);
                } catch (e) {
                    console.log('- Error parsing config:', e);
                }
            }

            console.log('- Scene ready:', this.sceneReady);
            console.log('- Modo Gameplay:', GameManager.isGameplayMode());

            if (this.wheelMesh) {
                console.log('- Posición:', this.wheelMesh.position);
                console.log('- Rotación:', this.wheelMesh.rotation);
                console.log('- Escala:', this.wheelMesh.scale);
            } else {
                console.log('❌ wheelMesh no está disponible');
            }

            // 🔥 VERIFICAR SI EL MÉTODO updateWheelRotation SE ESTÁ EJECUTANDO
            console.log('- Game loop activo:', !!this.lastTime);
        };
        // 🔥 FUNCIÓN DE DEBUG MEJORADA
        window.debugGameplay = () => {
            console.log('🔍 DEBUG COMPLETO - Gameplay Mode:');
            console.log('=== CONFIGURACIÓN ===');
            console.log('- wheelRotationSpeed:', this.wheelRotationSpeed);
            console.log('- wheelConfig.rotationSpeed:', this.wheelConfig.rotationSpeed);

            // Verificar localStorage
            const stored = localStorage.getItem('gameplayConfig');
            console.log('- localStorage gameplayConfig:', stored);
            if (stored) {
                try {
                    const parsed = JSON.parse(stored);
                    console.log('- Parsed wheel config:', parsed.wheel);
                } catch (e) {
                    console.log('- Error parsing:', e);
                }
            }

            console.log('=== ESCENA ===');
            console.log('- Scene ready:', this.sceneReady);
            console.log('- wheelMesh exists:', !!this.wheelMesh);

            if (this.wheelMesh) {
                console.log('- wheelMesh rotation:', this.wheelMesh.rotation);
                console.log('- wheelMesh position:', this.wheelMesh.position);
            }

            console.log('=== GAME LOOP ===');
            console.log('- Last time:', this.lastTime);
            console.log('- Game loop active:', !!this.lastTime);

            // Forzar una rotación manual para prueba
            if (this.wheelMesh) {
                this.wheelMesh.rotation.z += 0.1;
                console.log('🔄 Rotación manual aplicada');
            }
        };

        console.log('✅ debugGameplay() disponible en consola');
    }

    setWheelSpeed(speed) {
        this.wheelConfig.rotationSpeed = speed;
        this.wheelRotationSpeed = speed;
        console.log('⚙️  Velocidad de rueda cambiada a:', speed, 'rad/seg');
    }

    stopWheel() {
        this.setWheelSpeed(0);
    }

    startWheel(speed = 1.0) {
        this.setWheelSpeed(speed);
    }

    captureCameraPosition() {
        const camera = this.game.sceneManager.currentCamera;
        const controls = this.game.sceneManager.controls;

        const cameraPos = camera.position.clone();
        const cameraTarget = controls.target.clone();

        console.log('🎯 POSICIÓN CÁMARA CAPTURADA:');
        console.log('📍 Posición:', { x: cameraPos.x.toFixed(2), y: cameraPos.y.toFixed(2), z: cameraPos.z.toFixed(2) });
        console.log('🎯 Target:', { x: cameraTarget.x.toFixed(2), y: cameraTarget.y.toFixed(2), z: cameraTarget.z.toFixed(2) });

        const configCode = `camera: {
    position: [${cameraPos.x.toFixed(2)}, ${cameraPos.y.toFixed(2)}, ${cameraPos.z.toFixed(2)}],
    target: [${cameraTarget.x.toFixed(2)}, ${cameraTarget.y.toFixed(2)}, ${cameraTarget.z.toFixed(2)}]
}`;

        try {
            navigator.clipboard.writeText(configCode).then(() => {
                console.log('📋 Configuración copiada al portapapeles!');
            });
        } catch (error) {
            console.log('📋 Copia manualmente este código:');
        }

        console.log('💾 Código para configurar:');
        console.log(configCode);

        return { position: cameraPos, target: cameraTarget };
    }

    setCameraPosition(x, y, z, targetX, targetY, targetZ) {
        const camera = this.game.sceneManager.currentCamera;
        const controls = this.game.sceneManager.controls;

        camera.position.set(x, y, z);
        controls.target.set(targetX, targetY, targetZ);
        controls.update();

        console.log('📷 Cámara reposicionada');
    }

    // Método estático para detectar si estamos en modo gameplay
    static isGameplayMode() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('gameplay') === 'true';
    }

    // Método estático para inicializar como gameplay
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
        await gameplayManager.game.init();

        // Cargar recursos
        await gameplayManager.loadHamsterWheelModel();
        gameplayManager.createTestScene();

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
            background: rgba(0,0,0,0.9);
            color: white;
            padding: 15px;
            border-radius: 10px;
            font-family: Arial, sans-serif;
            font-size: 12px;
            z-index: 10000;
            min-width: 250px;
            border: 2px solid #dc6434;
            backdrop-filter: blur(10px);
        `;

        gameplayUI.innerHTML = `
            <h3 style="margin: 0 0 10px 0; color: #dc6434;">🎮 Gameplay Mode</h3>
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
            let config = JSON.parse(localStorage.getItem('gameplayConfig') || '{}');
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
            let config = JSON.parse(localStorage.getItem('gameplayConfig') || '{}');
            config.wheel = config.wheel || {};
            config.wheel.rotationSpeed = speed;
            localStorage.setItem('gameplayConfig', JSON.stringify(config));

            alert(`✅ Velocidad de rueda aplicada: ${speed} rad/seg`);
        }
    }
}