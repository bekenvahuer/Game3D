// 📁 src/systems/PhysicsSystem.js
import * as THREE from 'three';

export class PhysicsSystem {
    constructor(gravity = -9.81) {
        this.gravity = new THREE.Vector3(0, gravity, 0);
        this.physicalObjects = new Map();
        this.timeScale = 1.0;
        this.fixedTimeStep = 1 / 60; // 60 FPS
        
        console.log('⚡ Sistema de física inicializado');
    }

    // Agregar objeto físico
    addObject(object, options = {}) {
        const config = {
            mass: 1.0,
            friction: 0.3,
            restitution: 0.2,
            linearDamping: 0.99,
            angularDamping: 0.98,
            useGravity: true,
            isKinematic: false,
            constraints: {
                freezePositionX: false,
                freezePositionY: false,
                freezePositionZ: false,
                freezeRotationX: false,
                freezeRotationY: false,
                freezeRotationZ: false
            },
            ...options
        };

        const physicalObject = {
            object,
            config,
            velocity: new THREE.Vector3(),
            angularVelocity: new THREE.Vector3(),
            forces: new THREE.Vector3(),
            torques: new THREE.Vector3(),
            isGrounded: false
        };

        this.physicalObjects.set(object.uuid, physicalObject);

        console.log(`➕ Objeto físico agregado: ${object.name || object.uuid}`, config);
        return physicalObject;
    }

    // Remover objeto físico
    removeObject(object) {
        const uuid = object.uuid || object;
        this.physicalObjects.delete(uuid);
        console.log(`➖ Objeto físico removido: ${uuid}`);
    }

    // Aplicar fuerza a un objeto
    applyForce(object, force, point = null) {
        const physicalObject = this.physicalObjects.get(object.uuid);
        if (!physicalObject) return;

        physicalObject.forces.add(force);

        // Aplicar torque si se especifica un punto de aplicación
        if (point) {
            const r = new THREE.Vector3().subVectors(point, object.position);
            const torque = new THREE.Vector3().crossVectors(r, force);
            physicalObject.torques.add(torque);
        }
    }

    // Aplicar impulso (fuerza instantánea)
    applyImpulse(object, impulse, point = null) {
        const physicalObject = this.physicalObjects.get(object.uuid);
        if (!physicalObject) return;

        // v = p / m
        physicalObject.velocity.add(impulse.clone().divideScalar(physicalObject.config.mass));

        if (point) {
            const r = new THREE.Vector3().subVectors(point, object.position);
            const angularImpulse = new THREE.Vector3().crossVectors(r, impulse);
            physicalObject.angularVelocity.add(angularImpulse);
        }
    }

    // Aplicar torque
    applyTorque(object, torque) {
        const physicalObject = this.physicalObjects.get(object.uuid);
        if (!physicalObject) return;

        physicalObject.torques.add(torque);
    }

    // Establecer velocidad directamente
    setVelocity(object, velocity) {
        const physicalObject = this.physicalObjects.get(object.uuid);
        if (physicalObject) {
            physicalObject.velocity.copy(velocity);
        }
    }

    // Establecer velocidad angular
    setAngularVelocity(object, angularVelocity) {
        const physicalObject = this.physicalObjects.get(object.uuid);
        if (physicalObject) {
            physicalObject.angularVelocity.copy(angularVelocity);
        }
    }

    // Actualización de física
    update(deltaTime) {
        const scaledDeltaTime = deltaTime * this.timeScale;

        this.physicalObjects.forEach(physicalObject => {
            if (physicalObject.config.isKinematic) return;

            this.integrate(physicalObject, scaledDeltaTime);
            this.applyConstraints(physicalObject);
            this.clearForces(physicalObject);
        });
    }

    // Integración de movimiento (Euler semi-implícito)
    integrate(physicalObject, deltaTime) {
        const { object, config, velocity, angularVelocity, forces, torques } = physicalObject;

        // Aceleración = Fuerza / Masa
        const acceleration = forces.clone().divideScalar(config.mass);
        
        // Aplicar gravedad
        if (config.useGravity) {
            acceleration.add(this.gravity);
        }

        // Integrar velocidad
        velocity.add(acceleration.multiplyScalar(deltaTime));
        
        // Aplicar amortiguamiento lineal
        velocity.multiplyScalar(Math.pow(config.linearDamping, deltaTime));

        // Integrar posición
        const newPosition = object.position.clone().add(
            velocity.clone().multiplyScalar(deltaTime)
        );

        // Aplicar restricciones de posición
        if (!config.constraints.freezePositionX) object.position.x = newPosition.x;
        if (!config.constraints.freezePositionY) object.position.y = newPosition.y;
        if (!config.constraints.freezePositionZ) object.position.z = newPosition.z;

        // Integrar rotación (simplificado)
        if (torques.lengthSq() > 0) {
            const angularAcceleration = torques.clone().divideScalar(config.mass);
            angularVelocity.add(angularAcceleration.multiplyScalar(deltaTime));
        }

        // Aplicar amortiguamiento angular
        angularVelocity.multiplyScalar(Math.pow(config.angularDamping, deltaTime));

        // Aplicar rotación
        if (angularVelocity.lengthSq() > 0) {
            const rotationQuaternion = new THREE.Quaternion();
            const rotationAxis = angularVelocity.clone().normalize();
            const rotationAngle = angularVelocity.length() * deltaTime;
            
            rotationQuaternion.setFromAxisAngle(rotationAxis, rotationAngle);
            object.quaternion.multiplyQuaternions(rotationQuaternion, object.quaternion);
        }
    }

    // Aplicar restricciones
    applyConstraints(physicalObject) {
        const { object, config, velocity, angularVelocity } = physicalObject;

        // Restricciones de posición
        if (config.constraints.freezePositionX) velocity.x = 0;
        if (config.constraints.freezePositionY) velocity.y = 0;
        if (config.constraints.freezePositionZ) velocity.z = 0;

        // Restricciones de rotación
        if (config.constraints.freezeRotationX) angularVelocity.x = 0;
        if (config.constraints.freezeRotationY) angularVelocity.y = 0;
        if (config.constraints.freezeRotationZ) angularVelocity.z = 0;
    }

    // Limpiar fuerzas acumuladas
    clearForces(physicalObject) {
        physicalObject.forces.set(0, 0, 0);
        physicalObject.torques.set(0, 0, 0);
    }

    // Detección de suelo (simplificada)
    checkGrounded(physicalObject, groundY = 0, threshold = 0.1) {
        const wasGrounded = physicalObject.isGrounded;
        physicalObject.isGrounded = Math.abs(physicalObject.object.position.y - groundY) < threshold;
        
        // Si acaba de tocar el suelo, aplicar fricción
        if (physicalObject.isGrounded && !wasGrounded) {
            physicalObject.velocity.y = 0;
            // Aplicar fricción en ejes horizontales
            physicalObject.velocity.x *= (1 - physicalObject.config.friction);
            physicalObject.velocity.z *= (1 - physicalObject.config.friction);
        }
        
        return physicalObject.isGrounded;
    }

    // Resolver colisión física
    resolvePhysicalCollision(collision, restitutionScale = 1.0) {
        const { objectA, objectB, normal, penetration } = collision;
        
        const physA = this.physicalObjects.get(objectA.uuid);
        const physB = this.physicalObjects.get(objectB.uuid);

        if (!physA && !physB) return;

        // Calcular velocidad relativa
        const relativeVelocity = new THREE.Vector3();
        if (physA) relativeVelocity.add(physA.velocity);
        if (physB) relativeVelocity.sub(physB.velocity);

        const velocityAlongNormal = relativeVelocity.dot(normal);

        // No resolver si los objetos se están separando
        if (velocityAlongNormal > 0) return;

        // Calcular impulso
        const restitution = Math.min(
            physA?.config.restitution || 0, 
            physB?.config.restitution || 0
        ) * restitutionScale;

        const j = -(1 + restitution) * velocityAlongNormal;
        const totalMass = (physA ? 1 / physA.config.mass : 0) + (physB ? 1 / physB.config.mass : 0);
        
        if (totalMass === 0) return;

        const impulse = normal.clone().multiplyScalar(j / totalMass);

        // Aplicar impulso
        if (physA) {
            physA.velocity.add(impulse.clone().divideScalar(physA.config.mass));
        }
        if (physB) {
            physB.velocity.sub(impulse.clone().divideScalar(physB.config.mass));
        }

        // Corrección de posición (penetration resolution)
        const percent = 0.8; // Porcentaje de corrección
        const slop = 0.01;   // Margen de penetración permitido
        
        if (penetration && penetration.length && penetration.length() > slop) {
            const correction = normal.clone().multiplyScalar(
                Math.max(penetration.length() - slop, 0) / totalMass * percent
            );
            
            if (physA) {
                objectA.position.add(correction.clone().multiplyScalar(physA ? 1 / physA.config.mass : 0));
            }
            if (physB) {
                objectB.position.sub(correction.clone().multiplyScalar(physB ? 1 / physB.config.mass : 0));
            }
        }
    }

    // Configuración del sistema
    setGravity(gravity) {
        this.gravity.set(0, gravity, 0);
        console.log(`🌍 Gravedad establecida: ${gravity}`);
    }

    setTimeScale(scale) {
        this.timeScale = Math.max(scale, 0);
        console.log(`⏱️ Escala de tiempo: ${this.timeScale}`);
    }

    // Utilidades
    getObjectVelocity(object) {
        const physicalObject = this.physicalObjects.get(object.uuid);
        return physicalObject ? physicalObject.velocity.clone() : new THREE.Vector3();
    }

    isObjectGrounded(object) {
        const physicalObject = this.physicalObjects.get(object.uuid);
        return physicalObject ? physicalObject.isGrounded : false;
    }

    // Limpieza
    dispose() {
        this.physicalObjects.clear();
    }
}