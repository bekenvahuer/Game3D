// 📁 src/entities/Obstacle.js
import * as THREE from 'three';

export class Obstacle {
    constructor(type = 'basic', options = {}) {
        this.type = type;
        this.config = {
            // Visual
            color: 0xff4444,
            size: { width: 1, height: 1, depth: 1 },
            
            // Comportamiento
            damage: 10,
            isMoving: false,
            moveSpeed: 2.0,
            moveRange: 5.0,
            rotationSpeed: 0,
            
            // Física
            isStatic: true,
            mass: 1.0,
            
            ...this.getTypeConfig(type),
            ...options
        };

        this.isActive = true;
        this.startPosition = new THREE.Vector3();
        this.moveDirection = 1;
        this.rotationAngle = 0;
        
        this.createMesh();
        
        console.log(`🚧 Obstáculo creado (${type}):`, this.config);
    }

    getTypeConfig(type) {
        const configs = {
            basic: {
                color: 0xff4444,
                size: { width: 1, height: 1, depth: 1 },
                damage: 10
            },
            spike: {
                color: 0xcc0000,
                size: { width: 0.5, height: 1.5, depth: 0.5 },
                damage: 20,
                rotationSpeed: 1.0
            },
            moving: {
                color: 0xffaa00,
                size: { width: 1, height: 1, depth: 1 },
                damage: 15,
                isMoving: true,
                moveSpeed: 3.0,
                moveRange: 8.0
            },
            rotating: {
                color: 0xaa00ff,
                size: { width: 1.2, height: 0.3, depth: 1.2 },
                damage: 12,
                rotationSpeed: 2.0
            },
            breakable: {
                color: 0x884400,
                size: { width: 1, height: 1, depth: 1 },
                damage: 5,
                health: 3,
                isBreakable: true
            }
        };

        return configs[type] || configs.basic;
    }

    createMesh() {
        const { width, height, depth } = this.config.size;
        
        let geometry;
        
        // Diferentes geometrías según tipo
        switch (this.type) {
            case 'spike':
                geometry = new THREE.ConeGeometry(width / 2, height, 8);
                break;
            case 'rotating':
                geometry = new THREE.CylinderGeometry(width / 2, width / 2, depth, 8);
                break;
            default:
                geometry = new THREE.BoxGeometry(width, height, depth);
        }

        const material = new THREE.MeshStandardMaterial({
            color: this.config.color,
            metalness: 0.3,
            roughness: 0.7,
            emissive: this.config.color,
            emissiveIntensity: 0.1
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        this.mesh.name = `Obstacle_${this.type}`;
        
        // Grupo para transformaciones adicionales
        this.group = new THREE.Group();
        this.group.add(this.mesh);
        
        // Configuración inicial
        if (this.type === 'spike') {
            this.mesh.rotation.x = Math.PI;
        }
    }

    update(deltaTime) {
        if (!this.isActive) return;

        this.updateMovement(deltaTime);
        this.updateRotation(deltaTime);
        this.updateVisuals(deltaTime);
    }

    updateMovement(deltaTime) {
        if (!this.config.isMoving) return;

        // Movimiento de vaivén
        const moveDistance = Math.sin(Date.now() * 0.001 * this.config.moveSpeed) * 
                           this.config.moveRange;
        
        this.group.position.x = this.startPosition.x + moveDistance;
    }

    updateRotation(deltaTime) {
        if (this.config.rotationSpeed === 0) return;

        this.rotationAngle += this.config.rotationSpeed * deltaTime;
        this.group.rotation.y = this.rotationAngle;
    }

    updateVisuals(deltaTime) {
        // Efecto visual de parpadeo para obstáculos peligrosos
        if (this.config.damage > 15) {
            const intensity = 0.2 + Math.sin(Date.now() * 0.005) * 0.1;
            this.mesh.material.emissiveIntensity = intensity;
        }
    }

    // Colisión con jugador
    onPlayerCollision(player) {
        if (!this.isActive) return;

        console.log(`💥 Obstáculo ${this.type} colisionó con jugador`);
        
        // Aplicar daño al jugador
        if (typeof player.takeDamage === 'function') {
            player.takeDamage(this.config.damage);
        }
        
        // Efecto visual de colisión
        this.playCollisionEffect();
        
        // Si es rompible, recibir daño
        if (this.config.isBreakable) {
            this.takeDamage(1);
        }
    }

    takeDamage(amount) {
        if (!this.config.isBreakable) return;

        this.config.health -= amount;
        console.log(`🚧 Obstáculo recibió daño: ${amount}. Salud: ${this.config.health}`);
        
        // Efecto visual de daño
        this.playDamageEffect();
        
        if (this.config.health <= 0) {
            this.break();
        }
    }

    break() {
        this.isActive = false;
        this.mesh.visible = false;
        
        console.log('💥 Obstáculo destruido');
        
        // Efecto de destrucción
        this.playBreakEffect();
        
        // Evento para GameManager
        if (typeof this.onBreak === 'function') {
            this.onBreak();
        }
    }

    // Efectos visuales
    playCollisionEffect() {
        // Escala temporal al colisionar
        const originalScale = this.mesh.scale.clone();
        this.mesh.scale.multiplyScalar(1.2);
        
        setTimeout(() => {
            this.mesh.scale.copy(originalScale);
        }, 200);
    }

    playDamageEffect() {
        // Cambio de color al recibir daño
        const originalColor = this.mesh.material.color.clone();
        this.mesh.material.color.setHex(0xffffff);
        
        setTimeout(() => {
            this.mesh.material.color.copy(originalColor);
        }, 100);
    }

    playBreakEffect() {
        // Podría agregar partículas de explosión aquí
        console.log('✨ Efecto de rotura activado');
    }

    // Utilidades
    setPosition(x, y, z) {
        this.group.position.set(x, y, z);
        this.startPosition.copy(this.group.position);
    }

    setScale(scale) {
        this.group.scale.setScalar(scale);
    }

    // Para spawn system
    reset() {
        this.isActive = true;
        this.mesh.visible = true;
        this.group.position.copy(this.startPosition);
        
        if (this.config.isBreakable) {
            this.config.health = 3;
        }
    }

    // Física
    registerPhysics(physicsSystem) {
        if (this.config.isStatic) return;

        this.physicalObject = physicsSystem.addObject(this.mesh, {
            mass: this.config.mass,
            isStatic: this.config.isStatic
        });
    }

    // Limpieza
    dispose() {
        if (this.mesh.geometry) this.mesh.geometry.dispose();
        if (this.mesh.material) this.mesh.material.dispose();
    }
}

// Factory para crear obstáculos fácilmente
export class ObstacleFactory {
    static create(type, position, options = {}) {
        const obstacle = new Obstacle(type, options);
        
        if (position) {
            obstacle.setPosition(position.x, position.y, position.z);
        }
        
        return obstacle;
    }

    static createRandom(position) {
        const types = ['basic', 'spike', 'moving', 'rotating', 'breakable'];
        const randomType = types[Math.floor(Math.random() * types.length)];
        
        return this.create(randomType, position, {
            color: Math.random() * 0xffffff,
            size: {
                width: 0.5 + Math.random() * 1.5,
                height: 0.5 + Math.random() * 1.5,
                depth: 0.5 + Math.random() * 1.5
            }
        });
    }
}