import { QimenChart } from '../qimen/QimenChart';
import { calculateLiuYiJiXing, getZhiShiInfo } from '../qimen/calculator';
import { getPostHorse } from '../analysis';
import { findPalaceByBranch } from '../utils/palace';
import { PALACE_BRANCHES, POST_HORSE_MAP } from '../data/constants';
import { Deity, EarthlyBranch, Gate, Position, Star } from '../qimen-types';

describe('核心排盘规则与属性回归测试', () => {
  describe('驿马查表与宫位标记', () => {
    it('十二地支驿马表满足三合长生对冲规则（含 亥卯未 -> 巳）', () => {
      expect(POST_HORSE_MAP['申子辰']).toBe('寅');
      expect(POST_HORSE_MAP['亥卯未']).toBe('巳');
      expect(POST_HORSE_MAP['寅午戌']).toBe('申');
      expect(POST_HORSE_MAP['巳酉丑']).toBe('亥');

      const expected: Record<EarthlyBranch, { branch: EarthlyBranch; position: Position }> = {
        申: { branch: '寅', position: 8 },
        子: { branch: '寅', position: 8 },
        辰: { branch: '寅', position: 8 },
        亥: { branch: '巳', position: 4 },
        卯: { branch: '巳', position: 4 },
        未: { branch: '巳', position: 4 },
        寅: { branch: '申', position: 2 },
        午: { branch: '申', position: 2 },
        戌: { branch: '申', position: 2 },
        巳: { branch: '亥', position: 6 },
        酉: { branch: '亥', position: 6 },
        丑: { branch: '亥', position: 6 },
      };

      (Object.keys(expected) as EarthlyBranch[]).forEach((tb) => {
        const horse = getPostHorse(tb);
        expect(horse.branch).toBe(expected[tb].branch);
        expect(horse.position).toBe(expected[tb].position);
        expect(typeof horse.position).toBe('number');
        expect(findPalaceByBranch(horse.branch)).toBe(expected[tb].position);
      });
    });

    it('遍历十二时辰排盘：每盘恰有一宫 isPostHorse === true 且含对应马星地支', () => {
      for (let h = 0; h < 24; h += 2) {
        const chart = QimenChart.fromSolar(2025, 3, 20, h, 0, 0);
        expect(typeof chart.postHorse.position).toBe('number');
        const horsePalaces = chart.palaces.filter((p) => p.isPostHorse);
        expect(horsePalaces.length).toBe(1);
        expect(horsePalaces[0].position).toBe(chart.postHorse.position);
        expect(PALACE_BRANCHES[horsePalaces[0].position]).toContain(chart.postHorse.branch);
      }
    });
  });

  describe('六仪击刑支持并星宫数组天干', () => {
    it('单干与双干数组均能正确识别击刑且不遗漏双命中', () => {
      const single = calculateLiuYiJiXing(3, '戊');
      expect(single.hasJiXing).toBe(true);
      expect(single.type).toBe('甲子戊');

      const withParasitic = calculateLiuYiJiXing(3, ['丁', '戊']);
      expect(withParasitic.hasJiXing).toBe(true);
      expect(withParasitic.type).toBe('甲子戊');

      const dualInXun4 = calculateLiuYiJiXing(4, ['壬', '癸']);
      expect(dualInXun4.hasJiXing).toBe(true);
      expect(dualInXun4.matches?.map((m) => m.type)).toEqual(['甲辰壬', '甲寅癸']);

      const none = calculateLiuYiJiXing(7, ['辛', '戊']);
      expect(none.hasJiXing).toBe(false);
    });

    it('常寄坤二模式下 2024-01-15 10:30 震3宫 [丁,戊] 应报甲子戊击刑', () => {
      const chart = QimenChart.fromSolar(2024, 1, 15, 10, 30, 0, { jiGong: 'kun2' });
      const p3 = chart.palaces.find((p) => p.position === 3)!;
      expect(p3.heavenlyStem).toEqual(['丁', '戊']);
      expect(p3.liuYiJiXing.hasJiXing).toBe(true);
      expect(p3.liuYiJiXing.type).toBe('甲子戊');
      expect(p3.inauspiciousPatterns?.some((pat) => pat.name === '六仪击刑' && pat.type === '甲子戊')).toBe(true);
    });
  });

  describe('中五寄宫口径统一与值使起数点', () => {
    it('旬首在中五时值使从 5 宫起数（阳遁五局甲子旬丙寅时 -> 5+2=兑7）', () => {
      const zsYang = getZhiShiInfo('丙寅', 5, true, 'yang8_yin2');
      expect(zsYang.gate).toBe('生门');
      expect(zsYang.rawPosition).toBe(7);
      expect(zsYang.position).toBe(7);

      const zsKun2 = getZhiShiInfo('丙寅', 5, true, 'kun2');
      expect(zsKun2.gate).toBe('死门');
      expect(zsKun2.rawPosition).toBe(7);
      expect(zsKun2.position).toBe(7);
    });

    it('阳遁盘内地盘寄宫与天禽随星保持同一口径', () => {
      const yang8 = QimenChart.byDatetime('2025-03-20T09:00:00', { jiGong: 'yang8_yin2' });
      const p8 = yang8.palaces.find((p) => p.position === 8)!;
      expect(p8.isJiGong?.type).toBe('阳遁寄艮八');
      const hostYang8 = yang8.palaces.find((p) => Array.isArray(p.star) && p.star.includes('天禽'))!;
      expect(hostYang8.star).toEqual(['天任', '天禽']);

      const kun2 = QimenChart.byDatetime('2025-03-20T09:00:00', { jiGong: 'kun2' });
      const p2 = kun2.palaces.find((p) => p.position === 2)!;
      expect(p2.isJiGong?.type).toBe('常寄坤二');
      const hostKun2 = kun2.palaces.find((p) => Array.isArray(p.star) && p.star.includes('天禽'))!;
      expect(hostKun2.star).toEqual(['天芮', '天禽']);
    });

    it('非法 jiGong 参数应抛错', () => {
      expect(() =>
        QimenChart.byDatetime('2025-03-20T09:00:00', { jiGong: 'invalid' as any })
      ).toThrow(/jiGong/);
    });

    it('yang8_yin2 全量 540 对阴阳遁镜像（1080 局）满足五层完全 ι-对偶定理', () => {
      const oppStar: Record<Star, Star> = {
        天蓬: '天英', 天英: '天蓬',
        天任: '天芮', 天芮: '天任',
        天冲: '天柱', 天柱: '天冲',
        天辅: '天心', 天心: '天辅',
        天禽: '天禽',
      };
      const oppGate: Record<Gate, Gate> = {
        休门: '景门', 景门: '休门',
        生门: '死门', 死门: '生门',
        伤门: '惊门', 惊门: '伤门',
        杜门: '开门', 开门: '杜门',
      };
      const reflDeity: Record<Deity, Deity> = {
        值符: '值符',
        白虎: '白虎',
        腾蛇: '九天', 九天: '腾蛇',
        太阴: '九地', 九地: '太阴',
        六合: '玄武', 玄武: '六合',
      };

      const mapStars = (s: Star | [Star, Star] | string) =>
        Array.isArray(s) ? s.map((x) => oppStar[x as Star]) : oppStar[s as Star];

      for (let ju = 1; ju <= 9; ju += 1) {
        for (let i = 0; i < 60; i += 1) {
          const t = new Date(2025, 2, 1, 2 * i);
          const yang = QimenChart.byDatetime(t, { isYangdun: true, juNumber: ju, jiGong: 'yang8_yin2' });
          const yin = QimenChart.byDatetime(t, { isYangdun: false, juNumber: 10 - ju, jiGong: 'yang8_yin2' });

          for (let pos = 1; pos <= 9; pos += 1) {
            const oppPos = (10 - pos) as Position;
            const py = yang.palaces.find((p) => p.position === pos)!;
            const pn = yin.palaces.find((p) => p.position === oppPos)!;

            expect(pn.earthlyStem).toEqual(py.earthlyStem);
            expect(pn.heavenlyStem).toEqual(py.heavenlyStem);
            expect(yin.hiddenStems.get(oppPos)).toBe(yang.hiddenStems.get(pos as Position));
            expect(pn.star).toEqual(mapStars(py.star));
            if (py.gate === '无门') {
              expect(pn.gate).toBe('无门');
            } else {
              expect(pn.gate).toBe(oppGate[py.gate]);
            }
            if (py.deity === '无神') {
              expect(pn.deity).toBe('无神');
            } else {
              expect(pn.deity).toBe(reflDeity[py.deity]);
            }
          }
        }
      }
    });
  });
});
