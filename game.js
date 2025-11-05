// 游戏配置
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 游戏状态
let gameState = 'start'; // start, playing, paused, gameOver
let score = 0;
let lives = 3;
let animationId;

// 玩家飞机
class Player {
    constructor() {
        this.width = 40;
        this.height = 40;
        this.x = canvas.width / 2 - this.width / 2;
        this.y = canvas.height - 100;
        this.speed = 5;
        this.bullets = [];
    }

    draw() {
        // 绘制玩家飞机
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        
        // 飞机主体
        ctx.fillStyle = '#4ecdc4';
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(-15, 15);
        ctx.lineTo(15, 15);
        ctx.closePath();
        ctx.fill();
        
        // 驾驶舱
        ctx.fillStyle = '#ffe66d';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // 机翼
        ctx.fillStyle = '#ff6b6b';
        ctx.fillRect(-20, 5, 8, 3);
        ctx.fillRect(12, 5, 8, 3);
        
        ctx.restore();
    }

    move(direction) {
        if (direction === 'left' && this.x > 0) {
            this.x -= this.speed;
        }
        if (direction === 'right' && this.x < canvas.width - this.width) {
            this.x += this.speed;
        }
        if (direction === 'up' && this.y > 0) {
            this.y -= this.speed;
        }
        if (direction === 'down' && this.y < canvas.height - this.height) {
            this.y += this.speed;
        }
    }

    shoot() {
        this.bullets.push(new Bullet(this.x + this.width / 2 - 2, this.y));
    }

    update() {
        this.bullets = this.bullets.filter(bullet => bullet.y > 0);
        this.bullets.forEach(bullet => bullet.update());
    }
}

// 子弹类
class Bullet {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 4;
        this.height = 15;
        this.speed = 8;
    }

    draw() {
        ctx.fillStyle = '#ffe66d';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ffe66d';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.shadowBlur = 0;
    }

    update() {
        this.y -= this.speed;
        this.draw();
    }
}

// 敌机类
class Enemy {
    constructor() {
        this.width = 35;
        this.height = 35;
        this.x = Math.random() * (canvas.width - this.width);
        this.y = -this.height;
        this.speed = 2 + Math.random() * 2;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        
        // 敌机主体
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.lineTo(-12, -15);
        ctx.lineTo(12, -15);
        ctx.closePath();
        ctx.fill();
        
        // 敌机标记
        ctx.fillStyle = '#c92a2a';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }

    update() {
        this.y += this.speed;
        this.draw();
    }
}

// 爆炸效果
class Explosion {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.particles = [];
        this.lifespan = 30;
        
        for (let i = 0; i < 15; i++) {
            this.particles.push({
                x: 0,
                y: 0,
                vx: (Math.random() - 0.5) * 6,
                vy: (Math.random() - 0.5) * 6,
                size: Math.random() * 4 + 2,
                color: ['#ff6b6b', '#ffe66d', '#4ecdc4'][Math.floor(Math.random() * 3)]
            });
        }
    }

    draw() {
        this.particles.forEach(p => {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(this.x + p.x, this.y + p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    update() {
        this.lifespan--;
        this.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.size *= 0.95;
        });
        this.draw();
    }
}

// 游戏对象
const player = new Player();
let enemies = [];
let explosions = [];
let keys = {};
let mouseX = null;
let enemySpawnTimer = 0;
let lastShootTime = 0;

// 键盘事件
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === ' ' && gameState === 'playing') {
        e.preventDefault();
        const now = Date.now();
        if (now - lastShootTime > 200) {
            player.shoot();
            lastShootTime = now;
        }
    }
    if (e.key === 'p' || e.key === 'P') {
        togglePause();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// 鼠标事件
canvas.addEventListener('mousemove', (e) => {
    if (gameState === 'playing') {
        const rect = canvas.getBoundingClientRect();
        mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        player.x = mouseX - player.width / 2;
        player.y = mouseY - player.height / 2;
        player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
        player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));
    }
});

canvas.addEventListener('click', () => {
    if (gameState === 'playing') {
        player.shoot();
    }
});

// 碰撞检测
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// 更新游戏
function update() {
    if (gameState !== 'playing') return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 绘制星空背景
    drawStars();

    // 玩家移动
    if (keys['ArrowLeft'] || keys['a'] || keys['A']) player.move('left');
    if (keys['ArrowRight'] || keys['d'] || keys['D']) player.move('right');
    if (keys['ArrowUp'] || keys['w'] || keys['W']) player.move('up');
    if (keys['ArrowDown'] || keys['s'] || keys['S']) player.move('down');

    // 更新和绘制玩家
    player.update();
    player.draw();

    // 生成敌机
    enemySpawnTimer++;
    if (enemySpawnTimer > 60) {
        enemies.push(new Enemy());
        enemySpawnTimer = 0;
    }

    // 更新敌机
    enemies = enemies.filter(enemy => enemy.y < canvas.height);
    enemies.forEach(enemy => {
        enemy.update();

        // 检测玩家子弹击中敌机
        player.bullets.forEach((bullet, bulletIndex) => {
            if (checkCollision(bullet, enemy)) {
                explosions.push(new Explosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2));
                player.bullets.splice(bulletIndex, 1);
                enemies.splice(enemies.indexOf(enemy), 1);
                score += 10;
                updateScore();
            }
        });

        // 检测敌机撞到玩家
        if (checkCollision(player, enemy)) {
            explosions.push(new Explosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2));
            enemies.splice(enemies.indexOf(enemy), 1);
            lives--;
            updateLives();
            if (lives <= 0) {
                gameOver();
            }
        }
    });

    // 更新爆炸效果
    explosions = explosions.filter(exp => exp.lifespan > 0);
    explosions.forEach(exp => exp.update());

    animationId = requestAnimationFrame(update);
}

// 绘制星空背景
let stars = [];
for (let i = 0; i < 100; i++) {
    stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2,
        speed: Math.random() * 0.5 + 0.2
    });
}

function drawStars() {
    stars.forEach(star => {
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
        
        star.y += star.speed;
        if (star.y > canvas.height) {
            star.y = 0;
            star.x = Math.random() * canvas.width;
        }
    });
}

// 更新分数
function updateScore() {
    document.getElementById('score').textContent = score;
}

// 更新生命
function updateLives() {
    const hearts = '❤'.repeat(lives);
    document.getElementById('lives').textContent = hearts;
}

// 暂停/继续
function togglePause() {
    if (gameState === 'playing') {
        gameState = 'paused';
        cancelAnimationFrame(animationId);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.font = '40px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('暂停', canvas.width / 2, canvas.height / 2);
    } else if (gameState === 'paused') {
        gameState = 'playing';
        update();
    }
}

// 游戏结束
function gameOver() {
    gameState = 'gameOver';
    cancelAnimationFrame(animationId);
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOverScreen').classList.remove('hidden');
}

// 开始游戏
function startGame() {
    gameState = 'playing';
    score = 0;
    lives = 3;
    enemies = [];
    explosions = [];
    player.bullets = [];
    player.x = canvas.width / 2 - player.width / 2;
    player.y = canvas.height - 100;
    
    updateScore();
    updateLives();
    
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
    
    update();
}

// 按钮事件
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

// 初始化
updateScore();
updateLives();
