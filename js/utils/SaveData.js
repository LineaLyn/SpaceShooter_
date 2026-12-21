class SaveData {
    static KEY = 'spaceShooterSave';

    static todayKey() {
        let d = new Date();
        let m = String(d.getMonth() + 1).padStart(2, '0');
        let day = String(d.getDate()).padStart(2, '0');
        return d.getFullYear() + '-' + m + '-' + day;
    }

    static yesterdayKey() {
        let d = new Date();
        d.setDate(d.getDate() - 1);
        let m = String(d.getMonth() + 1).padStart(2, '0');
        let day = String(d.getDate()).padStart(2, '0');
        return d.getFullYear() + '-' + m + '-' + day;
    }

    static achievementDefs() {
        return [
            { id: 'firstKill', name: 'First Blood', desc: 'Destroy your first enemy' },
            { id: 'kills100', name: 'Century', desc: 'Destroy 100 enemies total' },
            { id: 'kills500', name: 'Exterminator', desc: 'Destroy 500 enemies total' },
            { id: 'score1000', name: 'High Flyer', desc: 'Reach 1,000 score' },
            { id: 'score5000', name: 'Legend', desc: 'Reach 5,000 score' },
            { id: 'boss1', name: 'Boss Slayer', desc: 'Defeat your first boss' },
            { id: 'boss5', name: 'Boss Hunter', desc: 'Defeat 5 bosses total' },
            { id: 'wave10', name: 'Survivor', desc: 'Reach Wave 10' },
            { id: 'plasma', name: 'Maximum Power', desc: 'Reach Plasma Cannon weapon' },
            { id: 'rich', name: 'Rich Pilot', desc: 'Hold 5,000 coins' }
        ];
    }

    static missionDefs() {
        return [
            { id: 'kills', name: 'Destroy 30 enemies', target: 30, reward: 200, field: 'killsToday' },
            { id: 'boss', name: 'Defeat 1 boss', target: 1, reward: 500, field: 'bossToday' },
            { id: 'score', name: 'Reach 2,000 score in a run', target: 2000, reward: 300, field: 'scoreToday' }
        ];
    }

    static defaultData() {
        return {
            username: '',
            coins: 0,
            highScore: 0,
            level: 1,
            bossesDefeated: 0,
            totalKills: 0,
            maxWave: 1,
            hasPlasma: false,
            achievements: {},
            daily: { lastClaim: '', streak: 0 },
            missions: {
                date: SaveData.todayKey(),
                killsToday: 0,
                bossToday: 0,
                scoreToday: 0,
                claimed: { kills: false, boss: false, score: false }
            },
            upgrades: { health: 0, damage: 0, speed: 0, firerate: 0 },
            ships: { beginner: true },
            shipUpgrades: { beginner: 0, fighter: 0, destroyer: 0, elite: 0 },
            selectedShip: 'beginner',
            settings: { volume: 0.8, muted: false, music: true, sfx: true }
        };
    }

    static normalize(parsed) {
        let defaults = SaveData.defaultData();
        let data = {
            username: parsed.username || defaults.username,
            coins: parsed.coins || 0,
            highScore: parsed.highScore || 0,
            level: parsed.level || 1,
            bossesDefeated: parsed.bossesDefeated || 0,
            totalKills: parsed.totalKills || 0,
            maxWave: parsed.maxWave || 1,
            hasPlasma: !!parsed.hasPlasma,
            achievements: parsed.achievements || {},
            daily: Object.assign({}, defaults.daily, parsed.daily || {}),
            missions: Object.assign({}, defaults.missions, parsed.missions || {}),
            upgrades: Object.assign({}, defaults.upgrades, parsed.upgrades || {}),
            ships: Object.assign({}, defaults.ships, parsed.ships || {}),
            shipUpgrades: Object.assign({}, defaults.shipUpgrades, parsed.shipUpgrades || {}),
            selectedShip: parsed.selectedShip || defaults.selectedShip,
            settings: Object.assign({}, defaults.settings, parsed.settings || {})
        };
        if (!data.missions.claimed) data.missions.claimed = { kills: false, boss: false, score: false };
        data.missions.claimed = Object.assign({ kills: false, boss: false, score: false }, data.missions.claimed);
        SaveData.resetDailyIfNeeded(data);
        return data;
    }

    static resetDailyIfNeeded(data) {
        let today = SaveData.todayKey();
        if (!data.missions || data.missions.date !== today) {
            data.missions = {
                date: today,
                killsToday: 0,
                bossToday: 0,
                scoreToday: 0,
                claimed: { kills: false, boss: false, score: false }
            };
        }
        return data;
    }

    static load() {
        try {
            let raw = localStorage.getItem(SaveData.KEY);
            if (!raw) return SaveData.defaultData();
            let parsed = JSON.parse(raw);
            return SaveData.normalize(parsed);
        } catch (e) {
            return SaveData.defaultData();
        }
    }

    static save(data) {
        try {
            localStorage.setItem(SaveData.KEY, JSON.stringify(data));
        } catch (e) {
            console.error('Save failed', e);
        }
    }

    static clear() {
        localStorage.removeItem(SaveData.KEY);
    }

    static checkAchievements(data, runScore, runWave) {
        if (!data.achievements) data.achievements = {};
        let scoreVal = Math.max(data.highScore || 0, runScore || 0);
        let waveVal = Math.max(data.maxWave || 1, runWave || 0);
        let kills = data.totalKills || 0;
        let bosses = data.bossesDefeated || 0;

        let conditions = {
            firstKill: kills >= 1,
            kills100: kills >= 100,
            kills500: kills >= 500,
            score1000: scoreVal >= 1000,
            score5000: scoreVal >= 5000,
            boss1: bosses >= 1,
            boss5: bosses >= 5,
            wave10: waveVal >= 10,
            plasma: !!data.hasPlasma,
            rich: (data.coins || 0) >= 5000
        };

        let newly = [];
        SaveData.achievementDefs().forEach(def => {
            if (conditions[def.id] && !data.achievements[def.id]) {
                data.achievements[def.id] = { unlocked: true, at: Date.now() };
                newly.push(def);
            }
        });
        return newly;
    }

    static dailyRewardAvailable(data) {
        return !data.daily || data.daily.lastClaim !== SaveData.todayKey();
    }

    static claimDailyReward(data) {
        let today = SaveData.todayKey();
        if (data.daily && data.daily.lastClaim === today) return 0;
        if (!data.daily) data.daily = { lastClaim: '', streak: 0 };

        if (data.daily.lastClaim === SaveData.yesterdayKey()) {
            data.daily.streak = (data.daily.streak || 0) + 1;
        } else {
            data.daily.streak = 1;
        }

        let reward = 200 + Math.min(data.daily.streak - 1, 8) * 50;
        data.daily.lastClaim = today;
        data.coins = (data.coins || 0) + reward;
        return reward;
    }
}