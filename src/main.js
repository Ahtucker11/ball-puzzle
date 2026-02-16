import { Game } from './core/Game.js';

const game = new Game();
game.init();

// Expose game instance for debugging
window.gameInstance = game;
console.log('Game initialized', game);
