// 猜数字对战游戏
let gameState = 'setup1'; // setup1, setup2, playing, ended
let player1Number = null;
let player2Number = null;
let currentPlayer = 1;
let attempts1 = 0;
let attempts2 = 0;
let pendingFairnessCheck = false; // 先手赢了，等待后手最后一次机会

const setupPhase = document.getElementById('setupPhase');
const gamePhase = document.getElementById('gamePhase');
const setupText = document.getElementById('setupText');
const setupBoard = document.getElementById('setupBoard');
const board1 = document.getElementById('board1');
const board2 = document.getElementById('board2');
const hint1 = document.getElementById('hint1');
const hint2 = document.getElementById('hint2');
const status1 = document.getElementById('status1');
const status2 = document.getElementById('status2');
const turnIndicator = document.getElementById('turnIndicator');
const gameMessage = document.getElementById('gameMessage');
const restartBtn = document.getElementById('restartBtn');

// 创建棋盘格子
function createCell(number, boardId, isSetup = false) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.textContent = number;
    cell.dataset.number = number;
    
    if (isSetup) {
        cell.addEventListener('click', () => handleSetupClick(number));
    } else {
        cell.addEventListener('click', () => handleGuess(number, boardId));
    }
    
    return cell;
}

// 创建完整棋盘
function createBoard(container, boardId, isSetup = false) {
    container.innerHTML = '';
    for (let i = 1; i <= 100; i++) {
        container.appendChild(createCell(i, boardId, isSetup));
    }
}

// 设置阶段点击
function handleSetupClick(number) {
    if (gameState === 'setup1') {
        player1Number = number;
        gameState = 'setup2';
        setupText.textContent = '玩家 2：请点击棋盘设置你的秘密数字（1-100）';
        // 隐藏玩家1选的数字
        createBoard(setupBoard, null, true);
    } else if (gameState === 'setup2') {
        player2Number = number;
        gameState = 'playing';
        startGame();
    }
}

// 开始游戏
function startGame() {
    setupPhase.style.display = 'none';
    gamePhase.style.display = 'block';
    
    // 创建两个棋盘
    createBoard(board1, 1);
    createBoard(board2, 2);
    
    // 标记秘密数字（只有自己能看到）
    markSecret(board1, player1Number);
    markSecret(board2, player2Number);
    
    updateTurn();
}

// 标记秘密数字（不显示，只记录）
function markSecret(board, number) {
    // 不显示任何标记，完全隐藏
    board.dataset.secret = number;
}

// 处理猜测
function handleGuess(guess, boardId) {
    if (gameState !== 'playing') return;
    
    // 检查是否是当前玩家的回合
    const guessingPlayer = boardId === 1 ? 2 : 1; // 在board1上猜 = 玩家2在猜
    if (guessingPlayer !== currentPlayer) {
        gameMessage.textContent = `⏳ 还没轮到你！`;
        gameMessage.style.color = '#868e96';
        setTimeout(() => {
            gameMessage.textContent = '';
        }, 1500);
        return;
    }
    
    const targetNumber = boardId === 1 ? player1Number : player2Number;
    const board = boardId === 1 ? board1 : board2;
    const status = boardId === 1 ? status1 : status2;
    const cell = board.querySelector(`[data-number="${guess}"]`);
    
    if (cell.classList.contains('guessed')) return;
    
    cell.classList.add('guessed');
    
    if (boardId === 1) attempts2++;
    else attempts1++;
    
    if (guess === targetNumber) {
        // 猜中了！
        cell.classList.add('correct');
        
        if (currentPlayer === 2 && !pendingFairnessCheck) {
            // 后手（玩家2）先猜中，直接获胜
            endGame(2);
        } else if (currentPlayer === 1 && !pendingFairnessCheck) {
            // 先手（玩家1）先猜中，给后手最后一次机会
            pendingFairnessCheck = true;
            gameMessage.textContent = `玩家 1 猜中了！玩家 2 还有最后一次机会...`;
            gameMessage.style.color = '#1971c2';
            currentPlayer = 2;
            updateTurn();
        } else if (pendingFairnessCheck && currentPlayer === 2) {
            // 后手在公平性检查中猜中，比次数
            endGameByAttempts();
        }
        return;
    } else if (guess > targetNumber) {
        cell.classList.add('guessed-high');
        status.textContent = `${guess} 太大了 ↓`;
        status.style.color = '#c92a2a';
        markExcluded(board, guess, 'high');
    } else {
        cell.classList.add('guessed-low');
        status.textContent = `${guess} 太小了 ↑`;
        status.style.color = '#1971c2';
        markExcluded(board, guess, 'low');
    }
    
    // 公平性检查阶段：后手没猜中，先手获胜
    if (pendingFairnessCheck && currentPlayer === 2) {
        endGame(1, true); // 玩家1获胜，后手没猜中
        return;
    }
    
    // 切换回合（公平性检查时玩家2有额外回合）
    if (gameState === 'playing' && !pendingFairnessCheck) {
        currentPlayer = currentPlayer === 1 ? 2 : 1;
        updateTurn();
    }
}

// 标记排除的数字
function markExcluded(board, guess, type) {
    const cells = board.querySelectorAll('.cell');
    cells.forEach(cell => {
        const num = parseInt(cell.dataset.number);
        if (!cell.classList.contains('guessed') && !cell.classList.contains('secret')) {
            if (type === 'high' && num > guess) {
                cell.classList.add('excluded');
            } else if (type === 'low' && num < guess) {
                cell.classList.add('excluded');
            }
        }
    });
}

// 更新回合显示
function updateTurn() {
    const player1Section = board1.parentElement;
    const player2Section = board2.parentElement;
    
    if (currentPlayer === 1) {
        turnIndicator.textContent = '🎮 玩家 1 的回合（猜右边）';
        turnIndicator.style.background = '#e7f5ff';
        player1Section.classList.add('active');
        player1Section.classList.remove('inactive');
        player2Section.classList.add('inactive');
        player2Section.classList.remove('active');
        board1.classList.add('disabled');
        board2.classList.remove('disabled');
    } else {
        turnIndicator.textContent = '🎮 玩家 2 的回合（猜左边）';
        turnIndicator.style.background = '#fff0f6';
        player2Section.classList.add('active');
        player2Section.classList.remove('inactive');
        player1Section.classList.add('inactive');
        player1Section.classList.remove('active');
        board2.classList.add('disabled');
        board1.classList.remove('disabled');
    }
}

// 游戏结束（某人直接猜中获胜）
function endGame(winner, missed = false) {
    gameState = 'ended';
    
    if (missed && winner === 1) {
        // 先手获胜，后手没猜中
        gameMessage.textContent = `🏆 玩家 1 获胜！后手还没猜中`;
    } else {
        gameMessage.textContent = `🏆 玩家 ${winner} 获胜！`;
    }
    
    gameMessage.style.color = '#2b8a3e';
    turnIndicator.textContent = '游戏结束';
    restartBtn.style.display = 'inline-block';
    
    // 显示答案
    hint1.textContent = `答案：${player1Number}`;
    hint2.textContent = `答案：${player2Number}`;
}

// 公平性检查后的结束（比次数）
function endGameByAttempts() {
    gameState = 'ended';
    
    let resultText = '';
    if (attempts1 < attempts2) {
        resultText = `🏆 玩家 1 获胜！（${attempts1} 次 < ${attempts2} 次）`;
        gameMessage.style.color = '#2b8a3e';
    } else if (attempts2 < attempts1) {
        resultText = `🏆 玩家 2 获胜！（${attempts2} 次 < ${attempts1} 次）`;
        gameMessage.style.color = '#2b8a3e';
    } else {
        resultText = `🤝 平局！都是 ${attempts1} 次`;
        gameMessage.style.color = '#f08c00';
    }
    
    gameMessage.textContent = resultText;
    turnIndicator.textContent = '游戏结束';
    restartBtn.style.display = 'inline-block';
    
    // 显示答案
    hint1.textContent = `答案：${player1Number}`;
    hint2.textContent = `答案：${player2Number}`;
}

// 重新开始
restartBtn.addEventListener('click', function() {
    gameState = 'setup1';
    player1Number = null;
    player2Number = null;
    currentPlayer = 1;
    attempts1 = 0;
    attempts2 = 0;
    pendingFairnessCheck = false;
    
    setupPhase.style.display = 'block';
    gamePhase.style.display = 'none';
    setupText.textContent = '玩家 1：请点击棋盘设置你的秘密数字（1-100）';
    gameMessage.textContent = '';
    restartBtn.style.display = 'none';
    status1.textContent = '';
    status2.textContent = '';
    hint1.textContent = '猜玩家 2 的数字';
    hint2.textContent = '猜玩家 1 的数字';
    
    createBoard(setupBoard, null, true);
});

// 初始化
createBoard(setupBoard, null, true);
