// 📁 src/main.js - DIAGNÓSTICO COMPLETO
import { GameManager } from './systems/GameManager.js';

// 🔥 AGREGAR FUNCIÓN DE DEBUG AL CARGAR LA PÁGINA (no esperar a DOMContentLoaded)
window.debugApp = () => {
    console.log('🔍 DEBUG TEMPRANO:');
    console.log('- Página cargada:', document.readyState);
    console.log('- GameManager importado:', !!GameManager);
    console.log('- isGameplayMode:', GameManager.isGameplayMode ? GameManager.isGameplayMode() : 'NO DISPONIBLE');
    console.log('- URL:', window.location.href);
    console.log('- localStorage:', localStorage.getItem('gameplayConfig'));
    console.log('- gameplayManager:', window.gameplayManager);
    console.log('- gameManager:', window.gameManager);
    console.log('- game:', window.game);
};

console.log('🔄 main.js cargado - debugApp() disponible');

document.addEventListener('DOMContentLoaded', async () => {
    try {
        console.log('🚀 DOMContentLoaded - Iniciando aplicación...');
        console.log('📍 URL completa:', window.location.href);

        // Verificar método estático
        console.log('🔍 Verificando GameManager:');
        console.log('- GameManager:', GameManager);
        console.log('- isGameplayMode método:', typeof GameManager.isGameplayMode);

        if (typeof GameManager.isGameplayMode !== 'function') {
            throw new Error('GameManager.isGameplayMode no es una función');
        }

        const isGameplay = GameManager.isGameplayMode();
        console.log('🎮 Modo Gameplay detectado?:', isGameplay);

        if (isGameplay) {
            console.log('🎮🎮 INICIANDO MODO GAMEPLAY 🎮🎮');

            // Verificar que el método existe
            if (typeof GameManager.initializeAsGameplay !== 'function') {
                throw new Error('GameManager.initializeAsGameplay no es una función');
            }

            console.log('🔄 Llamando a initializeAsGameplay()...');
            window.gameplayManager = await GameManager.initializeAsGameplay();
            console.log('✅ GameplayManager inicializado:', window.gameplayManager);

        } else {
            console.log('🏗️ INICIANDO MODO EDITOR');
            const gameManager = new GameManager();

            if (typeof gameManager.initialize !== 'function') {
                throw new Error('gameManager.initialize no es una función');
            }

            await gameManager.initialize();
            window.gameManager = gameManager;
            console.log('✅ GameManager inicializado:', window.gameManager);
        }

        console.log('🎉 APLICACIÓN INICIALIZADA EXITOSAMENTE');

    } catch (error) {
        console.error('❌ ERROR CRÍTICO EN MAIN.JS:', error);
        console.error('Stack:', error.stack);

        // Mostrar error en pantalla
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.innerHTML = `
                <div style="color: #ff4444; padding: 20px; text-align: center;">
                    <h2>Error cargando la aplicación</h2>
                    <p>${error.message}</p>
                    <details style="margin-top: 10px;">
                        <summary>Detalles técnicos</summary>
                        <pre style="text-align: left; background: #222; padding: 10px; border-radius: 5px;">${error.stack}</pre>
                    </details>
                </div>
            `;
        }
    }
});