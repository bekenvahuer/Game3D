// 📁 src/main.js
import * as THREE from 'three';
import { Game } from './game/Game.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Configuración para nuestro juego de hamster
const gameConfig = {
    shadows: true,
    lights: {
        // Luz ambiental más cálida y suave
        ambient: {
            color: 0x404040,
            intensity: 1.0
        },

        // Luz principal direccional (como el sol)
        directional: {
            color: 0xfff4e6, // Color más cálido (blanco amarillento)
            intensity: 2.0,   // Más intensidad
            position: [15, 20, 10] // Posición más alta y lateral
        },

        // Luz hemisférica para mejor iluminación global
        hemisphere: {
            skyColor: 0x87CEEB,    // Azul cielo
            groundColor: 0x8B4513, // Marrón tierra
            intensity: 2.0
        },

        // NUEVO: Luz de relleno para eliminar sombras oscuras
        fill: {
            color: 0x4cc9f0,       // Azul claro
            intensity: 0.3,
            position: [-10, 10, -5] // Desde el lado opuesto
        }
    },
    camera: {
        fov: 50,
        near: 0.1,
        far: 1000,
        position: [-3.10, 9, 0.05],
        target: [10, 9, 9]
    }
};

// Variables globales para el estado del juego
let gameInstance = null;
let playerMesh = null;
let wheelModel = null;
let wheelMesh = null;

// Configuración de la rueda
const wheelConfig = {
    rotationSpeed: 1.0, // Rotación constante en radianes/segundo
    wheelRadius: 4,     // Radio para cálculos de posición del player
    wheelHeight: 4,     // Altura del centro de la rueda
};

document.addEventListener('DOMContentLoaded', async () => {
    try {
        console.log('🚀 Iniciando prueba de la plantilla Three.js...');

        // Inicializar juego
        gameInstance = new Game(gameConfig);
        await gameInstance.init();

        // Cargar modelo GLTF de la rueda
        await loadHamsterWheelModel();

        // Crear prueba del player y rueda
        createTestScene(gameInstance);

        // Ocultar loading screen
        hideLoadingScreen();

        // Manejar resize
        window.addEventListener('resize', () => gameInstance.onWindowResize());

        // Iniciar nuestro propio game loop para el movimiento
        startCustomGameLoop();

        console.log('✅ Prueba lista! Usa "game" en la consola para controles');
        console.log('🎮 Controles: A/D o Flechas para mover al player lateralmente');
        console.log('⚙️  Rueda gira constantemente simulando camino infinito');

    } catch (error) {
        console.error('❌ Error en la prueba:', error);
        hideLoadingScreen();
    }
});

// Versión alternativa con matriz de transformación
async function loadHamsterWheelModel() {
    return new Promise((resolve, reject) => {
        const loader = new GLTFLoader();

        console.log('📦 Cargando modelo: rueda-hamster.glb');

        loader.load(
            '/assets/models/rueda-hamster.glb',
            (gltf) => {
                console.log('✅ Modelo GLTF cargado:', gltf);

                // Crear matriz de transformación para X→X, Y→Z, Z→Y
                const transformMatrix = new THREE.Matrix4();

                // Matriz de permutación de ejes:
                // [1, 0, 0, 0]  -> X se mantiene en X
                // [0, 0, 1, 0]  -> Y va a Z  
                // [0, 1, 0, 0]  -> Z va a Y
                // [0, 0, 0, 1]
                transformMatrix.set(
                    1, 0, 0, 0,
                    0, 1, 0, 0,
                    0, 0, 1, 0,
                    0, 0, 0, 1
                );

                // Aplicar la transformación a toda la escena
                gltf.scene.traverse((child) => {
                    if (child.isMesh) {
                        child.geometry.applyMatrix4(transformMatrix);
                    }
                });

                wheelModel = gltf;
                console.log('🔄 Ejes transformados usando matriz: X→X, Y→Z, Z→Y');
                resolve(gltf);
            },
            (progress) => {
                const percent = progress.lengthComputable
                    ? (progress.loaded / progress.total * 100).toFixed(1)
                    : 0;
                updateLoadingProgress(percent);
                console.log(`📦 Cargando modelo: ${percent}%`);
            },
            (error) => {
                console.error('❌ Error cargando modelo GLTF:', error);
                wheelModel = null;
                resolve(null);
            }
        );
    });
}

// Función para actualizar progreso de carga
function updateLoadingProgress(percent) {
    const progressBar = document.querySelector('.progress');
    const loadingText = document.querySelector('.loading-text');

    if (progressBar) {
        progressBar.style.width = `${percent}%`;
    }

    if (loadingText) {
        loadingText.textContent = `${percent}%`;
    }
}

// Función para ocultar el loading screen
function hideLoadingScreen() {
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

// Función para crear la escena de prueba - ACTUALIZADA
function createTestScene(game) {
    // Crear player simple (cubo alargado)
    const playerGeometry = new THREE.BoxGeometry(0.3, 1, 0.3);
    const playerMaterial = new THREE.MeshStandardMaterial({
        color: 0xff0000,
        metalness: 0.3,
        roughness: 0.7
    });
    playerMesh = new THREE.Mesh(playerGeometry, playerMaterial);
    playerMesh.castShadow = true;
    playerMesh.receiveShadow = true;
    playerMesh.name = "Player";

    // POSICIONAR PLAYER: Movimiento recto a altura fija
    // En lugar del arco circular, posición recta sobre la rueda
    playerMesh.position.set(-1, wheelConfig.wheelHeight + playerConfig.baseHeight, 0);

    // Agregar a la escena
    game.addObjectToScene(playerMesh);

    // Crear rueda (GLTF o procedural)
    createHamsterWheel(game);

    console.log('🎮 Player de prueba creado (cubo rojo)');
    console.log('🎡 Rueda de hamster creada');
    console.log('⚙️  Configuración player:', playerConfig);
    console.log('📍 Player posición inicial:', playerMesh.position);
}

function createHamsterWheel(game) {
    if (wheelModel) {
        // Usar modelo GLTF cargado
        console.log('🎯 Usando modelo GLTF para la rueda');
        createWheelFromGLTF(game);
    } else {
        // Usar rueda procedural como fallback
        console.log('🎯 Usando rueda procedural');
        createProceduralWheel(game);
    }
}

function createWheelFromGLTF(game) {
    // Clonar el modelo para no modificar el original
    wheelMesh = wheelModel.scene.clone();
    wheelMesh.name = "HamsterWheelGLTF";

    // Configurar el modelo
    wheelMesh.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;

            // Mejorar materiales si es necesario
            if (child.material) {
                child.material.metalness = 0.2;
                child.material.roughness = 0.8;
            }
        }
    });

    // Calcular bounding box para escalar apropiadamente
    const bbox = new THREE.Box3().setFromObject(wheelMesh);
    const size = bbox.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);

    // Escalar a un tamaño razonable (ajusta según tu modelo)
    const targetSize = 8;
    const scale = targetSize / maxDim;
    wheelMesh.scale.setScalar(scale);

    // NOTA: Ya no necesitamos rotar porque la transformación se aplicó al cargar
    // La rueda ahora debería estar orientada correctamente en Y-up

    // Posicionar la rueda
    wheelMesh.position.set(0, wheelConfig.wheelHeight, 0);

    console.log('📐 Modelo GLTF configurado:', {
        tamañoOriginal: maxDim,
        escalaAplicada: scale,
        tamañoFinal: maxDim * scale,
        ejes: 'X→X, Y→Z, Z→Y',
        posición: `Y: ${wheelConfig.wheelHeight}`
    });

    // Agregar a la escena
    game.addObjectToScene(wheelMesh);
}

function createProceduralWheel(game) {
    const wheelRadius = wheelConfig.wheelRadius;

    // Grupo para la rueda
    const wheelGroup = new THREE.Group();
    wheelGroup.name = "HamsterWheelProcedural";

    // Rueda exterior (toro) - ya orientada correctamente en Y-up
    const wheelGeometry = new THREE.TorusGeometry(wheelRadius, 0.2, 16, 32);
    const wheelMaterial = new THREE.MeshStandardMaterial({
        color: 0x8B4513,
        metalness: 0.2,
        roughness: 0.8
    });
    wheelMesh = new THREE.Mesh(wheelGeometry, wheelMaterial);
    wheelMesh.castShadow = true;
    wheelMesh.receiveShadow = true;

    // Rayos de la rueda
    const spokeGeometry = new THREE.CylinderGeometry(0.05, 0.05, wheelRadius * 2, 8);
    const spokeMaterial = new THREE.MeshStandardMaterial({ color: 0xD2691E });

    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const spoke = new THREE.Mesh(spokeGeometry, spokeMaterial);
        spoke.rotation.z = angle;
        spoke.castShadow = true;
        wheelMesh.add(spoke);
    }

    // Plataformas para caminar
    const platformGeometry = new THREE.BoxGeometry(0.8, 0.1, 0.8);
    const platformMaterial = new THREE.MeshStandardMaterial({ color: 0x696969 });

    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const platform = new THREE.Mesh(platformGeometry, platformMaterial);
        platform.rotation.z = angle;
        platform.position.x = Math.cos(angle) * (wheelRadius - 0.5);
        platform.position.y = Math.sin(angle) * (wheelRadius - 0.5);
        platform.castShadow = true;
        platform.receiveShadow = true;
        wheelMesh.add(platform);
    }

    wheelGroup.add(wheelMesh);
    wheelGroup.position.y = wheelConfig.wheelHeight;

    // Agregar a la escena
    game.addObjectToScene(wheelGroup);

    console.log('🎡 Rueda procedural creada con radio:', wheelRadius);
}

// Nuestro propio game loop para el movimiento
function startCustomGameLoop() {
    let lastTime = 0;

    function gameLoop(currentTime = 0) {
        requestAnimationFrame(gameLoop);

        // Calcular deltaTime para movimiento suave
        const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.1); // en segundos
        lastTime = currentTime;

        if (gameInstance && playerMesh && wheelMesh) {
            updatePlayerMovement(deltaTime);
            updateWheelRotation(deltaTime);
        }
    }

    gameLoop();
}

// Función de movimiento del player - MOVIMIENTO EN EJE Z
function updatePlayerMovement(deltaTime) {
    if (!playerMesh || !gameInstance.inputManager) return;

    const movement = gameInstance.inputManager.getMovement();

    // MOVIMIENTO FRONTAL/BACK (eje Z) - En lugar del eje X
    playerMesh.position.z += movement.x * playerConfig.speed * deltaTime;

    // Limitar movimiento dentro del rango permitido (ahora en Z)
    playerMesh.position.z = THREE.MathUtils.clamp(
        playerMesh.position.z,
        -playerConfig.movementRange,
        playerConfig.movementRange
    );

    // MOVIMIENTO VERTICAL (eje Y) - Con teclas W/S o joystick vertical
    playerMesh.position.y += movement.y * playerConfig.speed * deltaTime;

    // Limitar altura vertical (evitar que se vaya muy arriba o abajo)
    const minHeight = wheelConfig.wheelHeight + 0.5; // Mínimo: justo sobre la rueda
    const maxHeight = wheelConfig.wheelHeight + 3.0; // Máximo: bastante arriba
    playerMesh.position.y = THREE.MathUtils.clamp(
        playerMesh.position.y,
        minHeight,
        maxHeight
    );

    // Rotar player hacia la dirección del movimiento frontal/back
    if (movement.x !== 0) {
        // Ahora rotamos basado en movimiento Z (adelante/atrás)
        playerMesh.rotation.y = movement.x > 0 ? 0 : Math.PI;
    }

    // Debug: mostrar posición del player (ocasionalmente)
    if ((movement.x !== 0 || movement.y !== 0) && Math.random() < 0.1) {
        console.log('🎮 Player moviéndose:', {
            x: playerMesh.position.x.toFixed(2),
            y: playerMesh.position.y.toFixed(2),
            z: playerMesh.position.z.toFixed(2), // ← NUEVO
            frontal: movement.x.toFixed(2),      // ← CAMBIADO de "lateral" a "frontal"
            vertical: movement.y.toFixed(2)
        });
    }
}

// Función para capturar posición de cámara actual
function captureCameraPosition() {
    const camera = gameInstance.sceneManager.currentCamera;
    const controls = gameInstance.sceneManager.controls;

    const cameraPos = camera.position.clone();
    const cameraTarget = controls.target.clone();

    console.log('🎯 POSICIÓN CÁMARA CAPTURADA:');
    console.log('📍 Posición:', {
        x: cameraPos.x.toFixed(2),
        y: cameraPos.y.toFixed(2),
        z: cameraPos.z.toFixed(2)
    });
    console.log('🎯 Target:', {
        x: cameraTarget.x.toFixed(2),
        y: cameraTarget.y.toFixed(2),
        z: cameraTarget.z.toFixed(2)
    });

    // Crear código listo para copiar y pegar
    const configCode = `camera: {
    position: [${cameraPos.x.toFixed(2)}, ${cameraPos.y.toFixed(2)}, ${cameraPos.z.toFixed(2)}],
    target: [${cameraTarget.x.toFixed(2)}, ${cameraTarget.y.toFixed(2)}, ${cameraTarget.z.toFixed(2)}]
}`;

    // Intentar copiar al portapapeles
    try {
        navigator.clipboard.writeText(configCode).then(() => {
            console.log('📋 Configuración copiada al portapapeles!');
        });
    } catch (error) {
        console.log('📋 Copia manualmente este código:');
    }

    console.log('💾 Código para configurar:');
    console.log(configCode);

    return {
        position: cameraPos,
        target: cameraTarget
    };
}

// Función para restaurar posición de cámara
function setCameraPosition(x, y, z, targetX, targetY, targetZ) {
    const camera = gameInstance.sceneManager.currentCamera;
    const controls = gameInstance.sceneManager.controls;

    camera.position.set(x, y, z);
    controls.target.set(targetX, targetY, targetZ);
    controls.update();

    console.log('📷 Cámara reposicionada:', { x, y, z }, 'Target:', { targetX, targetY, targetZ });
}

// Hacer funciones globales para acceso desde consola
window.captureCameraPosition = captureCameraPosition;
window.setCameraPosition = setCameraPosition;

// Configuración del player
const playerConfig = {
    speed: 5.0,
    baseHeight: 2.7, // Altura base sobre la rueda (ajustable)
    movementRange: 0.75 // Rango de movimiento lateral
};

// 📁 src/main.js (solo la función updateWheelRotation corregida)

function updateWheelRotation(deltaTime) {
    if (!wheelMesh) return;

    // SOLO ROTACIÓN CONSTANTE - completamente independiente del input del player
    wheelMesh.rotation.z += wheelConfig.rotationSpeed * deltaTime;

    // Debug: mostrar rotación de la rueda (ocasionalmente)
    if (Math.random() < 0.02) {
        console.log('🎡 Rueda rotando - ángulo:', wheelMesh.rotation.y.toFixed(2), 'rad',
            'velocidad:', wheelConfig.rotationSpeed, 'rad/seg');
    }
}

// Funciones para controlar la rueda desde la consola
function setWheelSpeed(speed) {
    wheelConfig.rotationSpeed = speed;
    console.log('⚙️  Velocidad de rueda cambiada a:', speed, 'rad/seg');
}

function stopWheel() {
    wheelConfig.rotationSpeed = 0;
    console.log('⏹️  Rueda detenida');
}

function startWheel(speed = 1.0) {
    wheelConfig.rotationSpeed = speed;
    console.log('▶️  Rueda girando a:', speed, 'rad/seg');
}

// Hacer variables globales para debugging y control
window.game = gameInstance;
window.player = playerMesh;
window.wheel = wheelMesh;
window.wheelConfig = wheelConfig;
window.setWheelSpeed = setWheelSpeed;
window.stopWheel = stopWheel;
window.startWheel = startWheel;