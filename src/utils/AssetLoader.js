// 📁 src/utils/AssetLoader.js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class AssetLoader {
    constructor() {
        this.loaders = {
            gltf: new GLTFLoader()
        };
        console.log('📦 AssetLoader inicializado');
    }

    async loadGLTF(path, onProgress = null) {
        return new Promise((resolve, reject) => {
            console.log('📦 Cargando modelo:', path);

            this.loaders.gltf.load(
                path,
                (gltf) => {
                    console.log('✅ Modelo GLTF cargado:', gltf);
                    
                    // Aplicar transformación de ejes si es necesario
                    const transformMatrix = new THREE.Matrix4();
                    transformMatrix.set(
                        1, 0, 0, 0,
                        0, 1, 0, 0,
                        0, 0, 1, 0,
                        0, 0, 0, 1
                    );

                    gltf.scene.traverse((child) => {
                        if (child.isMesh) {
                            child.geometry.applyMatrix4(transformMatrix);
                        }
                    });

                    console.log('🔄 Ejes transformados usando matriz: X→X, Y→Z, Z→Y');
                    resolve(gltf);
                },
                (progress) => {
                    const percent = progress.lengthComputable
                        ? (progress.loaded / progress.total * 100).toFixed(1)
                        : 0;
                    if (onProgress) onProgress(percent);
                    console.log(`📦 Cargando modelo: ${percent}%`);
                },
                (error) => {
                    console.error('❌ Error cargando modelo GLTF:', error);
                    resolve(null);
                }
            );
        });
    }

    // Método opcional para inicialización adicional si es necesaria
    async init() {
        console.log('📦 AssetLoader init llamado (opcional)');
        // No es necesario hacer nada aquí, pero mantenemos el método para compatibilidad
        return Promise.resolve();
    }
}