// 📁 src/entities/Player.js
import * as THREE from 'three';

export class Player {
    constructor(options = {}) {
        // Configuración del jugador
        this.config = {
            // Visual
            radius: 0.5,
            color: 0xff0000,
            emissive: 0x330000,
            
            // Física
            speed: 8.0,
            jumpForce: 12.0,
            mass: 1.0,
            friction: 0.8,
            
            // Gameplay
            maxHealth: 100,
            invulnerabilityTime: 1.0,
            
            ...options
        };

        // Estado del jugador
        this.health = this.config.maxHealth;
        this.isInvulnerable = false;
        this.invulnerabilityTimer = 0;
        this.isAlive = true;
        this.lastGroundPosition = new THREE.Vector3();
        
        // Crear malla del jugador
        this.createMesh();
        
        // Sistema de partículas para efectos
        this.createParticles();
        
        console.log('🐹 Jugador creado:', this.config);
    }

    createMesh() {
        // Geometría del jugador (esfera para colisiones simples)
        const geometry = new THREE.SphereGeometry(
            this.config.radius, 
            16, 
            16
        );
        
        // Material con emisión para mejor visibilidad
        const material = new THREE.MeshStandardMaterial({
            color: this.config.color,
            emissive: this.config.emissive,
            metalness: 0.3,
            roughness: 0.7
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        this.mesh.name = "Player";
        
        // Grupo para rotaciones adicionales
        this.group = new THREE.Group();
        this.group.add(this.mesh);
        
        // Posición inicial
        this.group.position.set(0, this.config.radius + 1, 0);
        this.lastGroundPosition.copy(this.group.position);
    }

    createParticles() {
        // Sistema de partículas para efectos (salto, daño, etc.)
        this.particles = new THREE.Group();
        this.particleSystems = new Map();
    }

    // Actualización del jugador
    update(deltaTime, inputManager, physicsSystem, collisionSystem) {
        if (!this.isAlive) return;

        this.handleInput(inputManager, deltaTime);
        this.updatePhysics(physicsSystem, deltaTime);
        this.handleCollisions(collisionSystem);
        this.updateInvulnerability(deltaTime);
        this.updateVisuals(deltaTime);
        this.updateParticles(deltaTime);
    }

    handleInput(inputManager, deltaTime) {
        if (!inputManager) return;

        const movement = inputManager.getMovement();
        
        // Aplicar movimiento en el plano XZ (horizontal)
        if (physicsSystem && this.physicalObject) {
            const moveForce = new THREE.Vector3(
                movement.x * this.config.speed,
                0,
                movement.y * this.config.speed
            );
            
            physicsSystem.applyForce(this.mesh, moveForce);
        } else {
            // Movimiento simple si no hay sistema de física
            this.group.position.x += movement.x * this.config.speed * deltaTime;
            this.group.position.z += movement.y * this.config.speed * deltaTime;
        }

        // Salto
        if (inputManager.isJumpPressed() && this.isGrounded) {
            this.jump();
        }

        // Rotación visual hacia la dirección del movimiento
        if (movement.x !== 0 || movement.y !== 0) {
            const targetRotation = Math.atan2(movement.x, movement.y);
            this.group.rotation.y = THREE.MathUtils.lerp(
                this.group.rotation.y,
                targetRotation,
                0.2
            );
        }
    }

    updatePhysics(physicsSystem, deltaTime) {
        if (!physicsSystem) return;

        // Verificar si está en el suelo
        this.isGrounded = physicsSystem.isObjectGrounded(this.mesh);
        
        // Guardar última posición en suelo
        if (this.isGrounded) {
            this.lastGroundPosition.copy(this.group.position);
        }

        // Aplicar resistencia en el aire
        if (!this.isGrounded && this.physicalObject) {
            const airResistance = this.physicalObject.velocity.clone()
                .multiplyScalar(-0.1 * deltaTime);
            physicsSystem.applyForce(this.mesh, airResistance);
        }
    }

    handleCollisions(collisionSystem) {
        if (!collisionSystem) return;

        // Verificar colisiones con obstáculos
        const collisions = collisionSystem.checkCollisionsFor(
            this.mesh, 
            'obstacle'
        );

        collisions.forEach(collision => {
            this.onObstacleCollision(collision.objectB);
        });

        // Verificar colisiones con el entorno
        const environmentCollisions = collisionSystem.checkCollisionsFor(
            this.mesh,
            'environment'
        );

        environmentCollisions.forEach(collision => {
            collisionSystem.resolveCollision(collision);
        });
    }

    onObstacleCollision(obstacle) {
        if (this.isInvulnerable) return;

        console.log('💥 Colisión con obstáculo:', obstacle.name);
        
        // Aplicar daño
        this.takeDamage(10);
        
        // Efecto visual de daño
        this.playDamageEffect();
        
        // Empujar al jugador
        const direction = new THREE.Vector3()
            .subVectors(this.group.position, obstacle.position)
            .normalize();
        
        if (this.physicalObject) {
            this.physicalObject.velocity.add(direction.multiplyScalar(5));
        }
    }

    // Sistema de salud y daño
    takeDamage(amount) {
        if (this.isInvulnerable || !this.isAlive) return;

        this.health = Math.max(0, this.health - amount);
        
        console.log(`💔 Daño recibido: ${amount}. Salud: ${this.health}`);
        
        // Efecto de invulnerabilidad
        this.setInvulnerable(this.config.invulnerabilityTime);
        
        // Verificar muerte
        if (this.health <= 0) {
            this.die();
        }
    }

    heal(amount) {
        this.health = Math.min(this.config.maxHealth, this.health + amount);
        console.log(`❤️ Curado: ${amount}. Salud: ${this.health}`);
        
        // Efecto de curación
        this.playHealEffect();
    }

    die() {
        this.isAlive = false;
        console.log('💀 Jugador murió');
        
        // Efecto de muerte
        this.playDeathEffect();
        
        // Evento para GameManager
        if (typeof this.onDeath === 'function') {
            this.onDeath();
        }
    }

    respawn() {
        this.health = this.config.maxHealth;
        this.isAlive = true;
        this.group.position.copy(this.lastGroundPosition);
        
        // Reset visual
        this.mesh.visible = true;
        this.mesh.material.emissive.setHex(this.config.emissive);
        
        console.log('🔁 Jugador respawneado');
    }

    // Efectos y visuales
    setInvulnerable(duration) {
        this.isInvulnerable = true;
        this.invulnerabilityTimer = duration;
        
        // Efecto visual de parpadeo
        this.startInvulnerabilityEffect();
    }

    updateInvulnerability(deltaTime) {
        if (!this.isInvulnerable) return;

        this.invulnerabilityTimer -= deltaTime;
        
        // Efecto de parpadeo
        this.mesh.visible = Math.floor(this.invulnerabilityTimer * 10) % 2 === 0;
        
        if (this.invulnerabilityTimer <= 0) {
            this.isInvulnerable = false;
            this.mesh.visible = true;
        }
    }

    startInvulnerabilityEffect() {
        // Podría agregar partículas o shader effects aquí
        this.mesh.material.emissive.setHex(0xff3333);
    }

    playDamageEffect() {
        // Efecto visual de daño (scaling rápido)
        const originalScale = this.mesh.scale.clone();
        this.mesh.scale.multiplyScalar(1.3);
        
        setTimeout(() => {
            this.mesh.scale.copy(originalScale);
        }, 100);
    }

    playHealEffect() {
        // Efecto visual de curación
        const originalEmissive = this.mesh.material.emissive.clone();
        this.mesh.material.emissive.setHex(0x00ff00);
        
        setTimeout(() => {
            this.mesh.material.emissive.copy(originalEmissive);
        }, 500);
    }

    playDeathEffect() {
        // Animación de muerte
        this.mesh.visible = false;
        
        // Podría agregar explosión de partículas aquí
        console.log('💥 Efecto de muerte activado');
    }

    updateVisuals(deltaTime) {
        // Animación de idle (flotación suave)
        if (this.isGrounded) {
            const floatOffset = Math.sin(Date.now() * 0.003) * 0.1;
            this.mesh.position.y = floatOffset;
        }
    }

    updateParticles(deltaTime) {
        // Actualizar sistemas de partículas
        this.particleSystems.forEach((system, key) => {
            system.update(deltaTime);
        });
    }

    // Física
    registerPhysics(physicsSystem) {
        this.physicalObject = physicsSystem.addObject(this.mesh, {
            mass: this.config.mass,
            friction: this.config.friction,
            restitution: 0.2,
            useGravity: true,
            constraints: {
                freezeRotationX: true,
                freezeRotationZ: true
            }
        });
    }

    jump() {
        if (!this.isGrounded || !this.physicalObject) return;

        const jumpForce = new THREE.Vector3(0, this.config.jumpForce, 0);
        physicsSystem.applyImpulse(this.mesh, jumpForce);
        
        console.log('🦘 Salto ejecutado');
        
        // Efecto de salto
        this.playJumpEffect();
    }

    playJumpEffect() {
        // Podría agregar partículas de polvo al saltar
    }

    // Utilidades
    get position() {
        return this.group.position;
    }

    get rotation() {
        return this.group.rotation;
    }

    get worldPosition() {
        const worldPosition = new THREE.Vector3();
        this.group.getWorldPosition(worldPosition);
        return worldPosition;
    }

    // Configuración en tiempo de ejecución
    setSpeed(speed) {
        this.config.speed = speed;
    }

    setJumpForce(force) {
        this.config.jumpForce = force;
    }

    // Para power-ups
    applyPowerUp(powerUp) {
        console.log('🔋 Power-up aplicado:', powerUp.type);
        
        switch (powerUp.type) {
            case 'speed':
                this.config.speed *= 1.5;
                setTimeout(() => {
                    this.config.speed /= 1.5;
                }, powerUp.duration || 5000);
                break;
                
            case 'jump':
                this.config.jumpForce *= 1.5;
                setTimeout(() => {
                    this.config.jumpForce /= 1.5;
                }, powerUp.duration || 5000);
                break;
                
            case 'health':
                this.heal(powerUp.amount || 25);
                break;
                
            case 'invulnerability':
                this.setInvulnerable(powerUp.duration || 3);
                break;
        }
    }

    // Limpieza
    dispose() {
        if (this.mesh.geometry) this.mesh.geometry.dispose();
        if (this.mesh.material) this.mesh.material.dispose();
        
        this.particleSystems.forEach(system => system.dispose());
    }
}