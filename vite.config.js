// 📄 vite.config.js
import { defineConfig } from 'vite';

export default defineConfig({
    // Configuración base si despliegas en subdirectorio
    // base: '/mi-juego/',
    
    // Configuración del servidor de desarrollo
    server: {
        port: 3000,
        open: true,
        host: true
    },
    
    // Configuración de build
    build: {
        outDir: 'dist',
        assetsDir: 'assets',
        sourcemap: false, // Desactivar en producción
        minify: 'terser', // Minificación agresiva
        
        // Optimizaciones específicas
        rollupOptions: {
            output: {
                // Nombres de archivos con hash para cache
                chunkFileNames: 'assets/[name]-[hash].js',
                entryFileNames: 'assets/[name]-[hash].js',
                assetFileNames: 'assets/[name]-[hash].[ext]'
            }
        },
        
        // Límite de advertencias (Three.js puede generar muchas)
        chunkSizeWarningLimit: 1000
    },
    
    // Configuración de assets públicos
    publicDir: 'public',
    
    // Optimizaciones para Three.js
    optimizeDeps: {
        include: ['three']
    }
});