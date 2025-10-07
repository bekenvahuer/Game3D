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
    }

    async initialize() {
        try {
            console.log('🚀 Iniciando GameConstruct...');

            // Inicializar juego
            this.game = new Game(this.config);
            await this.game.init();

            // Cargar modelo GLTF de la rueda
            await this.loadHamsterWheelModel();

            // Crear escena de prueba
            this.createTestScene();

            // Inicializar controlador de cámara
            this.cameraController = new CameraController(this);
            this.cameraController.initialize();

            // Crear interfaz de control
            this.createControlInterface();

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

    createControlInterface() {
        // Panel de control para la cámara
        const controlPanel = document.createElement('div');
        controlPanel.id = 'camera-control-panel';
        controlPanel.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: rgba(0,0,0,0.8);
            color: white;
            padding: 15px;
            border-radius: 10px;
            font-family: Arial, sans-serif;
            font-size: 12px;
            z-index: 1000;
            min-width: 250px;
            border: 2px solid #00ff00;
        `;

        controlPanel.innerHTML = `
            <h3 style="margin: 0 0 10px 0; color: #00ff00;">🎯 Control de Cámara</h3>
            <div style="margin-bottom: 8px;">
                <strong>Controles:</strong><br>
                WASD/Flechas: Mover marcador<br>
                Espacio: Subir | Shift+Espacio: Bajar<br>
                R: Resetear posición<br>
                Click + Arrastrar: Mover libremente
            </div>
            <div style="margin-bottom: 8px;">
                <button id="toggle-camera-control" style="
                    background: #00ff00; 
                    color: black; 
                    border: none; 
                    padding: 8px 12px; 
                    border-radius: 5px; 
                    cursor: pointer;
                    font-weight: bold;
                ">🎮 Activar Control</button>
            </div>
            <div id="camera-info" style="font-size: 10px; opacity: 0.8;">
                Posición: Calculando...
            </div>
        `;

        document.body.appendChild(controlPanel);

        // Event listener para el botón de control
        document.getElementById('toggle-camera-control').addEventListener('click', () => {
            this.toggleCameraControl();
        });

        // Actualizar información de cámara en tiempo real
        setInterval(() => this.updateCameraInfo(), 100);
    }

    toggleCameraControl() {
        const button = document.getElementById('toggle-camera-control');
        const isActive = this.cameraController.isControlling;

        this.cameraController.setControlling(!isActive);

        button.textContent = !isActive ? '⏸️ Desactivar Control' : '🎮 Activar Control';
        button.style.background = !isActive ? '#ff4444' : '#00ff00';
    }

    updateCameraInfo() {
        const infoElement = document.getElementById('camera-info');
        if (infoElement && this.cameraController.marker) {
            const pos = this.cameraController.marker.position;
            infoElement.innerHTML = `
                Marcador: X:${pos.x.toFixed(1)} Y:${pos.y.toFixed(1)} Z:${pos.z.toFixed(1)}<br>
                Cámara: ${this.cameraController.isControlling ? '🎮 CONTROlando' : '⚙️ Configurando'}
            `;
        }
    }

    async loadHamsterWheelModel() {
        try {
            this.wheelModel = await this.assetLoader.loadGLTF('/assets/models/rueda-hamster.glb',
                (progress) => this.updateLoadingProgress(progress)
            );
        } catch (error) {
            console.error('❌ Error cargando modelo de rueda:', error);
            this.wheelModel = null;
        }
    }

    // ... el resto del código de GameManager se mantiene igual ...
    createTestScene() {
        this.createPlayer();
        this.createHamsterWheel();

        console.log('🎮 Player de prueba creado (cubo rojo)');
        console.log('🎡 Rueda de hamster creada');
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
        if (this.wheelModel) {
            this.createWheelFromGLTF();
        } else {
            this.createProceduralWheel();
        }
    }

    createWheelFromGLTF() {
        console.log('🎯 Usando modelo GLTF para la rueda');

        this.wheelMesh = this.wheelModel.scene.clone();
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
        this.gameLoop();
    }

    gameLoop(currentTime = 0) {
        requestAnimationFrame((time) => this.gameLoop(time));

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

        this.wheelMesh.rotation.z += this.wheelConfig.rotationSpeed * deltaTime;

        if (Math.random() < 0.02) {
            console.log('🎡 Rueda rotando - ángulo:', this.wheelMesh.rotation.z.toFixed(2));
        }
    }

    createNewWindowButton() {
        const button = document.createElement('button');
        button.id = 'new-window-btn';
        button.innerHTML = '🎮 Abrir Vista de Juego';
        button.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            background: linear-gradient(45deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            border-radius: 25px;
            font-family: 'Arial', sans-serif;
            font-size: 14px;
            font-weight: bold;
            cursor: pointer;
            z-index: 1000;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
            transition: all 0.3s ease;
        `;

        button.addEventListener('mouseenter', () => {
            button.style.transform = 'translateY(-2px)';
            button.style.boxShadow = '0 6px 20px rgba(0,0,0,0.3)';
        });

        button.addEventListener('mouseleave', () => {
            button.style.transform = 'translateY(0)';
            button.style.boxShadow = '0 4px 15px rgba(0,0,0,0.2)';
        });

        button.addEventListener('click', () => this.openGameViewWindow());

        document.body.appendChild(button);
    }

    openGameViewWindow() {
        const initialCameraData = this.cameraController ? this.cameraController.getCameraData() : {
            position: [-2, 8, 5],
            target: [0, 5, 0]
        };

        const gameViewConfig = {
            shadows: true,
            lights: {
                ambient: { color: 0x222222, intensity: 0.6 },
                directional: { color: 0xffd700, intensity: 2.5, position: [10, 15, 5] },
                hemisphere: { skyColor: 0x001122, groundColor: 0x003300, intensity: 1.5 },
                fill: { color: 0x0044ff, intensity: 0.5, position: [-5, 8, -3] }
            },
            camera: {
                fov: 60, near: 0.1, far: 1000,
                position: initialCameraData.position,
                target: initialCameraData.target
            },
            showUI: true,
            cameraData: initialCameraData
        };

        const serializedConfig = encodeURIComponent(JSON.stringify(gameViewConfig));

        this.gameplayWindow = window.open('', '_blank',
            'width=1200,height=800,left=100,top=100,menubar=no,toolbar=no,location=no,status=no'
        );

        if (!this.gameplayWindow) {
            alert('Por favor permite ventanas emergentes para esta función');
            return;
        }

        // Guardar referencia global para comunicación
        window.gameplayWindow = this.gameplayWindow;

        this.writeGameViewHTML(this.gameplayWindow, serializedConfig);
        console.log('🪟 Ventana Gameplay abierta');

        // En el script de la ventana gameplay
        window.addEventListener('message', (event) => {
            if (event.data.type === 'CAMERA_UPDATE') {
                const cameraData = event.data.data;

                // Actualizar cámara en tiempo real
                if (window.game && window.game.sceneManager) {
                    const camera = window.game.sceneManager.currentCamera;
                    const controls = window.game.sceneManager.controls;

                    camera.position.set(...cameraData.position);
                    controls.target.set(...cameraData.target);
                    controls.update();

                    console.log('📷 Cámara actualizada desde GameConstruct');
                }
            }
        });
    }

    
    handleGameplayMessage(event) {
        if (event.data.type === 'GAMEPLAY_READY') {
            console.log('🎮 Gameplay listo, enviando datos iniciales...');
            // Enviar datos de cámara iniciales
            if (this.cameraController) {
                this.cameraController.broadcastCameraPosition();
            }
        }
    }

    writeGameViewHTML(newWindow, serializedConfig) {
        newWindow.document.write(this.generateGameViewHTML(serializedConfig));
        newWindow.document.close();
    }

    generateGameViewHTML(serializedConfig) {
        return `<!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>🎮 Vista de Juego - Hamster Wheel</title>
            <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body { 
                    font-family: 'Arial', sans-serif; 
                    background: #0a0a0a;
                    overflow: hidden;
                    color: white;
                }
                
                #game-container {
                    position: relative;
                    width: 100vw;
                    height: 100vh;
                }
                
                #ui-overlay {
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    pointer-events: none;
                    z-index: 10;
                }
                
                .game-ui {
                    position: absolute;
                    background: rgba(0, 0, 0, 0.7);
                    border: 2px solid #00ff88;
                    border-radius: 10px;
                    padding: 15px;
                    backdrop-filter: blur(10px);
                }
                
                #score-panel {
                    top: 20px;
                    left: 20px;
                    min-width: 200px;
                }
                
                #stats-panel {
                    top: 20px;
                    right: 20px;
                    min-width: 180px;
                }
                
                #powerups-panel {
                    bottom: 20px;
                    left: 20px;
                    min-width: 220px;
                }
                
                .ui-title {
                    color: #00ff88;
                    font-size: 14px;
                    margin-bottom: 8px;
                    font-weight: bold;
                }
                
                .ui-value {
                    font-size: 18px;
                    font-weight: bold;
                    margin: 5px 0;
                }
                
                .powerup-item {
                    display: flex;
                    align-items: center;
                    margin: 5px 0;
                    font-size: 12px;
                }
                
                .powerup-icon {
                    width: 12px;
                    height: 12px;
                    border-radius: 50%;
                    margin-right: 8px;
                }
                
                .speed-boost { background: #ff4444; }
                .time-freeze { background: #4444ff; }
                .double-points { background: #ffff44; }
                
                #loading-screen {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: #0a0a0a;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: center;
                    z-index: 1000;
                    font-family: 'Arial', sans-serif;
                }
                
                .loading-spinner {
                    width: 50px;
                    height: 50px;
                    border: 5px solid #333;
                    border-top: 5px solid #00ff88;
                    border-radius: 50%;
                    animation: spin 1s linear infinite;
                    margin-bottom: 20px;
                }
                
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
                
                .loading-text {
                    color: #00ff88;
                    font-size: 18px;
                    font-weight: bold;
                }
            </style>
        </head>
        <body>
            <div id="loading-screen">
                <div class="loading-spinner"></div>
                <div class="loading-text">Cargando Vista de Juego...</div>
            </div>
            
            <div id="game-container"></div>
            
            <div id="ui-overlay">
                <div id="score-panel" class="game-ui">
                    <div class="ui-title">PUNTAJE</div>
                    <div class="ui-value" id="score-value">0</div>
                    <div class="ui-title">MÁXIMO</div>
                    <div class="ui-value" id="high-score-value">0</div>
                </div>
                
                <div id="stats-panel" class="game-ui">
                    <div class="ui-title">ESTADÍSTICAS</div>
                    <div>Vidas: <span id="lives-value">3</span></div>
                    <div>Nivel: <span id="level-value">1</span></div>
                    <div>Velocidad: <span id="speed-value">1.0x</span></div>
                </div>
                
                <div id="powerups-panel" class="game-ui">
                    <div class="ui-title">POWER-UPS ACTIVOS</div>
                    <div id="powerups-list">
                        <div class="powerup-item">
                            <div class="powerup-icon speed-boost"></div>
                            <span>Velocidad ++</span>
                        </div>
                        <div class="powerup-item">
                            <div class="powerup-icon double-points"></div>
                            <span>Puntos Dobles</span>
                        </div>
                    </div>
                </div>
            </div>

            <script type="module">
                const script = document.createElement('script');
                script.type = 'importmap';
                script.textContent = JSON.stringify({
                    "imports": {
                        "three": "https://unpkg.com/three@0.158.0/build/three.module.js",
                        "three/addons/": "https://unpkg.com/three@0.158.0/examples/jsm/"
                    }
                });
                document.head.appendChild(script);

                setTimeout(async () => {
                    try {
                        const configParam = '${serializedConfig}';
                        const gameConfig = JSON.parse(decodeURIComponent(configParam));
                        
                        console.log('🎮 Vista de juego iniciada con configuración:', gameConfig);
                        
                        setTimeout(() => {
                            const loadingScreen = document.getElementById('loading-screen');
                            if (loadingScreen) {
                                loadingScreen.style.opacity = '0';
                                setTimeout(() => {
                                    loadingScreen.style.display = 'none';
                                }, 500);
                            }
                        }, 2000);
                        
                    } catch (error) {
                        console.error('❌ Error iniciando vista de juego:', error);
                        document.getElementById('loading-screen').innerHTML = 
                            '<div style="color: #ff4444;">Error cargando el juego</div>';
                    }
                }, 100);
            </script>
        </body>
        </html>`;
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
        // Funciones para debugging desde consola
        window.captureCameraPosition = () => this.captureCameraPosition();
        window.setCameraPosition = (x, y, z, targetX, targetY, targetZ) =>
            this.setCameraPosition(x, y, z, targetX, targetY, targetZ);

        // Acceso a instancias para debugging
        window.game = this.game;
        window.player = this.playerMesh;
        window.wheel = this.wheelMesh;
        window.wheelConfig = this.wheelConfig;

        // Funciones de control de rueda
        window.setWheelSpeed = (speed) => this.setWheelSpeed(speed);
        window.stopWheel = () => this.stopWheel();
        window.startWheel = (speed = 1.0) => this.startWheel(speed);
    }

    // Funciones de control de rueda
    setWheelSpeed(speed) {
        this.wheelConfig.rotationSpeed = speed;
        console.log('⚙️  Velocidad de rueda cambiada a:', speed, 'rad/seg');
    }

    stopWheel() {
        this.setWheelSpeed(0);
    }

    startWheel(speed = 1.0) {
        this.setWheelSpeed(speed);
    }

    // Funciones de cámara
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
}