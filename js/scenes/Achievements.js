class Achievements extends Phaser.Scene {
    constructor() {
        super({ key: 'Achievements' });
    }

    create() {
        this.data = SaveData.load();
        SpriteFactory.createAll(this);

        this.add.text(400, 40, 'ACHIEVEMENTS', {
            fontSize: '34px', fill: '#ffffff'
        }).setOrigin(0.5);

        let defs = SaveData.achievementDefs();
        let unlockedCount = 0;

        defs.forEach(def => {
            if (this.data.achievements && this.data.achievements[def.id]) unlockedCount++;
        });

        this.add.text(400, 74, unlockedCount + ' / ' + defs.length + ' unlocked', {
            fontSize: '19px', fill: '#ffff00'
        }).setOrigin(0.5);

        defs.forEach((def, index) => {
            let y = 115 + (index * 42);
            let ach = this.data.achievements && this.data.achievements[def.id];
            let unlocked = !!ach;

            let color = unlocked ? '#00ff00' : '#777777';
            let mark = unlocked ? '★' : '☆';
            let dateStr = '';
            if (unlocked && ach.at) {
                let d = new Date(ach.at);
                dateStr = '  (' + d.toLocaleDateString() + ')';
            }

            this.add.text(120, y, mark + ' ' + def.name + dateStr, {
                fontSize: '19px', fill: color
            });
            this.add.text(150, y + 17, def.desc, {
                fontSize: '14px', fill: unlocked ? '#aaaaaa' : '#555555'
            });
        });

        let backBtn = this.add.text(400, 555, 'BACK (ESC / SPACE)', {
            fontSize: '21px', fill: '#ffffff', backgroundColor: '#222222', padding: { x: 16, y: 8 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        backBtn.on('pointerdown', () => {
            AudioManager.click();
            this.scene.start('Menu');
        });

        this.input.keyboard.on('keydown-ESC', () => {
            this.scene.start('Menu');
        });
        this.input.keyboard.on('keydown-SPACE', () => {
            this.scene.start('Menu');
        });
    }
}