// 📁 src/systems/CameraController.js
import * as THREE from 'three';

export class CameraController {
    constructor(gameManager) {
        this.gameManager = gameManager;
        this.marker = null;
        this.cameraView = null;
        this.isControlling = false;
        
        // Configuración de offsets y límites
        this.config = {
            markerSize: 0.5,
            markerColor: 0x00ff00,
            cameraOffset: new THREE.Vector3(0, 2, 5), // Offset desde el marcador
            minDistance: 1,
            maxDistance: 20
        };
    }

    initialize() {
        this.createMarker();
        this.createCameraView();
        this.setupEventListeners();
        console.log('🎯 CameraController inicializado');
    }

    createMarker() {
        // Crear marcador visual (esfera)
        const geometry = new THREE.SphereGeometry(this.config.markerSize, 16, 16);
        const material = new THREE.MeshBasicMaterial({ 
            color: this.config.markerColor,
            transparent: true,
            opacity: 0.8
        });
        
        this.marker = new THREE.Mesh(geometry, material);
        this.marker.name = "CameraMarker";
        
        // Agregar anillo de selección
        const ringGeometry = new THREE.RingGeometry(this.config.markerSize * 1.2, this.config.markerSize * 1.5, 32);
        const ringMaterial = new THREE.MeshBasicMaterial({ 
            color: 0xffff00, 
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.6
        });
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.x = -Math.PI / 2;
        this.marker.add(ring);

        // Posicionar inicialmente cerca de la rueda
        this.marker.position.set(3, this.gameManager.wheelConfig.wheelHeight + 2, 0);
        
        this.gameManager.game.addObjectToScene(this.marker);
    }

    createCameraView() {
        // Crear representación visual de la vista de cámara
        const group = new THREE.Group();
        group.name = "CameraView";
        
        // Cono de visión de cámara
        const coneGeometry = new THREE.ConeGeometry(0.3, 1, 8);
        const coneMaterial = new THREE.MeshBasicMaterial({ 
            color: 0xff4444,
            transparent: true,
            opacity: 0.7
        });
        const cone = new THREE.Mesh(coneGeometry, coneMaterial);
        cone.rotation.x = Math.PI;
        cone.position.y = 0.5;
        group.add(cone);
        
        // Línea que conecta marcador con vista
        const lineGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 1, 0)
        ]);
        const lineMaterial = new THREE.LineBasicMaterial({ color: 0xff4444 });
        const line = new THREE.Line(lineGeometry, lineMaterial);
        group.add(line);

        this.cameraView = group;
        this.updateCameraView();
        this.gameManager.game.addObjectToScene(this.cameraView);
    }

    updateCameraView() {
        if (!this.marker || !this.cameraView) return;
        
        // Posicionar la vista de cámara con offset
        this.cameraView.position.copy(this.marker.position);
        this.cameraView.position.y += this.config.cameraOffset.y;
        this.cameraView.position.z += this.config.cameraOffset.z;
        
        // Rotar hacia el marcador
        this.cameraView.lookAt(this.marker.position);
    }

    setupEventListeners() {
        // Event listeners para mover el marcador
        document.addEventListener('keydown', (event) => this.handleKeyPress(event));
        
        // Hacer el marcador arrastrable (opcional)
        this.makeMarkerDraggable();
    }

    handleKeyPress(event) {
        if (!this.isControlling) return;

        const moveSpeed = 0.5;
        const moveVector = new THREE.Vector3();

        switch(event.key.toLowerCase()) {
            case 'arrowup':
            case 'w':
                moveVector.z = -moveSpeed;
                break;
            case 'arrowdown':
            case 's':
                moveVector.z = moveSpeed;
                break;
            case 'arrowleft':
            case 'a':
                moveVector.x = -moveSpeed;
                break;
            case 'arrowright':
            case 'd':
                moveVector.x = moveSpeed;
                break;
            case ' ':
                // Espacio para subir/bajar
                moveVector.y = event.shiftKey ? -moveSpeed : moveSpeed;
                break;
            case 'r':
                // Resetear posición
                this.resetMarkerPosition();
                break;
        }

        if (moveVector.length() > 0) {
            this.marker.position.add(moveVector);
            this.updateCameraView();
            this.broadcastCameraPosition();
        }
    }

    makeMarkerDraggable() {
        // Implementación básica de arrastre (puedes mejorarla con Raycaster)
        let isDragging = false;
        
        this.marker.userData.isDraggable = true;
        
        // Simular arrastre con teclas + mouse
        document.addEventListener('mousedown', (event) => {
            if (event.button === 0) { // Click izquierdo
                // Aquí podrías implementar detección de click en el marcador con Raycaster
                isDragging = true;
            }
        });

        document.addEventListener('mousemove', (event) => {
            if (isDragging && this.marker) {
                // Movimiento básico basado en movimiento del mouse
                // (Implementación completa requeriría Raycaster)
                this.marker.position.x += event.movementX * 0.01;
                this.marker.position.y -= event.movementY * 0.01;
                this.updateCameraView();
                this.broadcastCameraPosition();
            }
        });

        document.addEventListener('mouseup', () => {
            isDragging = false;
        });
    }

    broadcastCameraPosition() {
        // Emitir evento con la posición actual de la cámara
        const cameraData = this.getCameraData();
        
        const event = new CustomEvent('cameraPositionChanged', {
            detail: cameraData
        });
        window.dispatchEvent(event);
        
        // También enviar a la ventana de gameplay si está abierta
        this.sendToGameplayWindow(cameraData);
    }

    getCameraData() {
        return {
            position: this.cameraView.position.toArray(),
            target: this.marker.position.toArray(),
            markerPosition: this.marker.position.toArray()
        };
    }

    sendToGameplayWindow(cameraData) {
        // Enviar datos a la ventana de gameplay si está abierta
        if (window.gameplayWindow && !window.gameplayWindow.closed) {
            try {
                window.gameplayWindow.postMessage({
                    type: 'CAMERA_UPDATE',
                    data: cameraData
                }, '*');
            } catch (error) {
                console.warn('No se pudo enviar datos a la ventana gameplay:', error);
            }
        }
    }

    setControlling(active) {
        this.isControlling = active;
        
        // Cambiar apariencia del marcador cuando está activo
        if (this.marker) {
            this.marker.material.color.setHex(active ? 0xff0000 : 0x00ff00);
            this.marker.material.opacity = active ? 1.0 : 0.8;
        }
        
        console.log(`🎯 Control de cámara ${active ? 'activado' : 'desactivado'}`);
    }

    resetMarkerPosition() {
        this.marker.position.set(3, this.gameManager.wheelConfig.wheelHeight + 2, 0);
        this.updateCameraView();
        this.broadcastCameraPosition();
    }

    update() {
        // Actualizaciones por frame si son necesarias
        if (this.isControlling) {
            this.updateCameraView();
        }
    }
}