import { RiskColors, RiskIcons, RiskLabels, type RiskLevel } from './theme';

const levels: RiskLevel[] = ['safe', 'low', 'suspicious', 'dangerous', 'critical'];

describe('risk level design tokens', () => {
  it('defines a color, an icon and a label for every risk level', () => {
    for (const level of levels) {
      expect(RiskColors[level]).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(RiskIcons[level]).toBeTruthy();
      expect(RiskLabels[level]).toBeTruthy();
    }
  });

  it('never relies on color alone: every level has a distinct icon', () => {
    const icons = levels.map((level) => RiskIcons[level]);
    expect(new Set(icons).size).toBe(levels.length);
  });

  it('never tells the user something is safe outright', () => {
    expect(RiskLabels.safe.toLowerCase()).not.toContain('sûr');
  });
});
