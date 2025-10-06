// 📁 src/systems/CollisionSystem.js
import * as THREE from 'three';

export class CollisionSystem {
    constructor() {
        this.collidables = new Map(); // Todos los objetos con colisión
        this.groups = new Map();      // Grupos de colisión
        this.debugMode = false;
        this.debugHelpers = new Set();
        
        console.log('💥 Sistema de colisiones inicializado');
    }

    // Agregar objeto al sistema de colisiones
    addObject(object, options = {}) {
        const config = {
            type: 'static',
            group: 'default',
            onCollision: null,
            isTrigger: false,
            boundingType: 'auto', // 'box', 'sphere', 'auto'
            ...options
        };

        const collidable = {
            object,
            config,
            boundingBox: new THREE.Box3(),
            boundingSphere: new THREE.Sphere(),
            previousPosition: object.position.clone()
        };

        // Calcular bounding volume inicial
        this.updateBoundingVolume(collidable);

        this.collidables.set(object.uuid, collidable);

        // Agregar a grupo
        if (!this.groups.has(config.group)) {
            this.groups.set(config.group, new Set());
        }
        this.groups.get(config.group).add(object.uuid);

        // Debug visualization
        if (this.debugMode) {
            this.createDebugHelper(collidable);
        }

        console.log(`➕ Objeto agregado a colisiones: ${object.name || object.uuid}`, config);
    }

    // Remover objeto del sistema
    removeObject(object) {
        const uuid = object.uuid || object;
        const collidable = this.collidables.get(uuid);
        
        if (collidable) {
            // Remover de grupos
            this.groups.forEach(group => group.delete(uuid));
            
            // Remover debug helper
            if (collidable.debugHelper) {
                collidable.object.parent.remove(collidable.debugHelper);
            }
            
            this.collidables.delete(uuid);
            console.log(`➖ Objeto removido de colisiones: ${uuid}`);
        }
    }

    // Verificar colisión entre dos objetos
    checkCollision(objectA, objectB) {
        const collidableA = this.collidables.get(objectA.uuid);
        const collidableB = this.collidables.get(objectB.uuid);

        if (!collidableA || !collidableB) return null;

        this.updateBoundingVolume(collidableA);
        this.updateBoundingVolume(collidableB);

        // Determinar tipo de colisión
        if (collidableA.config.boundingType === 'sphere' || 
            collidableB.config.boundingType === 'sphere') {
            return this.checkSphereCollision(collidableA, collidableB);
        } else {
            return this.checkBoxCollision(collidableA, collidableB);
        }
    }

    // Colisión por bounding box
    checkBoxCollision(collidableA, collidableB) {
        const intersects = collidableA.boundingBox.intersectsBox(collidableB.boundingBox);
        
        if (!intersects) return null;

        return {
            objectA: collidableA.object,
            objectB: collidableB.object,
            type: 'box',
            penetration: this.calculatePenetration(collidableA.boundingBox, collidableB.boundingBox),
            normal: this.calculateCollisionNormal(collidableA, collidableB)
        };
    }

    // Colisión por bounding sphere
    checkSphereCollision(collidableA, collidableB) {
        const distance = collidableA.boundingSphere.center.distanceTo(
            collidableB.boundingSphere.center
        );
        const minDistance = collidableA.boundingSphere.radius + collidableB.boundingSphere.radius;

        if (distance >= minDistance) return null;

        return {
            objectA: collidableA.object,
            objectB: collidableB.object,
            type: 'sphere',
            distance: distance,
            penetration: minDistance - distance,
            normal: new THREE.Vector3()
                .subVectors(collidableA.boundingSphere.center, collidableB.boundingSphere.center)
                .normalize()
        };
    }

    // Verificar colisiones para un objeto específico
    checkCollisionsFor(object, groupFilter = null) {
        const collisions = [];
        const objectCollidable = this.collidables.get(object.uuid);
        
        if (!objectCollidable) return collisions;

        this.updateBoundingVolume(objectCollidable);

        this.collidables.forEach((collidable, uuid) => {
            if (uuid === object.uuid) return; // Skip self
            
            // Filtrar por grupo si se especifica
            if (groupFilter && collidable.config.group !== groupFilter) return;

            const collision = this.checkCollision(object, collidable.object);
            if (collision) {
                collisions.push(collision);
            }
        });

        return collisions;
    }

    // Verificar colisiones entre grupos
    checkGroupCollisions(groupA, groupB) {
        const collisions = [];
        const groupASet = this.groups.get(groupA);
        const groupBSet = this.groups.get(groupB);

        if (!groupASet || !groupBSet) return collisions;

        groupASet.forEach(uuidA => {
            groupBSet.forEach(uuidB => {
                if (uuidA === uuidB) return;
                
                const collidableA = this.collidables.get(uuidA);
                const collidableB = this.collidables.get(uuidB);
                
                if (collidableA && collidableB) {
                    const collision = this.checkCollision(
                        collidableA.object, 
                        collidableB.object
                    );
                    if (collision) {
                        collisions.push(collision);
                    }
                }
            });
        });

        return collisions;
    }

    // Raycast para detección de colisiones con rayo
    raycast(origin, direction, maxDistance = 100, groupFilter = null) {
        const ray = new THREE.Ray(origin, direction.normalize());
        const hits = [];

        this.collidables.forEach((collidable) => {
            if (groupFilter && collidable.config.group !== groupFilter) return;

            this.updateBoundingVolume(collidable);
            
            const intersectionPoint = new THREE.Vector3();
            const distance = ray.distanceToPoint(collidable.boundingSphere.center);
            
            if (distance <= collidable.boundingSphere.radius) {
                // Colisión aproximada con esfera
                const hitDistance = ray.origin.distanceTo(collidable.boundingSphere.center) - 
                                  collidable.boundingSphere.radius;
                
                if (hitDistance <= maxDistance && hitDistance >= 0) {
                    hits.push({
                        object: collidable.object,
                        distance: hitDistance,
                        point: ray.at(hitDistance, new THREE.Vector3()),
                        normal: new THREE.Vector3()
                            .subVectors(ray.at(hitDistance), collidable.boundingSphere.center)
                            .normalize()
                    });
                }
            }
        });

        // Ordenar por distancia
        hits.sort((a, b) => a.distance - b.distance);
        return hits;
    }

    // Actualizar volúmenes de colisión
    updateBoundingVolume(collidable) {
        collidable.boundingBox.setFromObject(collidable.object);
        
        // Calcular esfera bounding a partir del box
        collidable.boundingSphere.center.copy(collidable.boundingBox.getCenter(new THREE.Vector3()));
        collidable.boundingSphere.radius = collidable.boundingBox.getSize(new THREE.Vector3()).length() / 2;
    }

    // Cálculo de penetración para resolución
    calculatePenetration(boxA, boxB) {
        const centerA = boxA.getCenter(new THREE.Vector3());
        const centerB = boxB.getCenter(new THREE.Vector3());
        const sizeA = boxA.getSize(new THREE.Vector3());
        const sizeB = boxB.getSize(new THREE.Vector3());

        const penetration = new THREE.Vector3();
        penetration.x = (sizeA.x + sizeB.x) / 2 - Math.abs(centerA.x - centerB.x);
        penetration.y = (sizeA.y + sizeB.y) / 2 - Math.abs(centerA.y - centerB.y);
        penetration.z = (sizeA.z + sizeB.z) / 2 - Math.abs(centerA.z - centerB.z);

        return penetration;
    }

    // Calcular normal de colisión
    calculateCollisionNormal(collidableA, collidableB) {
        const centerA = collidableA.boundingBox.getCenter(new THREE.Vector3());
        const centerB = collidableB.boundingBox.getCenter(new THREE.Vector3());
        
        return new THREE.Vector3()
            .subVectors(centerA, centerB)
            .normalize();
    }

    // Resolución simple de colisión (empujar objetos)
    resolveCollision(collision) {
        if (!collision.penetration) return;

        const { objectA, objectB, penetration, normal } = collision;
        
        // Solo mover objectA (asumiendo que es dinámico)
        if (penetration.x > 0 && penetration.y > 0 && penetration.z > 0) {
            // Encontrar el eje de menor penetración
            const minPenetration = Math.min(penetration.x, penetration.y, penetration.z);
            
            if (minPenetration === penetration.x) {
                objectA.position.x += normal.x * penetration.x * 0.5;
            } else if (minPenetration === penetration.y) {
                objectA.position.y += normal.y * penetration.y * 0.5;
            } else {
                objectA.position.z += normal.z * penetration.z * 0.5;
            }
        }
    }

    // Debug visualization
    createDebugHelper(collidable) {
        const helper = new THREE.Box3Helper(collidable.boundingBox, 0x00ff00);
        collidable.object.parent.add(helper);
        collidable.debugHelper = helper;
        this.debugHelpers.add(helper);
    }

    toggleDebugMode() {
        this.debugMode = !this.debugMode;
        
        this.debugHelpers.forEach(helper => {
            helper.visible = this.debugMode;
        });
        
        console.log(`🐛 Modo debug colisiones: ${this.debugMode ? 'ON' : 'OFF'}`);
    }

    // Actualización del sistema
    update() {
        // Actualizar bounding volumes para objetos móviles
        this.collidables.forEach(collidable => {
            if (collidable.config.type === 'dynamic') {
                this.updateBoundingVolume(collidable);
            }
        });
    }

    // Limpieza
    dispose() {
        this.debugHelpers.forEach(helper => {
            helper.parent.remove(helper);
        });
        this.debugHelpers.clear();
        this.collidables.clear();
        this.groups.clear();
    }
}