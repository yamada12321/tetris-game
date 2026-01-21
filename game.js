// ゲーム設定
const GRID_WIDTH = 10;
const GRID_HEIGHT = 16;
const BLOCK_SIZE = 24;

// テトリミノの定義
const TETROMINOS = {
    I: {
        blocks: [[1, 1, 1, 1]],
        color: '#00f0f0'
    },
    O: {
        blocks: [[1, 1], [1, 1]],
        color: '#f0f000'
    },
    T: {
        blocks: [[0, 1, 0], [1, 1, 1]],
        color: '#a000f0'
    },
    S: {
        blocks: [[0, 1, 1], [1, 1, 0]],
        color: '#00f000'
    },
    Z: {
        blocks: [[1, 1, 0], [0, 1, 1]],
        color: '#f00000'
    },
    J: {
        blocks: [[1, 0, 0], [1, 1, 1]],
        color: '#0000f0'
    },
    L: {
        blocks: [[0, 0, 1], [1, 1, 1]],
        color: '#f0a000'
    }
};

const TETROMINO_KEYS = Object.keys(TETROMINOS);

// ゲーム状態
let gameState = {
    grid: [],
    currentPiece: null,
    nextPiece: null,
    score: 0,
    lines: 0,
    level: 1,
    isGameOver: false,
    isPaused: false,
    isPlaying: false
};

// DOM要素
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('nextCanvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreDisplay = document.getElementById('score');
const levelDisplay = document.getElementById('level');
const linesDisplay = document.getElementById('lines');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const gameOverModal = document.getElementById('gameOverModal');
const finalScoreDisplay = document.getElementById('finalScore');
const restartBtn = document.getElementById('restartBtn');

// ゲームループ用
let gameLoopInterval = null;
let dropSpeed = 1000; // ミリ秒

// 初期化
function initGame() {
    gameState.grid = Array(GRID_HEIGHT).fill(null).map(() => Array(GRID_WIDTH).fill(0));
    gameState.score = 0;
    gameState.lines = 0;
    gameState.level = 1;
    gameState.isGameOver = false;
    gameState.isPaused = false;
    gameState.isPlaying = true;
    
    gameState.currentPiece = generateNewPiece();
    gameState.nextPiece = generateNewPiece();
    
    updateDisplay();
    drawGame();
}

// 新しいピースを生成
function generateNewPiece() {
    const type = TETROMINO_KEYS[Math.floor(Math.random() * TETROMINO_KEYS.length)];
    const tetromino = TETROMINOS[type];
    
    return {
        type: type,
        blocks: tetromino.blocks.map(row => [...row]),
        color: tetromino.color,
        x: Math.floor(GRID_WIDTH / 2) - 1,
        y: 0
    };
}

// ピースを回転
function rotatePiece(piece) {
    const rotated = piece.blocks[0].map((_, i) => 
        piece.blocks.map(row => row[i]).reverse()
    );
    
    return {
        ...piece,
        blocks: rotated
    };
}

// ピースを一気に下まで落とす
function hardDrop(piece) {
    let dropY = piece.y;
    while (canPlace(piece, piece.x, dropY + 1)) {
        dropY++;
    }
    const droppedDistance = dropY - piece.y;
    gameState.score += droppedDistance * 2 * gameState.level; // ドロップボーナス
    piece.y = dropY;
}

// ピースが配置可能か確認
function canPlace(piece, x, y) {
    for (let row = 0; row < piece.blocks.length; row++) {
        for (let col = 0; col < piece.blocks[row].length; col++) {
            if (piece.blocks[row][col]) {
                const gridX = x + col;
                const gridY = y + row;
                
                if (gridX < 0 || gridX >= GRID_WIDTH || gridY >= GRID_HEIGHT) {
                    return false;
                }
                
                if (gridY >= 0 && gameState.grid[gridY][gridX]) {
                    return false;
                }
            }
        }
    }
    return true;
}

// ピースをグリッドに配置
function placePiece(piece) {
    for (let row = 0; row < piece.blocks.length; row++) {
        for (let col = 0; col < piece.blocks[row].length; col++) {
            if (piece.blocks[row][col]) {
                const gridY = piece.y + row;
                const gridX = piece.x + col;
                
                if (gridY >= 0 && gridY < GRID_HEIGHT && gridX >= 0 && gridX < GRID_WIDTH) {
                    gameState.grid[gridY][gridX] = piece.color;
                }
            }
        }
    }
}

// 完成した行を削除
function clearLines() {
    let clearedLines = 0;
    
    for (let row = GRID_HEIGHT - 1; row >= 0; row--) {
        if (gameState.grid[row].every(cell => cell !== 0)) {
            gameState.grid.splice(row, 1);
            gameState.grid.unshift(Array(GRID_WIDTH).fill(0));
            clearedLines++;
            row++; // スプライス後、同じ行をもう一度チェック
        }
    }
    
    if (clearedLines > 0) {
        const points = [0, 100, 300, 500, 800];
        gameState.score += points[clearedLines] * gameState.level;
        gameState.lines += clearedLines;
        
        // レベルアップ判定
        gameState.level = Math.floor(gameState.lines / 10) + 1;
        dropSpeed = Math.max(100, 1000 - (gameState.level - 1) * 100);
    }
}

// ゲーム更新
function update() {
    if (gameState.isPaused || gameState.isGameOver || !gameState.isPlaying) {
        return;
    }
    
    // ピースを下に移動
    if (canPlace(gameState.currentPiece, gameState.currentPiece.x, gameState.currentPiece.y + 1)) {
        gameState.currentPiece.y++;
    } else {
        // ピースを配置
        placePiece(gameState.currentPiece);
        clearLines();
        
        // 次のピースに移動
        gameState.currentPiece = gameState.nextPiece;
        gameState.nextPiece = generateNewPiece();
        
        // ゲームオーバー判定
        if (!canPlace(gameState.currentPiece, gameState.currentPiece.x, gameState.currentPiece.y)) {
            endGame();
            return;
        }
    }
    
    updateDisplay();
    drawGame();
}

// ゲーム終了
function endGame() {
    gameState.isGameOver = true;
    gameState.isPlaying = false;
    clearInterval(gameLoopInterval);
    finalScoreDisplay.textContent = gameState.score;
    gameOverModal.classList.remove('hidden');
    startBtn.disabled = false;
    pauseBtn.disabled = true;
}

// 表示更新
function updateDisplay() {
    scoreDisplay.textContent = gameState.score;
    levelDisplay.textContent = gameState.level;
    linesDisplay.textContent = gameState.lines;
    drawNextPiece();
}

// ゲーム描画
function drawGame() {
    // 背景
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // グリッド線
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_WIDTH; i++) {
        ctx.beginPath();
        ctx.moveTo(i * BLOCK_SIZE, 0);
        ctx.lineTo(i * BLOCK_SIZE, canvas.height);
        ctx.stroke();
    }
    for (let i = 0; i <= GRID_HEIGHT; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * BLOCK_SIZE);
        ctx.lineTo(canvas.width, i * BLOCK_SIZE);
        ctx.stroke();
    }
    
    // 配置済みブロック
    for (let row = 0; row < GRID_HEIGHT; row++) {
        for (let col = 0; col < GRID_WIDTH; col++) {
            if (gameState.grid[row][col]) {
                drawBlock(col, row, gameState.grid[row][col], ctx);
            }
        }
    }
    
    // 現在のピース
    if (gameState.currentPiece) {
        for (let row = 0; row < gameState.currentPiece.blocks.length; row++) {
            for (let col = 0; col < gameState.currentPiece.blocks[row].length; col++) {
                if (gameState.currentPiece.blocks[row][col]) {
                    drawBlock(
                        gameState.currentPiece.x + col,
                        gameState.currentPiece.y + row,
                        gameState.currentPiece.color,
                        ctx
                    );
                }
            }
        }
    }
}

// ブロック描画
function drawBlock(x, y, color, context) {
    const padding = 1;
    context.fillStyle = color;
    context.fillRect(
        x * BLOCK_SIZE + padding,
        y * BLOCK_SIZE + padding,
        BLOCK_SIZE - padding * 2,
        BLOCK_SIZE - padding * 2
    );
    
    // 枠線
    context.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    context.lineWidth = 1;
    context.strokeRect(
        x * BLOCK_SIZE + padding,
        y * BLOCK_SIZE + padding,
        BLOCK_SIZE - padding * 2,
        BLOCK_SIZE - padding * 2
    );
}

// 次のピース描画
function drawNextPiece() {
    nextCtx.fillStyle = '#f9f9f9';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    
    if (gameState.nextPiece) {
        const piece = gameState.nextPiece;
        const blockSize = 24;
        const offsetX = (nextCanvas.width - piece.blocks[0].length * blockSize) / 2;
        const offsetY = (nextCanvas.height - piece.blocks.length * blockSize) / 2;
        
        for (let row = 0; row < piece.blocks.length; row++) {
            for (let col = 0; col < piece.blocks[row].length; col++) {
                if (piece.blocks[row][col]) {
                    nextCtx.fillStyle = piece.color;
                    nextCtx.fillRect(
                        offsetX + col * blockSize + 1,
                        offsetY + row * blockSize + 1,
                        blockSize - 2,
                        blockSize - 2
                    );
                    
                    nextCtx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
                    nextCtx.lineWidth = 1;
                    nextCtx.strokeRect(
                        offsetX + col * blockSize + 1,
                        offsetY + row * blockSize + 1,
                        blockSize - 2,
                        blockSize - 2
                    );
                }
            }
        }
    }
}

// キーボード操作
document.addEventListener('keydown', (e) => {
    if (!gameState.isPlaying || gameState.isPaused) return;
    
    switch(e.key) {
        case 'ArrowLeft':
            e.preventDefault();
            if (canPlace(gameState.currentPiece, gameState.currentPiece.x - 1, gameState.currentPiece.y)) {
                gameState.currentPiece.x--;
                drawGame();
            }
            break;
        case 'ArrowRight':
            e.preventDefault();
            if (canPlace(gameState.currentPiece, gameState.currentPiece.x + 1, gameState.currentPiece.y)) {
                gameState.currentPiece.x++;
                drawGame();
            }
            break;
        case 'ArrowDown':
            e.preventDefault();
            if (canPlace(gameState.currentPiece, gameState.currentPiece.x, gameState.currentPiece.y + 1)) {
                gameState.currentPiece.y++;
                gameState.score += gameState.level;
                updateDisplay();
                drawGame();
            }
            break;
        case ' ':
            e.preventDefault();
            hardDrop(gameState.currentPiece);
            // ピースを配置
            placePiece(gameState.currentPiece);
            clearLines();
            
            // 次のピースに移動
            gameState.currentPiece = gameState.nextPiece;
            gameState.nextPiece = generateNewPiece();
            
            // ゲームオーバー判定
            if (!canPlace(gameState.currentPiece, gameState.currentPiece.x, gameState.currentPiece.y)) {
                endGame();
                return;
            }
            
            updateDisplay();
            drawGame();
            break;
        case 'Enter':
        case 'w':
        case 'W':
            e.preventDefault();
            const rotated = rotatePiece(gameState.currentPiece);
            if (canPlace(rotated, gameState.currentPiece.x, gameState.currentPiece.y)) {
                gameState.currentPiece = rotated;
                drawGame();
            }
            break;
    }
});

// ボタンイベント
startBtn.addEventListener('click', () => {
    if (!gameState.isPlaying) {
        initGame();
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        gameLoopInterval = setInterval(update, dropSpeed);
    }
});

pauseBtn.addEventListener('click', () => {
    gameState.isPaused = !gameState.isPaused;
    pauseBtn.textContent = gameState.isPaused ? '再開' : '一時停止';
    
    if (!gameState.isPaused) {
        gameLoopInterval = setInterval(update, dropSpeed);
    } else {
        clearInterval(gameLoopInterval);
    }
});

restartBtn.addEventListener('click', () => {
    gameOverModal.classList.add('hidden');
    initGame();
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    gameLoopInterval = setInterval(update, dropSpeed);
});

// 初期表示
drawGame();
drawNextPiece();
