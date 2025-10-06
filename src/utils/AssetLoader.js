// 📁 src/utils/AssetLoader.js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { TextureLoader } from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';

export class AssetLoader {
    constructor() {
        this.loaders = {
            gltf: new GLTFLoader(),
            texture: new TextureLoader(),
            font: new FontLoader()
        };

        this.assets = new Map();
        this.loadingPromises = new Map();
        this.progressCallbacks = new Set();
        
        // Configurar Draco Loader para modelos comprimidos
        this.setupDRACOLoader();
        
        console.log('📦 AssetLoader inicializado');
    }

    async init() {
        // Precargar assets esenciales si es necesario
        await this.preloadEssentialAssets();
    }

    setupDRACOLoader() {
        const dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
        this.loaders.gltf.setDRACOLoader(dracoLoader);
    }

    // Precargar assets esenciales
    async preloadEssentialAssets() {
        const essentialAssets = [
            // Puedes agregar assets que siempre necesites aquí
        ];

        if (essentialAssets.length > 0) {
            console.log('🚀 Precargando assets esenciales...');
            await Promise.all(essentialAssets.map(asset => this.load(asset)));
        }
    }

    // Cargar cualquier tipo de asset
    async load(assetConfig) {
        const config = {
            type: 'auto', // 'gltf', 'texture', 'font', 'audio', 'json'
            url: '',
            name: '',
            options: {},
            ...assetConfig
        };

        // Verificar si ya está cargado
        if (this.assets.has(config.name)) {
            return this.assets.get(config.name);
        }

        // Verificar si ya se está cargando
        if (this.loadingPromises.has(config.name)) {
            return this.loadingPromises.get(config.name);
        }

        // Determinar tipo si es auto
        if (config.type === 'auto') {
            config.type = this.detectAssetType(config.url);
        }

        console.log(`📦 Cargando asset: ${config.name} (${config.type})`);

        const loadPromise = this.loadByType(config);
        this.loadingPromises.set(config.name, loadPromise);

        try {
            const asset = await loadPromise;
            this.assets.set(config.name, asset);
            this.loadingPromises.delete(config.name);
            
            console.log(`✅ Asset cargado: ${config.name}`);
            return asset;
        } catch (error) {
            this.loadingPromises.delete(config.name);
            console.error(`❌ Error cargando asset ${config.name}:`, error);
            throw error;
        }
    }

    // Cargar múltiples assets
    async loadMultiple(assetsConfig) {
        const loadPromises = assetsConfig.map(assetConfig => this.load(assetConfig));
        
        console.log(`📦 Cargando ${assetsConfig.length} assets...`);
        
        try {
            const results = await Promise.all(loadPromises);
            console.log(`✅ Todos los assets cargados (${assetsConfig.length})`);
            return results;
        } catch (error) {
            console.error('❌ Error cargando múltiples assets:', error);
            throw error;
        }
    }

    // Cargar por tipo
    loadByType(config) {
        switch (config.type) {
            case 'gltf':
                return this.loadGLTF(config.url, config.options);
            case 'texture':
                return this.loadTexture(config.url, config.options);
            case 'font':
                return this.loadFont(config.url);
            case 'audio':
                return this.loadAudio(config.url, config.options);
            case 'json':
                return this.loadJSON(config.url);
            default:
                throw new Error(`Tipo de asset no soportado: ${config.type}`);
        }
    }

    // Cargar modelo GLTF/GLB
    loadGLTF(url, options = {}) {
        return new Promise((resolve, reject) => {
            this.loaders.gltf.load(
                url,
                (gltf) => {
                    // Post-procesamiento del modelo
                    this.processGLTFModel(gltf, options);
                    resolve(gltf);
                },
                (progress) => {
                    this.onProgress(progress, url);
                },
                (error) => {
                    reject(new Error(`Error cargando GLTF ${url}: ${error.message}`));
                }
            );
        });
    }

    // Procesar modelo GLTF después de cargar
    processGLTFModel(gltf, options) {
        gltf.scene.traverse((child) => {
            if (child.isMesh) {
                // Mejorar materiales
                if (child.material) {
                    child.material.metalness = options.metalness ?? 0.1;
                    child.material.roughness = options.roughness ?? 0.8;
                    
                    // Configurar color space para texturas
                    if (child.material.map) {
                        child.material.map.colorSpace = THREE.SRGBColorSpace;
                    }
                }
                
                // Configurar sombras
                child.castShadow = options.castShadow ?? true;
                child.receiveShadow = options.receiveShadow ?? true;
            }
        });

        // Calcular bounding box
        const bbox = new THREE.Box3().setFromObject(gltf.scene);
        gltf.userData = {
            ...gltf.userData,
            boundingBox: bbox,
            center: bbox.getCenter(new THREE.Vector3()),
            size: bbox.getSize(new THREE.Vector3())
        };
    }

    // Cargar textura
    loadTexture(url, options = {}) {
        return new Promise((resolve, reject) => {
            this.loaders.texture.load(
                url,
                (texture) => {
                    // Configurar textura
                    texture.colorSpace = options.colorSpace ?? THREE.SRGBColorSpace;
                    texture.wrapS = options.wrapS ?? THREE.RepeatWrapping;
                    texture.wrapT = options.wrapT ?? THREE.RepeatWrapping;
                    
                    if (options.repeat) {
                        texture.repeat.set(options.repeat[0], options.repeat[1]);
                    }
                    
                    resolve(texture);
                },
                (progress) => {
                    this.onProgress(progress, url);
                },
                (error) => {
                    reject(new Error(`Error cargando textura ${url}: ${error.message}`));
                }
            );
        });
    }

    // Cargar fuente
    loadFont(url) {
        return new Promise((resolve, reject) => {
            this.loaders.font.load(
                url,
                (font) => {
                    resolve(font);
                },
                (progress) => {
                    this.onProgress(progress, url);
                },
                (error) => {
                    reject(new Error(`Error cargando fuente ${url}: ${error.message}`));
                }
            );
        });
    }

    // Cargar audio (simplificado)
    loadAudio(url) {
        return new Promise((resolve, reject) => {
            const audio = new Audio();
            audio.addEventListener('canplaythrough', () => resolve(audio));
            audio.addEventListener('error', (error) => reject(error));
            audio.src = url;
        });
    }

    // Cargar JSON
    async loadJSON(url) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.json();
        } catch (error) {
            throw new Error(`Error cargando JSON ${url}: ${error.message}`);
        }
    }

    // Detectar tipo de asset por extensión
    detectAssetType(url) {
        const extension = url.split('.').pop().toLowerCase();
        
        const typeMap = {
            'gltf': 'gltf',
            'glb': 'gltf',
            'jpg': 'texture',
            'jpeg': 'texture',
            'png': 'texture',
            'webp': 'texture',
            'json': 'json',
            'ttf': 'font',
            'woff': 'font',
            'mp3': 'audio',
            'wav': 'audio',
            'ogg': 'audio'
        };

        return typeMap[extension] || 'unknown';
    }

    // Manejar progreso de carga
    onProgress(progress, url) {
        const percent = progress.lengthComputable 
            ? (progress.loaded / progress.total * 100).toFixed(1)
            : 0;

        // Notificar a los callbacks de progreso
        this.progressCallbacks.forEach(callback => {
            try {
                callback({
                    url: url,
                    loaded: progress.loaded,
                    total: progress.total,
                    percent: percent
                });
            } catch (error) {
                console.error('Error en callback de progreso:', error);
            }
        });
    }

    // Registrar callback de progreso
    onProgress(callback) {
        this.progressCallbacks.add(callback);
        return () => this.progressCallbacks.delete(callback);
    }

    // Obtener asset cargado
    get(name) {
        const asset = this.assets.get(name);
        if (!asset) {
            console.warn(`⚠️ Asset no encontrado: ${name}`);
        }
        return asset;
    }

    // Clonar modelo GLTF
    cloneModel(name) {
        const gltf = this.get(name);
        if (gltf && gltf.scene) {
            return gltf.scene.clone(true);
        }
        return null;
    }

    // Verificar si un asset está cargado
    isLoaded(name) {
        return this.assets.has(name);
    }

    // Verificar si se está cargando
    isLoading(name) {
        return this.loadingPromises.has(name);
    }

    // Obtener lista de assets cargados
    getLoadedAssets() {
        return Array.from(this.assets.keys());
    }

    // Limpiar assets
    unload(name) {
        const asset = this.assets.get(name);
        if (asset) {
            // Liberar recursos de Three.js
            if (asset.dispose) {
                asset.dispose();
            } else if (asset.scene) {
                asset.scene.traverse(child => {
                    if (child.isMesh) {
                        if (child.geometry) child.geometry.dispose();
                        if (child.material) {
                            if (Array.isArray(child.material)) {
                                child.material.forEach(m => m.dispose());
                            } else {
                                child.material.dispose();
                            }
                        }
                    }
                });
            }
            
            this.assets.delete(name);
            console.log(`🗑️ Asset descargado: ${name}`);
        }
    }

    // Limpiar todos los assets
    dispose() {
        this.getLoadedAssets().forEach(name => this.unload(name));
        this.loadingPromises.clear();
        this.progressCallbacks.clear();
        console.log('🧹 AssetLoader limpiado completamente');
    }

    // Utilidades para assets comunes
    createPlaceholderTexture(color = 0x888888, width = 256, height = 256) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        
        const context = canvas.getContext('2d');
        context.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
        context.fillRect(0, 0, width, height);
        
        // Patrón de grid para debug
        context.strokeStyle = '#666666';
        context.lineWidth = 1;
        for (let x = 0; x < width; x += 32) {
            context.moveTo(x, 0);
            context.lineTo(x, height);
        }
        for (let y = 0; y < height; y += 32) {
            context.moveTo(0, y);
            context.lineTo(width, y);
        }
        context.stroke();
        
        const texture = new THREE.CanvasTexture(canvas);
        texture.name = 'placeholder';
        return texture;
    }

    createColorTexture(color) {
        const canvas = document.createElement('canvas');
        canvas.width = 4;
        canvas.height = 4;
        
        const context = canvas.getContext('2d');
        context.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
        context.fillRect(0, 0, 4, 4);
        
        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }
}