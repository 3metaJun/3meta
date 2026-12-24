import { QimenChart } from '../qimen/QimenChart';
import { enUS } from '../i18n/locales/en-US';
import { zhCN } from '../i18n/locales/zh-CN';
import { zhTW } from '../i18n/locales/zh-TW';

const HOUR = 3600 * 1000;

/** Names carried by charts cast at two-hour steps through 2026. */
const collectPatternNames = () => {
    const auspicious = new Set<string>();
    const inauspicious = new Set<string>();
    const start = new Date(2026, 0, 1, 0, 30).getTime();
    for (let i = 0; i < 365 * 12; i++) {
        const { specialPatterns } = QimenChart.byDatetime(new Date(start + i * 2 * HOUR));
        specialPatterns.auspiciousPatterns.forEach((p: { name: string }) => auspicious.add(p.name));
        specialPatterns.inauspiciousPatterns.forEach((p: { name: string }) => inauspicious.add(p.name));
    }
    return { auspicious, inauspicious };
};

describe('Pattern names', () => {
    it('should be translated in every locale for every pattern a chart can carry', () => {
        const { auspicious, inauspicious } = collectPatternNames();
        // Guards the sweep itself: fewer names means it no longer reaches every detector.
        expect(auspicious.size).toBe(13);
        expect(inauspicious.size).toBe(27);

        const missing: string[] = [];
        for (const [code, locale] of Object.entries({ enUS, zhCN, zhTW })) {
            for (const name of auspicious) if (!locale.auspiciousPatterns[name]?.name) missing.push(`${code} ${name}`);
            for (const name of inauspicious) if (!locale.inauspiciousPatterns[name]?.name) missing.push(`${code} ${name}`);
        }
        expect(missing).toEqual([]);
    });

    it('should read as the locale language', () => {
        expect(enUS.auspiciousPatterns['青龙返首'].name).toBe('Green Dragon Returns');
        expect(enUS.inauspiciousPatterns['螣蛇夭矫'].name).toBe('Serpent Writhes');
        expect(zhTW.auspiciousPatterns['飞鸟跌穴'].name).toBe('飛鳥跌穴');
        expect(zhTW.inauspiciousPatterns['伏宫格'].name).toBe('伏宮格');

        const untranslated = [...Object.values(enUS.auspiciousPatterns), ...Object.values(enUS.inauspiciousPatterns)]
            .filter((p) => /[\u4e00-\u9fff]/.test(p.name));
        expect(untranslated).toEqual([]);
    });
});
