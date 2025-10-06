// 📁 src/entities/HamsterWheel.js
import * as THREE from 'three';

export class HamsterWheel {
    constructor(model = null, options = {}) {
        this.config = {
            // Visual
            radius: 5.0,
            width: 2.0,
            color: 0x8B4513, // Marrón madera
            
            // Comportamiento
            rotationSpeed: 0.5,
            autoRotate: true,
            wobbleIntensity: 0.1,
            
            // Gameplay
            isPlayable: true,
            platformCount: 8,
            
            ...options
        };

        this.model = model;
        this.platforms = [];
        this.rotationAngle = 0;
        this.wobbleTime = 0;
        this.isMoving = false;
        
        this.createWheel();
        this.createPlatforms();
        
        console.log('🎡 Rueda de hamster creada:', this.config);
    }

    createWheel() {
        this.group = new THREE.Group();
        this.group.name = "HamsterWheel";

        if (this.model) {
            // Usar modelo GLTF proporcionado
            this.wheelMesh = this.model.scene || this.model;
            this.wheelMesh.scale.setScalar(this.config.radius / 5);
        } else {
            // Crear geometría procedural si no hay modelo
            this.createProceduralWheel();
        }

        this.group.add(this.wheelMesh);
        
        // Posición inicial
        this.group.position.y = this.config.radius;
    }

    createProceduralWheel() {
        // Rueda exterior (toro)
        const wheelGeometry = new THREE.TorusGeometry(
            this.config.radius,
            this.config.width / 4,
            16,
            32
        );
        
        const wheelMaterial = new THREE.MeshStandardMaterial({
            color: this.config.color,
            metalness: 0.2,
            roughness: 0.8
        });

        this.wheelMesh = new THREE.Mesh(wheelGeometry, wheelMaterial);
        this.wheelMesh.castShadow = true;
        this.wheelMesh.receiveShadow = true;

        // Rayos de la rueda
        this.createSpokes();
        
        // Eje central
        const axleGeometry = new THREE.CylinderGeometry(
            this.config.width / 8,
            this.config.width / 8,
            this.config.width * 0.8,
            8
        );
        
        const axleMaterial = new THREE.MeshStandardMaterial({
            color: 0x333333,
            metalness: 0.4,
            roughness: 0.6
        });
        
        const axle = new THREE.Mesh(axleGeometry, axleMaterial);
        axle.castShadow = true;
        this.wheelMesh.add(axle);
    }

    createSpokes() {
        const spokeGeometry = new THREE.CylinderGeometry(
            this.config.width / 16,
            this.config.width / 16,
            this.config.radius * 2 - this.config.width / 2,
            8
        );
        
        const spokeMaterial = new THREE.MeshStandardMaterial({
            color: 0xD2691E,
            metalness: 0.3,
            roughness: 0.7
        });

        for (let i = 0; i < this.config.platformCount; i++) {
            const angle = (i / this.config.platformCount) * Math.PI * 2;
            const spoke = new THREE.Mesh(spokeGeometry, spokeMaterial);
            
            spoke.rotation.z = angle;
            spoke.position.x = Math.cos(angle) * (this.config.radius - this.config.width / 4);
            spoke.position.y = Math.sin(angle) * (this.config.radius - this.config.width / 4);
            
            spoke.castShadow = true;
            this.wheelMesh.add(spoke);
        }
    }

    createPlatforms() {
        const platformGeometry = new THREE.BoxGeometry(
            this.config.width * 0.8,
            this.config.width / 8,
            this.config.width * 0.8
        );
        
        const platformMaterial = new THREE.MeshStandardMaterial({
            color: 0x696969,
            metalness: 0.1,
            roughness: 0.9
        });

        for (let i = 0; i < this.config.platformCount; i++) {
            const angle = (i / this.config.platformCount) * Math.PI * 2;
            const platform = new THREE.Mesh(platformGeometry, platformMaterial);
            
            platform.rotation.z = angle;
            platform.position.x = Math.cos(angle) * (this.config.radius - this.config.width / 2);
            platform.position.y = Math.sin(angle) * (this.config.radius - this.config.width / 2);
            
            platform.castShadow = true;
            platform.receiveShadow = true;
            platform.name = `Platform_${i}`;
            
            this.wheelMesh.add(platform);
            this.platforms.push(platform);
        }
    }

    update(deltaTime) {
        this.updateRotation(deltaTime);
        this.updateWobble(deltaTime);
        this.updatePlatforms(deltaTime);
    }

    updateRotation(deltaTime) {
        if (!this.config.autoRotate && !this.isMoving) return;

        this.rotationAngle += this.config.rotationSpeed * deltaTime;
        this.wheelMesh.rotation.x = this.rotationAngle;
    }

    updateWobble(deltaTime) {
        if (this.config.wobbleIntensity === 0) return;

        this.wobbleTime += deltaTime;
        const wobble = Math.sin(this.wobbleTime * 2) * this.config.wobbleIntensity;
        
        this.group.rotation.z = wobble;
    }

    updatePlatforms(deltaTime) {
        // Actualizar plataformas para que siempre estén "planas" respecto al suelo
        this.platforms.forEach((platform, index) => {
            const worldPosition = new THREE.Vector3();
            platform.getWorldPosition(worldPosition);
            
            // Podría agregar lógica para mantener plataformas orientadas correctamente
        });
    }

    // Control de la rueda
    startRotation() {
        this.isMoving = true;
        console.log('🎡 Rueda comenzó a girar');
    }

    stopRotation() {
        this.isMoving = false;
        console.log('🎡 Rueda dejó de girar');
    }

    setRotationSpeed(speed) {
        this.config.rotationSpeed = speed;
        console.log(`🎡 Velocidad de rotación cambiada a: ${speed}`);
    }

    // Para gameplay - obtener plataforma más cercana a una posición
    getNearestPlatform(position) {
        let nearestPlatform = null;
        let minDistance = Infinity;

        this.platforms.forEach(platform => {
            const platformWorldPos = new THREE.Vector3();
            platform.getWorldPosition(platformWorldPos);
            
            const distance = position.distanceTo(platformWorldPos);
            if (distance < minDistance) {
                minDistance = distance;
                nearestPlatform = platform;
            }
        });

        return {
            platform: nearestPlatform,
            distance: minDistance
        };
    }

    // Verificar si una posición está en una plataforma
    isOnPlatform(position, threshold = 1.0) {
        const nearest = this.getNearestPlatform(position);
        return nearest.distance < threshold;
    }

    // Para efectos visuales
    playImpactEffect() {
        // Efecto visual cuando algo golpea la rueda
        const originalScale = this.wheelMesh.scale.clone();
        this.wheelMesh.scale.multiplyScalar(1.05);
        
        setTimeout(() => {
            this.wheelMesh.scale.copy(originalScale);
        }, 200);
    }

    // Utilidades
    get mesh() {
        return this.group;
    }

    get position() {
        return this.group.position;
    }

    get worldPosition() {
        const worldPosition = new THREE.Vector3();
        this.group.getWorldPosition(worldPosition);
        return worldPosition;
    }

    // Configuración en tiempo de ejecución
    setRadius(radius) {
        this.config.radius = radius;
        // Recrear la rueda con nuevo radio
        this.recreateWheel();
    }

    setPlatformCount(count) {
        this.config.platformCount = count;
        this.recreatePlatforms();
    }

    recreateWheel() {
        // Limpiar wheel existente
        this.wheelMesh.traverse(child => {
            if (child.isMesh) {
                child.geometry.dispose();
                child.material.dispose();
            }
        });
        this.wheelMesh.clear();
        
        // Recrear
        this.createProceduralWheel();
        this.createPlatforms();
    }

    recreatePlatforms() {
        // Limpiar plataformas existentes
        this.platforms.forEach(platform => {
            platform.geometry.dispose();
            platform.material.dispose();
            this.wheelMesh.remove(platform);
        });
        this.platforms = [];
        
        // Recrear
        this.createPlatforms();
    }

    // Para sistema de colisiones
    registerCollisions(collisionSystem) {
        collisionSystem.addObject(this.wheelMesh, {
            type: 'static',
            group: 'environment',
            boundingType: 'sphere'
        });

        // Agregar plataformas individualmente para colisiones más precisas
        this.platforms.forEach(platform => {
            collisionSystem.addObject(platform, {
                type: 'static',
                group: 'platform',
                onCollision: (collision) => this.onPlatformCollision(collision)
            });
        });
    }

    onPlatformCollision(collision) {
        console.log('🎯 Colisión con plataforma de la rueda');
        this.playImpactEffect();
    }

    // Limpieza
    dispose() {
        this.wheelMesh.traverse(child => {
            if (child.isMesh) {
                child.geometry.dispose();
                child.material.dispose();
            }
        });
    }
}