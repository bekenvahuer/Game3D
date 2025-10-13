// 📁 src/game/SceneManager.js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class SceneManager {
    constructor(game) {
        this.game = game;
        this.config = game.config;

        this.scenes = new Map();
        this.currentSceneName = null;
        this.currentScene = null;
        this.currentCamera = null;
        this.controls = null;

        this.lights = new Map();
    }

    async createDefaultScene() {
        const sceneName = 'main';

        // Crear nueva escena
        const scene = new THREE.Scene();
        scene.name = sceneName;

        // ✅ DETECTAR MODO GAMEPLAY Y LEER CONFIGURACIÓN GUARDADA
        const urlParams = new URLSearchParams(window.location.search);
        const isGameplay = urlParams.get('gameplay') === 'true';
        const configString = urlParams.get('config');

        // 1️⃣ Leer configuración guardada en localStorage
        let savedConfig = null;
        try {
            const saved = localStorage.getItem('gameplayConfig');
            if (saved) {
                savedConfig = JSON.parse(saved);
                console.log('💾 Configuración local encontrada:', savedConfig);

                // 🔥 GUARDAR LA CONFIGURACIÓN COMPLETA PARA USO POSTERIOR
                this.savedGameplayConfig = savedConfig;
            }
        } catch (e) {
            console.warn('⚠️ No se pudo leer gameplayConfig del almacenamiento local:', e);
        }



        // 2️⃣ Si es modo gameplay y hay config en la URL, usarla como base
        let gameplayConfig = {};
        if (isGameplay && configString) {
            gameplayConfig = JSON.parse(decodeURIComponent(configString));
            console.log('🎮 Configuración de gameplay cargada desde URL:', gameplayConfig);

            // 🔥 COMBINAR CON CONFIGURACIÓN DE LOCALSTORAGE
            if (savedConfig) {
                gameplayConfig = {
                    ...gameplayConfig,
                    wheel: savedConfig.wheel || gameplayConfig.wheel,
                    environment: savedConfig.environment || gameplayConfig.environment
                };
                console.log('🔄 Configuración combinada:', gameplayConfig);
            }
        }

        // 🔥 OCULTAR SIDE-PANEL EN MODO GAMEPLAY
        if (isGameplay) {
            const sidePanel = document.getElementById('side-panel');
            if (sidePanel) {
                sidePanel.style.display = 'none';
                console.log('🎮 Modo gameplay - Side panel oculto');
            }
        }

        // 3️⃣ Determinar color de fondo en orden de prioridad:
        //    1. Valor guardado en localStorage
        //    2. Valor en config de la URL  
        //    3. Valor por defecto
        const bgColor =
            savedConfig?.environment?.backgroundColor ??
            gameplayConfig?.environment?.backgroundColor ??
            0x1a1a2e;

        // Aplicar color de fondo
        scene.background = new THREE.Color(bgColor);

        // 🔥 GUARDAR CONFIGURACIÓN DE RUEDA PARA USO EN GAMEMANAGER
        if (savedConfig?.wheel) {
            scene.userData = scene.userData || {};
            scene.userData.wheelConfig = savedConfig.wheel;
            console.log('🎡 Configuración de rueda cargada:', savedConfig.wheel);
        }

        // Log amigable según contexto
        if (savedConfig?.environment?.backgroundColor) {
            console.log(`💾 Fondo restaurado desde almacenamiento local: ${bgColor}`);
        } else if (isGameplay && configString) {
            console.log(`🎮 Modo Gameplay - Fondo configurado: ${bgColor}`);
        } else {
            console.log('🏠 Modo Principal - Fondo original');
        }

        // Configurar cámara
        const camera = this.setupCamera();

        // Configurar controles de cámara
        this.setupCameraControls(camera);

        // Configurar luces
        this.setupLights(scene);

        // Crear entorno básico
        this.createBasicEnvironment(scene);

        // Registrar escena
        this.scenes.set(sceneName, { scene, camera });
        this.setCurrentScene(sceneName);

        console.log('🎭 Escena principal creada');

        return { scene, camera };
    }


    setupCamera() {
        const config = this.config.camera;
        const camera = new THREE.PerspectiveCamera(
            config.fov,
            window.innerWidth / window.innerHeight,
            config.near,
            config.far
        );

        camera.position.set(...config.position);
        this.currentCamera = camera;

        return camera;
    }

    setupCameraControls(camera) {
        this.controls = new OrbitControls(camera, this.game.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.screenSpacePanning = true;
        this.controls.minDistance = 1;
        this.controls.maxDistance = 100;

        console.log('📷 Controles de cámara configurados');
    }

    setupLights(scene) {
        // ✅ DETECTAR CONFIGURACIÓN DE GAMEPLAY
        const urlParams = new URLSearchParams(window.location.search);
        const isGameplay = urlParams.get('gameplay') === 'true';
        const configString = urlParams.get('config');

        let lightsConfig = this.config.lights;

        if (isGameplay && configString) {
            const gameplayConfig = JSON.parse(decodeURIComponent(configString));
            lightsConfig = gameplayConfig.lights || this.config.lights;
            console.log('🎮 Usando configuración de luces para gameplay');
        }

        // Luz ambiental
        if (lightsConfig.ambient) {
            const ambientLight = new THREE.AmbientLight(
                lightsConfig.ambient.color,
                lightsConfig.ambient.intensity
            );
            scene.add(ambientLight);
            this.lights.set('ambient', ambientLight);
        }

        // Luz direccional (sol)
        if (lightsConfig.directional) {
            const directionalLight = new THREE.DirectionalLight(
                lightsConfig.directional.color,
                lightsConfig.directional.intensity
            );
            directionalLight.position.set(...lightsConfig.directional.position);
            directionalLight.castShadow = this.config.shadows;

            if (this.config.shadows) {
                this.configureShadows(directionalLight);
            }

            scene.add(directionalLight);
            this.lights.set('directional', directionalLight);
        }

        // Luz hemisférica (cielo/suelo)
        if (lightsConfig.hemisphere) {
            const hemisphereLight = new THREE.HemisphereLight(
                lightsConfig.hemisphere.skyColor,
                lightsConfig.hemisphere.groundColor,
                lightsConfig.hemisphere.intensity
            );
            scene.add(hemisphereLight);
            this.lights.set('hemisphere', hemisphereLight);
        }

        console.log('💡 Sistema de luces configurado:', Array.from(this.lights.keys()));
    }

    configureShadows(light) {
        light.shadow.mapSize.width = 2048;
        light.shadow.mapSize.height = 2048;
        light.shadow.camera.near = 0.5;
        light.shadow.camera.far = 50;
        light.shadow.camera.left = -20;
        light.shadow.camera.right = 20;
        light.shadow.camera.top = 20;
        light.shadow.camera.bottom = -20;
    }

    createBasicEnvironment(scene) {
        // Piso
        const floorGeometry = new THREE.PlaneGeometry(20, 20);
        const floorMaterial = new THREE.MeshStandardMaterial({
            color: 0x333333,
            roughness: 0.8,
            metalness: 0.2
        });
        const floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.1;
        floor.receiveShadow = true;
        scene.add(floor);

        // Grid helper para referencia
        const gridHelper = new THREE.GridHelper(20, 20, 0x444444, 0x222222);
        scene.add(gridHelper);

        // Ejes de coordenadas
        const axesHelper = new THREE.AxesHelper(5);
        scene.add(axesHelper);

        console.log('🏞️ Entorno básico creado');
    }

    // Método para crear escena específica para vista de juego
    createGameViewScene(config) {
        const sceneName = 'game-view';

        // Crear nueva escena con configuración específica
        const scene = new THREE.Scene();
        scene.name = sceneName;
        scene.background = new THREE.Color(0xceb6f5); // Fondo azul oscuro

        // Configurar cámara con valores de game view
        const camera = this.setupGameViewCamera(config);

        // Configurar controles de cámara (más restrictivos para gameplay)
        this.setupGameViewControls(camera);

        // Configurar luces específicas para game view
        this.setupGameViewLights(scene, config);

        // Crear entorno de juego (más minimalista)
        this.createGameEnvironment(scene);

        // Registrar escena
        this.scenes.set(sceneName, { scene, camera });

        console.log('🎮 Escena de vista de juego creada');

        return { scene, camera };
    }

    setupGameViewCamera(config) {
        const cameraConfig = config.camera;
        const camera = new THREE.PerspectiveCamera(
            cameraConfig.fov,
            window.innerWidth / window.innerHeight,
            cameraConfig.near,
            cameraConfig.far
        );

        camera.position.set(...cameraConfig.position);

        return camera;
    }

    setupGameViewControls(camera) {
        this.controls = new OrbitControls(camera, this.game.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.screenSpacePanning = false;
        this.controls.minDistance = 3;
        this.controls.maxDistance = 15;
        this.controls.maxPolarAngle = Math.PI / 2; // Limitar ángulo vertical

        console.log('🎮 Controles de cámara para juego configurados');
    }

    setupGameViewLights(scene, config) {
        const lightsConfig = config.lights;

        // Limpiar luces existentes
        this.lights.forEach(light => {
            if (light.parent) light.parent.remove(light);
        });
        this.lights.clear();

        // Configurar nuevas luces según la configuración de game view
        if (lightsConfig.ambient) {
            const ambientLight = new THREE.AmbientLight(
                lightsConfig.ambient.color,
                lightsConfig.ambient.intensity
            );
            scene.add(ambientLight);
            this.lights.set('ambient', ambientLight);
        }

        if (lightsConfig.directional) {
            const directionalLight = new THREE.DirectionalLight(
                lightsConfig.directional.color,
                lightsConfig.directional.intensity
            );
            directionalLight.position.set(...lightsConfig.directional.position);
            directionalLight.castShadow = config.shadows;

            if (config.shadows) {
                this.configureGameViewShadows(directionalLight);
            }

            scene.add(directionalLight);
            this.lights.set('directional', directionalLight);
        }

        // ... resto de luces similar al método original pero con config de game view
    }

    createGameEnvironment(scene) {
        // Piso para game view (más pequeño y con mejor textura)
        const floorGeometry = new THREE.PlaneGeometry(15, 15);
        const floorMaterial = new THREE.MeshStandardMaterial({
            color: 0x1a3a1a, // Verde oscuro
            roughness: 0.9,
            metalness: 0.1
        });
        const floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.1;
        floor.receiveShadow = true;
        scene.add(floor);

        // Grid helper más sutil
        const gridHelper = new THREE.GridHelper(15, 15, 0x224422, 0x113311);
        scene.add(gridHelper);

        console.log('🏞️ Entorno de juego creado');
    }

    // Gestión de escenas
    addScene(name, sceneData) {
        this.scenes.set(name, sceneData);
        console.log(`➕ Escena agregada: ${name}`);
    }

    setCurrentScene(name) {
        if (!this.scenes.has(name)) {
            console.error(`❌ Escena no encontrada: ${name}`);
            return false;
        }

        const sceneData = this.scenes.get(name);
        this.currentSceneName = name;
        this.currentScene = sceneData.scene;
        this.currentCamera = sceneData.camera;

        if (this.controls && sceneData.camera) {
            this.controls.object = sceneData.camera;
        }

        console.log(`🎭 Escena activa: ${name}`);
        return true;
    }

    getScene(name) {
        return this.scenes.get(name);
    }

    // Métodos de actualización
    update(deltaTime) {
        if (this.controls) {
            this.controls.update();
        }

        // Aquí se pueden agregar actualizaciones específicas de la escena
        if (this.currentScene.userData && this.currentScene.userData.update) {
            this.currentScene.userData.update(deltaTime);
        }
    }

    // Métodos de utilidad para ajustes en tiempo real
    setLightIntensity(lightType, intensity) {
        const light = this.lights.get(lightType);
        if (light) {
            light.intensity = intensity;
            console.log(`💡 Intensidad de ${lightType} cambiada a: ${intensity}`);
        }
    }

    setLightColor(lightType, color) {
        const light = this.lights.get(lightType);
        if (light) {
            light.color.set(color);
            console.log(`🎨 Color de ${lightType} cambiado a: ${color}`);
        }
    }

    setCameraPosition(x, y, z) {
        if (this.currentCamera) {
            this.currentCamera.position.set(x, y, z);
            console.log(`📷 Cámara movida a: [${x}, ${y}, ${z}]`);
        }
    }

    setCameraTarget(x, y, z) {
        if (this.controls) {
            this.controls.target.set(x, y, z);
            console.log(`🎯 Target de cámara movido a: [${x}, ${y}, ${z}]`);
        }
    }

    // Permitir cambiar el color de fondo y guardar en localStorage
    setBackgroundColor(color) {
        if (!this.currentScene) {
            console.warn('⚠️ No hay escena activa para cambiar el color de fondo.');
            return;
        }

        // Aplicar color a la escena actual
        this.currentScene.background = new THREE.Color(color);
        console.log(`🎨 Fondo cambiado dinámicamente a: ${color}`);

        // Leer configuración actual del almacenamiento local (si existe)
        let config = {};
        try {
            const stored = localStorage.getItem('gameplayConfig');
            if (stored) config = JSON.parse(stored);
        } catch (e) {
            console.warn('⚠️ No se pudo leer gameplayConfig existente:', e);
        }

        // Actualizar y guardar nuevo color
        config.environment = config.environment || {};
        config.environment.backgroundColor = color;

        localStorage.setItem('gameplayConfig', JSON.stringify(config));
        console.log('💾 Configuración guardada en localStorage');
    }


    // Cleanup
    dispose() {
        this.scenes.forEach((sceneData, name) => {
            sceneData.scene.traverse(object => {
                if (object.isMesh) {
                    object.geometry.dispose();
                    if (object.material) {
                        if (Array.isArray(object.material)) {
                            object.material.forEach(material => material.dispose());
                        } else {
                            object.material.dispose();
                        }
                    }
                }
            });
        });

        this.scenes.clear();

        if (this.controls) {
            this.controls.dispose();
        }

        console.log('🧹 SceneManager limpiado');
    }
}