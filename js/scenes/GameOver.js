class GameOver extends Phaser.Scene {
    constructor() {
        super({ key: 'GameOver' });
    }

    init(data) {
        this.score = 0;
        this.bossesDefeated = 0;
        this.kills = 0;
        this.wave = 1;
        if (data) {
            this.score = data.score || 0;
            this.bossesDefeated = data.bossesDefeated || 0;
            this.kills = data.kills || 0;
            this.wave = data.wave || 1;
        }
    }

    create() {
        AudioManager.init();
        AudioManager.stopMusic();
        AudioManager.gameOverSound();

        let saveData = SaveData.load();
        SaveData.resetDailyIfNeeded(saveData);

        let oldHighScore = saveData.highScore || 0;
        let isNewHigh = this.score > oldHighScore;

        saveData.coins = (saveData.coins || 0) + this.score;
        if (isNewHigh) saveData.highScore = this.score;

        saveData.totalKills = (saveData.totalKills || 0) + this.kills;
        saveData.maxWave = Math.max(saveData.maxWave || 1, this.wave);
        saveData.bossesDefeated = (saveData.bossesDefeated || 0) + this.bossesDefeated;
        saveData.level = 1 + Math.floor(saveData.highScore / 1000);

        if (!saveData.missions) {
            saveData.missions = {
                date: SaveData.todayKey(),
                killsToday: 0,
                bossToday: 0,
                scoreToday: 0,
                claimed: { kills: false, boss: false, score: false }
            };
        }
        saveData.missions.killsToday = (saveData.missions.killsToday || 0) + this.kills;
        saveData.missions.bossToday = (saveData.missions.bossToday || 0) + this.bossesDefeated;
        saveData.missions.scoreToday = Math.max(saveData.missions.scoreToday || 0, this.score);

        let missionRewards = 0;
        let missionLines = [];
        SaveData.missionDefs().forEach(def => {
            let cur = saveData.missions[def.field] || 0;
            if (cur >= def.target && !saveData.missions.claimed[def.id]) {
                saveData.missions.claimed[def.id] = true;
                missionRewards += def.reward;
                missionLines.push(def.name + ' +' + def.reward + 'c');
            }
        });
        if (missionRewards > 0) {
            saveData.coins += missionRewards;
        }

        let newly = SaveData.checkAchievements(saveData, this.score, this.wave);
        SaveData.save(saveData);

        this.add.text(400, 110, 'GAME OVER', {
            fontSize: '48px', fill: '#ff0000'
        }).setOrigin(0.5);

        this.add.text(400, 165, 'Score: ' + this.score, {
            fontSize: '32px', fill: '#ffffff'
        }).setOrigin(0.5);

        if (isNewHigh) {
            this.add.text(400, 200, 'NEW HIGH SCORE!', {
                fontSize: '24px', fill: '#ffff00'
            }).setOrigin(0.5);
        }

        let info =
            'Coins Earned: +' + this.score + '\n' +
            'Total Coins: ' + saveData.coins + '\n' +
            'High Score: ' + saveData.highScore + '\n' +
            'Kills: ' + this.kills + '   Wave: ' + this.wave + '   Bosses: ' + this.bossesDefeated;

        this.add.text(400, 255, info, {
            fontSize: '19px', fill: '#00ff00', align: 'center'
        }).setOrigin(0.5);

        let y = 325;

        if (missionLines.length > 0) {
            this.add.text(400, y, 'MISSIONS COMPLETE:\n' + missionLines.join('\n'), {
                fontSize: '17px', fill: '#00ffff', align: 'center'
            }).setOrigin(0.5);
            y += 55;
        }

        if (newly.length > 0) {
            let lines = newly.map(a => '★ ' + a.name).join('\n');
            this.add.text(400, y, 'ACHIEVEMENT UNLOCKED!\n' + lines, {
                fontSize: '18px', fill: '#ffff00', align: 'center'
            }).setOrigin(0.5);
        }

        // Touch-friendly large buttons
        let restartBtn = this.add.text(400, 460, 'RESTART (SPACE)', {
            fontSize: '26px', fill: '#ffffff', backgroundColor: '#006600', padding: { x: 24, y: 14 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        restartBtn.on('pointerdown', () => {
            AudioManager.init();
            AudioManager.startMusic();
            this.scene.start('Play');
        });

        let menuBtn = this.add.text(400, 525, 'MAIN MENU (ESC)', {
            fontSize: '22px', fill: '#ffffff', backgroundColor: '#222222', padding: { x: 20, y: 12 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        menuBtn.on('pointerdown', () => {
            AudioManager.click();
            this.scene.start('Menu');
        });

        this.input.keyboard.on('keydown-SPACE', () => {
            AudioManager.startMusic();
            this.scene.start('Play');
        });

        this.input.keyboard.on('keydown-ESC', () => {
            this.scene.start('Menu');
        });
    }
}
