// 📁 src/game/Game.js
import * as THREE from 'three';
import { SceneManager } from './SceneManager.js';
import { InputManager } from '../systems/InputManager.js';
import { AssetLoader } from '../utils/AssetLoader.js';

export class Game {
    constructor(config = {}) {
        // Configuración ajustable
        this.config = {
            // Renderer
            antialias: true,
            alpha: false,
            shadows: true,
            pixelRatio: Math.min(window.devicePixelRatio, 2),

            // Física
            gravity: -9.81,

            // Luces (valores por defecto)
            lights: {
                ambient: { color: 0x404040, intensity: 0.6 },
                directional: { color: 0xffffff, intensity: 1.0, position: [10, 10, 5] },
                hemisphere: { skyColor: 0x87CEEB, groundColor: 0x333333, intensity: 0.6 }
            },

            // Cámara
            camera: {
                fov: 75,
                near: 0.1,
                far: 1000,
                position: [0, 5, 10]
            },

            // Override con configuración personalizada
            ...config
        };

        // Sistemas core
        this.sceneManager = new SceneManager(this);
        this.inputManager = new InputManager();
        this.assetLoader = new AssetLoader(); // AssetLoader ya está inicializado en el constructor

        // Estado del juego
        this.isRunning = false;
        this.clock = new THREE.Clock();

        // Para acceso global
        window.game = this;

        console.log('🎮 Game inicializado con configuración:', this.config);

        // 🔥 Exponer el SceneManager globalmente para depuración
        window.sceneManager = this.sceneManager;
    }

    async init() {
        try {
            console.log('🚀 Iniciando juego...');

            // Inicializar renderer
            this.setupRenderer();

            // Inicializar sistemas (AssetLoader no necesita init())
            this.inputManager.init();

            // Crear escena inicial
            const sceneData = await this.sceneManager.createDefaultScene();

            // Inicializar sistemas de física y colisiones en la escena
            await this.initializeGameSystems(sceneData.scene);

            // Iniciar game loop
            this.start();

            console.log('✅ Juego inicializado correctamente');

        } catch (error) {
            console.error('❌ Error inicializando juego:', error);
            throw error; // Propagar el error para manejarlo en GameManager
        }
    }

    async initializeGameSystems(scene) {
        try {
            // Importar sistemas dinámicamente para evitar circular dependencies
            const { PhysicsSystem } = await import('../systems/PhysicsSystem.js');
            const { CollisionSystem } = await import('../systems/CollisionSystem.js');

            // Inicializar sistemas de física y colisiones
            const physicsSystem = new PhysicsSystem();
            const collisionSystem = new CollisionSystem();

            // Guardar referencias en userData de la escena para acceso fácil
            scene.userData.physicsSystem = physicsSystem;
            scene.userData.collisionSystem = collisionSystem;

            console.log('⚡ Sistemas de juego inicializados');

        } catch (error) {
            console.error('❌ Error inicializando sistemas de juego:', error);
        }
    }

    setupRenderer() {
        // Crear renderer con configuración
        this.renderer = new THREE.WebGLRenderer({
            antialias: this.config.antialias,
            alpha: this.config.alpha
        });

        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(this.config.pixelRatio);

        // Configuraciones avanzadas del renderer
        this.renderer.physicallyCorrectLights = true;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;

        if (this.config.shadows) {
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        }

        // Agregar canvas al DOM
        const container = document.getElementById('canvas-container') || document.body;
        container.appendChild(this.renderer.domElement);

        console.log('🎨 Renderer configurado');
    }

    get currentScene() {
        return this.sceneManager.currentScene;
    }

    get currentCamera() {
        return this.sceneManager.currentCamera;
    }

    // Métodos públicos para control del juego
    start() {
        if (this.isRunning) return;

        this.isRunning = true;
        this.gameLoop();
        console.log('▶️ Game loop iniciado');
    }

    pause() {
        this.isRunning = false;
        console.log('⏸️ Juego pausado');
    }

    resume() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.gameLoop();
        console.log('▶️ Juego reanudado');
    }

    gameLoop() {
        if (!this.isRunning) return;

        requestAnimationFrame(() => this.gameLoop());

        const deltaTime = Math.min(this.clock.getDelta(), 0.1); // Evitar deltaTime extremos

        // Actualizar sistemas
        this.inputManager.update(deltaTime);
        this.sceneManager.update(deltaTime);

        // Renderizar escena actual
        if (this.currentScene && this.currentCamera) {
            this.renderer.render(this.currentScene, this.currentCamera);
        }
    }

    // Métodos de utilidad para desarrolladores
    setLightIntensity(lightType, intensity) {
        this.sceneManager.setLightIntensity(lightType, intensity);
    }

    setCameraPosition(x, y, z) {
        this.sceneManager.setCameraPosition(x, y, z);
    }

    addObjectToScene(object) {
        this.currentScene.add(object);
    }

    removeObjectFromScene(object) {
        this.currentScene.remove(object);
    }

    // Manejo de resize
    onWindowResize() {
        if (this.currentCamera) {
            this.currentCamera.aspect = window.innerWidth / window.innerHeight;
            this.currentCamera.updateProjectionMatrix();
        }
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    // Cleanup
    dispose() {
        this.isRunning = false;
        this.sceneManager.dispose();
        this.renderer.dispose();
        console.log('🧹 Juego limpiado');
    }
}

// Configuración rápida para diferentes tipos de juego
Game.configs = {
    // Para juegos de plataforma
    PLATFORMER: {
        gravity: -15,
        camera: {
            fov: 60,
            position: [0, 5, 12]
        },
        lights: {
            ambient: { intensity: 0.8 },
            directional: { intensity: 1.2 }
        }
    },

    // Para juegos FPS
    FPS: {
        camera: {
            fov: 90,
            position: [0, 1.7, 0]
        },
        lights: {
            ambient: { intensity: 0.4 },
            directional: { intensity: 0.8 }
        }
    },

    // Para juegos de coches
    RACING: {
        gravity: -20,
        camera: {
            fov: 65,
            position: [0, 3, 8]
        }
    },

    // Para juegos low-poly/stylized
    STYLIZED: {
        lights: {
            ambient: { color: 0x88ccff, intensity: 0.7 },
            directional: { color: 0xffaa33, intensity: 0.9 }
        }
    }
};