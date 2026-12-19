class Menu extends Phaser.Scene {
    constructor() {
        super({ key: 'Menu' });
    }

    create() {
        this.data = SaveData.load();
        AudioManager.init();
        SpriteFactory.createAll(this);

        this.stars = [];
        for (let i = 0; i < 70; i++) {
            let x = Phaser.Math.Between(0, 800);
            let y = Phaser.Math.Between(0, 600);
            let r = Phaser.Math.Between(1, 3);
            let speed = Phaser.Math.Between(40, 140);
            let color = Math.random() < 0.4 ? 0xffccff : 0xffffff;
            let star = this.add.circle(x, y, r, color, Phaser.Math.FloatBetween(0.3, 1));
            star.speed = speed;
            this.stars.push(star);
        }

        this.titleText = this.add.text(400, 55, 'SPACE SHOOTER', {
            fontSize: '46px', fill: '#ffffff'
        }).setOrigin(0.5);

        this.tweens.add({
            targets: this.titleText,
            scaleX: 1.07,
            scaleY: 1.07,
            duration: 1200,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.add.text(400, 105, 'Enter Username (type then SPACE):', {
            fontSize: '17px', fill: '#aaaaaa'
        }).setOrigin(0.5);

        this.usernameText = this.add.text(400, 132, '', {
            fontSize: '23px', fill: '#ffff00'
        }).setOrigin(0.5);

        this.username = this.data.username || '';
        this.usernameText.setText(this.username ? ('Username: ' + this.username) : '(no username)');

        this.statsText = this.add.text(400, 172, '', {
            fontSize: '18px', fill: '#00ff00', align: 'center'
        }).setOrigin(0.5);
        this.updateStats();

        let tex = 'player-' + (this.data.selectedShip || 'beginner');
        this.previewShip = this.add.sprite(400, 228, tex);
        this.previewShip.setScale(1.3);
        this.tweens.add({
            targets: this.previewShip,
            y: 220,
            duration: 1400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        this.tweens.add({
            targets: this.previewShip,
            angle: 6,
            duration: 2000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.createButton(250, 282, 'PLAY (SPACE)', () => this.startGame());
        this.createButton(550, 282, 'SHOP', () => {
            AudioManager.init();
            AudioManager.click();
            this.scene.start('Shop');
        });
        this.createButton(250, 330, 'ACHIEVEMENTS', () => {
            AudioManager.init();
            AudioManager.click();
            this.scene.start('Achievements');
        });
        this.createButton(550, 330, 'RESET DATA', () => this.resetData());

        // Mobile / Guest button
        this.createButton(400, 375, 'PLAY AS GUEST (MOBILE)', () => {
            AudioManager.init();
            AudioManager.startMusic();
            let guestName = this.username && this.username.trim() !== '' ? this.username.trim() : 'PILOT_' + Math.floor(Math.random() * 9000 + 1000);
            this.data.username = guestName;
            SaveData.save(this.data);
            AudioManager.click();
            this.scene.start('Play', { username: guestName, data: this.data });
        });

        this.dailyBtn = null;
        this.dailyText = this.add.text(400, 415, '', {
            fontSize: '17px', fill: '#ffffff', align: 'center'
        }).setOrigin(0.5);
        this.updateDaily();

        this.missionText = this.add.text(400, 455, '', {
            fontSize: '16px', fill: '#aaaaaa', align: 'center'
        }).setOrigin(0.5);
        this.updateMissions();

        this.settingsText = this.add.text(400, 508, '', {
            fontSize: '17px', fill: '#ffffff', align: 'center'
        }).setOrigin(0.5);
        this.updateSettingsText();

        this.createButton(200, 538, 'VOL -', () => {
            AudioManager.init();
            AudioManager.changeVolume(-0.1);
            this.updateSettingsText();
            AudioManager.click();
        });
        this.createButton(400, 538, 'MUTE', () => {
            AudioManager.init();
            AudioManager.toggleMute();
            this.updateSettingsText();
            if (!AudioManager.muted) AudioManager.click();
        });
        this.createButton(600, 538, 'VOL +', () => {
            AudioManager.init();
            AudioManager.changeVolume(0.1);
            this.updateSettingsText();
            AudioManager.click();
        });

        this.input.on('pointerup', (pointer) => {
            AudioManager.init();
            AudioManager.startMusic();
        });

        this.input.keyboard.on('keydown', (event) => {
            if (event.key === 'Backspace') {
                this.username = this.username.slice(0, -1);
            } else if (event.key && event.key.length === 1 && event.key !== ' ') {
                if (this.username.length < 15) {
                    this.username += event.key;
                }
            }
            this.usernameText.setText(this.username ? ('Username: ' + this.username) : '(no username)');
        });

        this.input.keyboard.on('keydown-SPACE', () => {
            this.startGame();
        });
    }

    update(time, delta) {
        if (!this.stars) return;
        let dt = (delta || 16) / 1000;
        this.stars.forEach(star => {
            if (!star || !star.active) return;
            star.y += star.speed * dt;
            if (star.y > 610) {
                star.y = -10;
                star.x = Phaser.Math.Between(0, 800);
            }
        });
    }

    updateStats() {
        let coins = this.data.coins || 0;
        let highScore = this.data.highScore || 0;
        let level = this.data.level || 1;
        let bosses = this.data.bossesDefeated || 0;
        this.statsText.setText(
            'Coins: ' + coins + '  |  High Score: ' + highScore + '\n' +
            'Level: ' + level + '  |  Bosses Defeated: ' + bosses
        );
    }

    updateDaily() {
        if (this.dailyBtn) {
            this.dailyBtn.destroy();
            this.dailyBtn = null;
        }
        if (SaveData.dailyRewardAvailable(this.data)) {
            let streak = (this.data.daily && this.data.daily.streak) || 0;
            let nextStreak = streak + 1;
            let reward = 200 + Math.min(Math.max(nextStreak - 1, 0), 8) * 50;
            this.dailyBtn = this.createButton(400, 415, 'CLAIM DAILY +' + reward + 'c', () => {
                AudioManager.init();
                let got = SaveData.claimDailyReward(this.data);
                SaveData.save(this.data);
                AudioManager.powerup();
                this.data = SaveData.load();
                this.updateStats();
                this.updateDaily();
                this.updateMissions();
            });
            this.dailyText.setText('');
        } else {
            let streak = (this.data.daily && this.data.daily.streak) || 1;
            this.dailyText.setText('Daily Reward Claimed ✓  Streak: ' + streak + ' day(s)');
        }
    }

    updateMissions() {
        SaveData.resetDailyIfNeeded(this.data);
        let m = this.data.missions;
        let lines = SaveData.missionDefs().map(def => {
            let cur = Math.min(m[def.field] || 0, def.target);
            let done = (m[def.field] || 0) >= def.target;
            let claimed = m.claimed && m.claimed[def.id];
            let mark = claimed ? ' ✓' : done ? ' (DONE)' : '';
            return def.name + ': ' + cur + '/' + def.target + mark;
        });
        this.missionText.setText('TODAY\'S MISSIONS\n' + lines.join('\n'));
    }

    updateSettingsText() {
        let s = AudioManager.getSettings();
        let vol = Math.round((s.volume || 0) * 100);
        let muteTxt = s.muted ? 'MUTED' : 'ON';
        let musicTxt = s.music ? 'ON' : 'OFF';
        let sfxTxt = s.sfx ? 'ON' : 'OFF';
        this.settingsText.setText('Volume: ' + vol + '%  |  Sound: ' + muteTxt + '  |  Music: ' + musicTxt + '  |  SFX: ' + sfxTxt);
    }

    createButton(x, y, label, callback) {
        let btn = this.add.text(x, y, label, {
            fontSize: '21px', fill: '#ffffff', backgroundColor: '#222222', padding: { x: 14, y: 8 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => btn.setFill('#ffff00'));
        btn.on('pointerout', () => btn.setFill('#ffffff'));
        btn.on('pointerdown', callback);
        return btn;
    }

    startGame() {
        AudioManager.init();
        AudioManager.startMusic();

        if (!this.username || this.username.trim() === '') {
            // On mobile, prompt for a name if they tapped PLAY without typing
            let isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
            if (isMobile) {
                let inputName = prompt('Enter your pilot name:', 'PILOT');
                if (inputName && inputName.trim() !== '') {
                    this.username = inputName.trim().substring(0, 15);
                } else {
                    this.username = 'PILOT_' + Math.floor(Math.random() * 9000 + 1000);
                }
            } else {
                this.usernameText.setText('(enter a username first!)');
                return;
            }
        }

        this.data.username = this.username.trim();
        SaveData.save(this.data);
        AudioManager.click();
        this.scene.start('Play', { username: this.username.trim(), data: this.data });
    }

    resetData() {
        if (confirm('Reset all progress? This cannot be undone.')) {
            SaveData.clear();
            this.data = SaveData.load();
            this.username = '';
            this.usernameText.setText('(no username)');
            this.updateStats();
            this.updateDaily();
            this.updateMissions();
            this.updateSettingsText();
        }
    }
}