class Play extends Phaser.Scene {
    constructor() {
        super({ key: 'Play' });
    }

    create() {
        AudioManager.init();
        AudioManager.startMusic();
        SpriteFactory.createAll(this);

        this.score = 0;
        this.wave = 1;
        this.bossWave = 1;
        this.boss = null;
        this.bullets = [];
        this.enemies = [];
        this.drops = [];
        this.powerUps = [];
        this.lastShootTime = 0;
        this.lastTrailTime = 0;
        this.bossSpawned = false;
        this.paused = false;
        this.bossesDefeatedThisRun = 0;
        this.killsThisRun = 0;
        this.enemyUid = 0;

        // Prevent SPACE key from immediately pausing when entering from Menu
        this.canPauseKey = false;
        this.time.delayedCall(400, () => {
            this.canPauseKey = true;
        });

        this.streak = 0;
        this.streakTimer = null;
        this.streakText = null;

        this.environment = new Environment(this);
        this.player = new Player(this, 400, 500);

        this.scoreText = this.add.text(16, 16, 'Score: 0', {
            fontSize: '24px', fill: '#ffffff'
        }).setDepth(10);

        this.waveText = this.add.text(784, 16, 'WAVE: 1', {
            fontSize: '24px', fill: '#ffffff', align: 'right'
        }).setDepth(10).setOrigin(1, 0);

        this.envText = this.add.text(784, 48, this.environment.theme.name.toUpperCase(), {
            fontSize: '14px', fill: '#aaaaaa', align: 'right'
        }).setDepth(10).setOrigin(1, 0);

        this.shipText = this.add.text(784, 70, (this.player.shipDef.name + ' | ' + this.player.trait).toUpperCase(), {
            fontSize: '12px', fill: '#00ffff', align: 'right'
        }).setDepth(10).setOrigin(1, 0);

        this.healthGraphics = this.add.graphics().setDepth(10);
        this.drawHealthBar();

        this.weaponText = this.add.text(16, 78, 'WEAPON: BASIC', {
            fontSize: '18px', fill: '#aaaaaa'
        }).setDepth(10);

        this.powerUpText = this.add.text(16, 104, '', {
            fontSize: '16px', fill: '#ffffff'
        }).setDepth(10);

        // --- ON-SCREEN TOUCH BUTTONS ---
        this.pauseBtn = this.add.text(16, 138, '⏸ PAUSE', {
            fontSize: '16px', fill: '#ffffff', backgroundColor: '#333333', padding: { x: 12, y: 8 }
        }).setDepth(25).setInteractive({ useHandCursor: true });

        this.pauseBtn.on('pointerdown', () => {
            AudioManager.click();
            this.togglePause();
        });

        this.bombBtn = this.add.text(685, 535, '💥 BOMB', {
            fontSize: '20px', fill: '#ffffff', backgroundColor: '#880000', padding: { x: 18, y: 12 }
        }).setDepth(25).setInteractive({ useHandCursor: true });

        this.bombBtn.on('pointerdown', () => {
            if (!this.paused) this.screenBomb();
        });

        // --- PAUSE OVERLAY ---
        this.pauseText = this.add.text(400, 260, 'PAUSED', {
            fontSize: '42px', fill: '#ffff00', align: 'center'
        }).setOrigin(0.5).setDepth(30);
        this.pauseText.visible = false;

        this.resumeBtn = this.add.text(400, 335, '▶ RESUME GAME', {
            fontSize: '24px', fill: '#ffffff', backgroundColor: '#007700', padding: { x: 22, y: 12 }
        }).setOrigin(0.5).setDepth(31).setInteractive({ useHandCursor: true });

        this.resumeBtn.on('pointerdown', () => {
            AudioManager.click();
            this.togglePause();
        });
        this.resumeBtn.visible = false;

        this.bossHealthBar = this.add.graphics().setDepth(11);
        this.bossHealthText = this.add.text(400, 44, '', {
            fontSize: '20px', fill: '#ffaa00'
        }).setOrigin(0.5).setDepth(11);
        this.bossHealthBar.visible = false;
        this.bossHealthText.visible = false;

        this.showEnvironmentIntro();

        this.time.addEvent({
            delay: 100,
            callback: this.shootBullet,
            callbackScope: this,
            loop: true
        });

        this.time.addEvent({
            delay: 1000,
            callback: this.spawnEnemy,
            callbackScope: this,
            loop: true
        });

        this.time.addEvent({
            delay: 20000,
            callback: () => {
                if (this.paused) return;
                if (this.boss && this.boss.gameObject && this.boss.gameObject.active) return;
                if (this.wave % 5 === 0 && !this.bossSpawned) return;
                this.wave++;
                this.waveText.setText('WAVE: ' + this.wave);
                this.changeEnvironment();
            },
            loop: true
        });

        this.input.keyboard.on('keydown-SPACE', () => {
            if (this.canPauseKey) {
                this.togglePause();
            }
        });

        this.input.keyboard.on('keydown-B', () => {
            if (!this.paused) this.screenBomb();
        });
    }

    addKillStreak() {
        this.streak++;
        if (this.streakTimer) this.streakTimer.remove(false);
        this.streakTimer = this.time.delayedCall(3000, () => {
            this.streak = 0;
            if (this.streakText && this.streakText.active) this.streakText.destroy();
            this.streakText = null;
        });

        if (this.streak >= 5) {
            let bonus = 0;
            if (this.streak === 5) bonus = 25;
            else if (this.streak === 10) bonus = 50;
            else if (this.streak === 20) bonus = 100;
            else if (this.streak === 30) bonus = 200;

            if (bonus > 0) {
                this.score += bonus;
                this.scoreText.setText('Score: ' + this.score);
            }

            let label = 'x' + this.streak + ' STREAK';
            if (bonus > 0) label += '  +' + bonus;

            if (!this.streakText || !this.streakText.active) {
                this.streakText = this.add.text(400, 140, label, {
                    fontSize: '26px', fill: '#ffaa00'
                }).setOrigin(0.5).setDepth(20);
            }
            this.streakText.setText(label);
            this.streakText.setAlpha(1);
            this.tweens.add({
                targets: this.streakText,
                scaleX: 1.18,
                scaleY: 1.18,
                duration: 120,
                yoyo: true
            });
        }
    }

    resetStreak() {
        this.streak = 0;
        if (this.streakTimer) this.streakTimer.remove(false);
        this.streakTimer = null;
        if (this.streakText && this.streakText.active) this.streakText.destroy();
        this.streakText = null;
    }

    spawnExplosion(x, y, color, big) {
        let count = big ? 36 : 16;
        for (let i = 0; i < count; i++) {
            let p = this.add.image(x, y, 'particle').setDepth(15);
            p.setTint(color);
            p.setScale(Phaser.Math.FloatBetween(0.6, 1.8));
            let angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
            let dist = big ? Phaser.Math.Between(60, 200) : Phaser.Math.Between(30, 110);
            let nx = x + Math.cos(angle) * dist;
            let ny = y + Math.sin(angle) * dist;
            this.tweens.add({
                targets: p,
                x: nx,
                y: ny,
                alpha: 0,
                scale: 0.1,
                duration: Phaser.Math.Between(350, big ? 900 : 650),
                ease: 'Quad.easeOut',
                onComplete: () => p.destroy()
            });
        }
        let flash = this.add.image(x, y, 'particle').setDepth(14);
        flash.setTint(0xffffff);
        flash.setScale(big ? 7 : 3.5);
        flash.alpha = 0.9;
        this.tweens.add({
            targets: flash,
            alpha: 0,
            scale: big ? 12 : 6,
            duration: 180,
            onComplete: () => flash.destroy()
        });
    }

    spawnTrail() {
        if (!this.player || !this.player.gameObject.active) return;
        let px = this.player.gameObject.x + Phaser.Math.Between(-4, 4);
        let py = this.player.gameObject.y + 26;
        let flame = this.add.image(px, py, 'particle').setDepth(7);
        flame.setTint(Math.random() < 0.5 ? 0xff8800 : 0xffcc00);
        flame.setScale(Phaser.Math.FloatBetween(0.8, 1.4));
        this.tweens.add({
            targets: flame,
            y: py + 20,
            alpha: 0,
            scale: 0.15,
            duration: 350,
            onComplete: () => flame.destroy()
        });
    }

    showEnvironmentIntro() {
        let txt = this.add.text(400, 200, this.environment.theme.name, {
            fontSize: '28px', fill: '#ffffff'
        }).setOrigin(0.5).setDepth(20);
        this.tweens.add({
            targets: txt,
            alpha: 0,
            delay: 1000,
            duration: 1000,
            onComplete: () => txt.destroy()
        });
    }

    changeEnvironment() {
        let idx = this.environment.randomThemeIndex();
        this.environment.setTheme(idx);
        this.envText.setText(this.environment.theme.name.toUpperCase());
        this.showEnvironmentIntro();
    }

    togglePause() {
        this.paused = !this.paused;
        this.pauseText.visible = this.paused;
        this.resumeBtn.visible = this.paused;

        if (this.pauseBtn) {
            this.pauseBtn.setText(this.paused ? '▶ RESUME' : '⏸ PAUSE');
            this.pauseBtn.setBackgroundColor(this.paused ? '#006600' : '#333333');
        }

        if (this.paused) {
            AudioManager.stopMusic();
        } else {
            AudioManager.startMusic();
        }
    }

    spawnEnemy() {
        if (this.paused) return;
        if (this.boss && this.boss.gameObject && this.boss.gameObject.active) return;
        if (this.wave % 5 === 0 && !this.bossSpawned) {
            this.spawnBoss();
            this.bossSpawned = true;
            return;
        }
        const x = Phaser.Math.Between(50, 750);
        const enemyHealth = Math.floor(1 + (this.wave * 0.4));
        const enemySpeed = 160 + (this.wave * 8);
        let enemy = new Enemy(this, x, -50);
        enemy.health = enemyHealth;
        enemy.speed = enemySpeed;
        this.enemyUid++;
        enemy.uid = this.enemyUid;
        this.enemies.push(enemy);
    }

    spawnBoss() {
        this.boss = new Boss(this, 400, 95, this.bossWave);
        this.bossHealthBar.visible = true;
        this.bossHealthText.visible = true;
        this.updateBossHealthBar();
        this.spawnExplosion(400, 95, 0xff0000, true);
        AudioManager.bossWarn();
        let warn = this.add.text(400, 14, 'BOSS INCOMING!', {
            fontSize: '34px', fill: '#ff0000'
        }).setOrigin(0.5).setDepth(20);
        this.tweens.add({
            targets: warn,
            alpha: 0,
            delay: 1000,
            duration: 1000,
            onComplete: () => warn.destroy()
        });
    }

    drawHealthBar() {
        let g = this.healthGraphics;
        g.clear();
        g.fillStyle(0x000000, 0.6);
        g.fillRect(16, 48, 204, 24);
        g.fillStyle(0xff0000, 1);
        g.fillRect(18, 50, 200, 20);
        let w = 200 * (this.player.health / this.player.maxHealth);
        g.fillStyle(0x00ff00, 1);
        g.fillRect(18, 50, w, 20);
    }

    updateBossHealthBar() {
        if (!this.boss) return;
        this.bossHealthBar.clear();
        let g = this.bossHealthBar;
        g.fillStyle(0x000000, 0.7);
        g.fillRect(280, 44, 244, 20);
        g.fillStyle(0xff0000, 1);
        g.fillRect(282, 46, 240, 16);
        let w = 240 * (this.boss.health / this.boss.maxHealth);
        g.fillStyle(0xffaa00, 1);
        g.fillRect(282, 46, w, 16);
        this.bossHealthText.setText('BOSS: ' + Math.ceil(this.boss.health) + '/' + this.boss.maxHealth);
    }

    drawPowerUpIndicators() {
        let lines = [];
        if (this.player.shield) lines.push('SHIELD');
        if (this.player.speedBoost) lines.push('SPEED');
        if (this.player.damageBoost) lines.push('DAMAGE');
        this.powerUpText.setText(lines.length > 0 ? lines.join(' | ') : '');
    }

    rollDropType() {
        let luck = this.player.luckBonus || 0;
        let r = Math.random();
        if (r < 0.16 + luck) return 'WEAPON';
        if (r < 0.26 + luck) return 'POWERUP';
        return null;
    }

    applyMagnet(obj) {
        let radius = this.player.magnetRadius || 0;
        if (radius <= 0) return;
        if (!obj.gameObject || !obj.gameObject.active) return;

        let dist = Phaser.Math.Distance.Between(
            this.player.gameObject.x, this.player.gameObject.y,
            obj.gameObject.x, obj.gameObject.y
        );
        if (dist < radius && dist > 5) {
            this.physics.moveToObject(obj.gameObject, this.player.gameObject, 320);
        }
    }

    shootBullet() {
        if (this.paused) return;
        if (!this.player || !this.player.gameObject.active) return;

        let baseDelay = 200;
        if (this.player.weaponLevel === 3) baseDelay = 90;
        if (this.player.weaponLevel === 4) baseDelay = 160;
        if (this.player.weaponLevel === 5) baseDelay = 120;

        let delay = baseDelay * (1 - (this.player.fireRateBonus || 0)) / (this.player.fireRateMult || 1);
        delay = Math.max(30, delay);

        if (this.time.now - this.lastShootTime < delay) return;
        this.lastShootTime = this.time.now;

        AudioManager.shoot();

        let damage = this.player.baseDamage || 1;
        if (this.player.damageBoost) damage *= 2;
        if (this.player.weaponLevel === 5) damage *= 1.5;

        const offsets = this.player.weaponLevel === 0 ? [0] :
                        this.player.weaponLevel === 1 ? [-10, 10] :
                        this.player.weaponLevel === 2 ? [-20, 0, 20] :
                        this.player.weaponLevel === 3 ? [-8, 8] :
                        this.player.weaponLevel === 4 ? [0] :
                        [-18, 0, 18];

        offsets.forEach(ox => {
            let bullet = this.physics.add.sprite(
                this.player.gameObject.x + ox,
                this.player.gameObject.y - 28,
                'bullet'
            ).setDepth(6);

            if (this.player.weaponLevel >= 4) {
                bullet.setVelocityY(-700);
                bullet.setScale(1.4, 1.4);
            } else {
                bullet.setVelocityY(-550);
            }

            if (this.player.bulletTint && this.player.bulletTint !== 0xffffff) {
                bullet.setTint(this.player.bulletTint);
            }

            let isCrit = false;
            let bulletDamage = damage;
            if ((this.player.critChance || 0) > 0 && Math.random() < this.player.critChance) {
                isCrit = true;
                bulletDamage = damage * 2;
                bullet.setTint(0xff6600);
                bullet.setScale(1.5, 1.5);
            }
            bullet.damage = bulletDamage;
            bullet.isCrit = isCrit;
            bullet.pierceLeft = this.player.pierceCount || 0;
            bullet.hitIds = [];

            this.bullets.push(bullet);
        });
    }

    screenBomb() {
        if (this.paused) return;
        if (!this.player || !this.player.gameObject.active) return;

        this.cameras.main.shake(300, 0.02);
        AudioManager.explosion(true);
        this.spawnExplosion(400, 300, 0xff6600, true);

        let txt = this.add.text(400, 300, 'SCREEN BOMB!', {
            fontSize: '40px', fill: '#ff0000'
        }).setOrigin(0.5).setDepth(20);
        this.tweens.add({
            targets: txt,
            alpha: 0,
            delay: 700,
            duration: 1300,
            onComplete: () => txt.destroy()
        });

        for (let i = this.enemies.length - 1; i >= 0; i--) {
            let e = this.enemies[i];
            if (e.gameObject && e.gameObject.active) {
                this.spawnExplosion(e.gameObject.x, e.gameObject.y, e.originalColor || 0xff0000, false);
                e.destroy();
                this.score += 10;
                this.killsThisRun++;
            }
            this.enemies.splice(i, 1);
        }

        if (this.boss && this.boss.gameObject && this.boss.gameObject.active) {
            let bx = this.boss.gameObject.x;
            let by = this.boss.gameObject.y;
            let dead = this.boss.takeHit(80);
            if (dead) {
                this.spawnExplosion(bx, by, 0xff0000, true);
                this.boss.destroy();
                this.boss = null;
                this.bossHealthBar.visible = false;
                this.bossHealthText.visible = false;
                this.onBossDefeated();
            } else {
                this.updateBossHealthBar();
            }
        }
        this.scoreText.setText('Score: ' + this.score);
    }

    gameOver() {
        this.spawnExplosion(this.player.gameObject.x, this.player.gameObject.y, 0x00ff00, true);
        AudioManager.stopMusic();
        this.time.delayedCall(600, () => {
            this.scene.start('GameOver', {
                score: this.score,
                bossesDefeated: this.bossesDefeatedThisRun,
                kills: this.killsThisRun,
                wave: this.wave
            });
        });
    }

    update() {
        if (!this.player || !this.player.gameObject.active) return;

        if (this.paused) {
            this.player.update();
            this.drawPowerUpIndicators();
            return;
        }

        if (this.environment) this.environment.update(this.game.loop.delta || 16);
        this.player.update();
        this.drawPowerUpIndicators();

        if (this.time.now - this.lastTrailTime > 60) {
            this.lastTrailTime = this.time.now;
            this.spawnTrail();
        }

        for (let i = this.enemies.length - 1; i >= 0; i--) {
            let e = this.enemies[i];
            if (!e.gameObject || !e.gameObject.active) {
                this.enemies.splice(i, 1);
                continue;
            }
            e.update(this.time.now);

            let distToPlayer = Phaser.Math.Distance.Between(
                this.player.gameObject.x, this.player.gameObject.y,
                e.gameObject.x, e.gameObject.y
            );

            if (distToPlayer < 42) {
                if (this.player.takeDamage(20)) {
                    this.resetStreak();
                    AudioManager.hurt();
                    this.spawnExplosion(this.player.gameObject.x, this.player.gameObject.y, 0xff3333, false);
                    this.drawHealthBar();
                    this.cameras.main.shake(200, 0.01);
                    if (this.player.health <= 0) {
                        this.gameOver();
                        return;
                    }
                }
                this.spawnExplosion(e.gameObject.x, e.gameObject.y, e.originalColor || 0xff0000, false);
                e.destroy();
                this.enemies.splice(i, 1);
                continue;
            }

            if (e.gameObject.y > 620) {
                e.destroy();
                this.enemies.splice(i, 1);
            }
        }

        if (this.boss && this.boss.gameObject && this.boss.gameObject.active) {
            this.boss.update(this.time.now, this.player);
            this.updateBossHealthBar();

            let distToPlayer = Phaser.Math.Distance.Between(
                this.player.gameObject.x, this.player.gameObject.y,
                this.boss.gameObject.x, this.boss.gameObject.y
            );
            if (distToPlayer < 80) {
                if (this.player.takeDamage(30)) {
                    this.resetStreak();
                    AudioManager.hurt();
                    this.drawHealthBar();
                    this.cameras.main.shake(250, 0.02);
                    if (this.player.health <= 0) {
                        this.gameOver();
                        return;
                    }
                }
            }

            for (let i = this.boss.bullets.length - 1; i >= 0; i--) {
                let b = this.boss.bullets[i];
                if (!b.active) continue;
                let dist = Phaser.Math.Distance.Between(
                    b.x, b.y, this.player.gameObject.x, this.player.gameObject.y
                );
                if (dist < 30) {
                    if (this.player.takeDamage(15)) {
                        this.resetStreak();
                        AudioManager.hurt();
                        this.drawHealthBar();
                        this.cameras.main.shake(150, 0.015);
                        if (this.player.health <= 0) {
                            this.gameOver();
                            return;
                        }
                    }
                    b.destroy();
                    this.boss.bullets.splice(i, 1);
                }
            }
        }

        for (let i = this.drops.length - 1; i >= 0; i--) {
            let d = this.drops[i];
            if (!d.gameObject || !d.gameObject.active) {
                this.drops.splice(i, 1);
                continue;
            }
            this.applyMagnet(d);
            d.update();

            if (Phaser.Math.Distance.Between(
                this.player.gameObject.x, this.player.gameObject.y,
                d.gameObject.x, d.gameObject.y
            ) < 32) {
                if (this.player.weaponLevel >= this.player.maxWeaponLevel) {
                    this.score += 50;
                    this.scoreText.setText('Score: ' + this.score);
                    this.player.showText('MAX WEAPON +50', '#ffaa00');
                } else {
                    this.player.upgradeWeapon(d.nextLevel);
                }
                this.spawnExplosion(this.player.gameObject.x, this.player.gameObject.y, 0xffff00, false);
                AudioManager.pickup();
                d.destroy();
                this.drops.splice(i, 1);
                continue;
            }

            if (d.gameObject.y > 620) {
                d.destroy();
                this.drops.splice(i, 1);
            }
        }

        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            let p = this.powerUps[i];
            if (!p.gameObject || !p.gameObject.active) {
                this.powerUps.splice(i, 1);
                continue;
            }
            this.applyMagnet(p);
            p.update();

            if (Phaser.Math.Distance.Between(
                this.player.gameObject.x, this.player.gameObject.y,
                p.gameObject.x, p.gameObject.y
            ) < 32) {
                if (p.type === 'BOMB') {
                    p.destroy();
                    this.powerUps.splice(i, 1);
                    this.screenBomb();
                } else {
                    this.player.applyPowerUp(p.type);
                    this.spawnExplosion(this.player.gameObject.x, this.player.gameObject.y, p.color || 0xffffff, false);
                    AudioManager.powerup();
                    p.destroy();
                    this.powerUps.splice(i, 1);
                    this.drawHealthBar();
                }
                continue;
            }

            if (p.gameObject.y > 620) {
                p.destroy();
                this.powerUps.splice(i, 1);
            }
        }

        for (let i = this.bullets.length - 1; i >= 0; i--) {
            let b = this.bullets[i];
            if (!b.active || b.y < -20) {
                if (b.active) b.destroy();
                this.bullets.splice(i, 1);
            }
        }

        for (let bi = this.bullets.length - 1; bi >= 0; bi--) {
            let bullet = this.bullets[bi];
            if (!bullet.active) continue;

            for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
                let enemy = this.enemies[ei];
                if (!bullet.active || !enemy.gameObject.active) continue;
                if (bullet.hitIds && enemy.uid !== undefined && bullet.hitIds.includes(enemy.uid)) continue;

                let dist = Phaser.Math.Distance.Between(
                    bullet.x, bullet.y,
                    enemy.gameObject.x, enemy.gameObject.y
                );

                if (dist < 28) {
                    let damage = bullet.damage || 1;
                    let dead = enemy.takeHit(damage);

                    if (bullet.hitIds && enemy.uid !== undefined) bullet.hitIds.push(enemy.uid);

                    if (bullet.isCrit) {
                        let ct = this.add.text(enemy.gameObject.x, enemy.gameObject.y - 18, 'CRIT!', {
                            fontSize: '16px', fill: '#ff6600'
                        }).setOrigin(0.5).setDepth(20);
                        this.tweens.add({
                            targets: ct,
                            y: ct.y - 25,
                            alpha: 0,
                            duration: 700,
                            onComplete: () => ct.destroy()
                        });
                    }

                    let canPierce = (bullet.pierceLeft || 0) > 0;
                    if (canPierce) {
                        bullet.pierceLeft--;
                    } else {
                        bullet.destroy();
                        this.bullets.splice(bi, 1);
                    }

                    if (dead) {
                        AudioManager.explosion(false);
                        let ex = enemy.gameObject.x;
                        let ey = enemy.gameObject.y;
                        let dropType = this.rollDropType();
                        let eColor = enemy.originalColor || 0xff0000;

                        this.spawnExplosion(ex, ey, eColor, false);
                        this.killsThisRun++;
                        this.addKillStreak();

                        let txt = this.add.text(ex, ey, '+10', {
                            fontSize: '20px', fill: '#ffff00'
                        }).setOrigin(0.5).setDepth(20);
                        this.tweens.add({
                            targets: txt,
                            y: txt.y - 40,
                            alpha: 0,
                            duration: 2000,
                            onComplete: () => txt.destroy()
                        });

                        enemy.destroy();
                        this.enemies.splice(ei, 1);

                        this.score += 10;
                        this.scoreText.setText('Score: ' + this.score);

                        if (dropType === 'WEAPON') {
                            this.drops.push(new WeaponDrop(this, ex, ey));
                        } else if (dropType === 'POWERUP') {
                            this.powerUps.push(new PowerUp(this, ex, ey));
                        }
                    }

                    if (!bullet.active) break;
                    if (!canPierce) break;
                }
            }

            if (!bullet.active) continue;

            if (this.boss && this.boss.gameObject && this.boss.gameObject.active) {
                let dist = Phaser.Math.Distance.Between(
                    bullet.x, bullet.y,
                    this.boss.gameObject.x, this.boss.gameObject.y
                );
                if (dist < 75) {
                    let damage = bullet.damage || 1;
                    let dead = this.boss.takeHit(damage);

                    if (bullet.isCrit) {
                        let ct = this.add.text(this.boss.gameObject.x, this.boss.gameObject.y - 50, 'CRIT!', {
                            fontSize: '18px', fill: '#ff6600'
                        }).setOrigin(0.5).setDepth(20);
                        this.tweens.add({
                            targets: ct,
                            y: ct.y - 25,
                            alpha: 0,
                            duration: 700,
                            onComplete: () => ct.destroy()
                        });
                    }

                    let canPierce = (bullet.pierceLeft || 0) > 0;
                    if (canPierce) {
                        bullet.pierceLeft--;
                    } else {
                        bullet.destroy();
                        this.bullets.splice(bi, 1);
                    }

                    if (dead) {
                        AudioManager.explosion(true);
                        this.spawnExplosion(this.boss.gameObject.x, this.boss.gameObject.y, 0xff0000, true);
                        this.cameras.main.shake(350, 0.02);
                        this.boss.destroy();
                        this.boss = null;
                        this.bossHealthBar.visible = false;
                        this.bossHealthText.visible = false;
                        this.onBossDefeated();
                    } else {
                        this.updateBossHealthBar();
                    }
                    break;
                }
            }
        }
    }

    onBossDefeated() {
        this.score += 500;
        this.scoreText.setText('Score: ' + this.score);
        this.bossesDefeatedThisRun += 1;
        AudioManager.victory();

        this.wave++;
        this.bossWave++;
        this.bossSpawned = false;
        this.waveText.setText('WAVE: ' + this.wave);

        let txt = this.add.text(400, 300, 'BOSS DEFEATED!', {
            fontSize: '40px', fill: '#00ff00'
        }).setOrigin(0.5).setDepth(20);
        this.tweens.add({
            targets: txt,
            alpha: 0,
            delay: 1000,
            duration: 1000,
            onComplete: () => txt.destroy()
        });

        this.changeEnvironment();
    }
}