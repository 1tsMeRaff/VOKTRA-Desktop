import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appContainer } from '../di/container';
import { contrastRatio } from '../theme/themeStrategies';

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      if (entry === '__tests__' || entry === 'test') {
        continue;
      }
      results.push(...collectSourceFiles(fullPath));
    } else if (/\.(ts|tsx|css)$/.test(entry)) {
      results.push(fullPath);
    }
  }
  return results;
}

describe('Automated Security & Accessibility Audit (NFR-03, NFR-04)', () => {
  const srcRoot = resolve(process.cwd(), 'src');
  const sourceFiles = collectSourceFiles(srcRoot);

  it('contains zero XSS/eval sinks (dangerouslySetInnerHTML, innerHTML, eval, new Function)', () => {
    const forbiddenPatterns = [
      'dangerouslySetInnerHTML',
      '.innerHTML',
      'eval(',
      'new Function(',
    ];

    for (const filePath of sourceFiles) {
      const content = readFileSync(filePath, 'utf8');
      for (const pattern of forbiddenPatterns) {
        expect(content, `Forbidden "${pattern}" found in ${filePath}`).not.toContain(
          pattern,
        );
      }
    }
  });

  it('contains zero localStorage/sessionStorage writes in application source code', () => {
    for (const filePath of sourceFiles) {
      const content = readFileSync(filePath, 'utf8');
      expect(content, `localStorage.setItem found in ${filePath}`).not.toContain(
        'localStorage.setItem',
      );
      expect(content, `sessionStorage.setItem found in ${filePath}`).not.toContain(
        'sessionStorage.setItem',
      );
    }
  });

  it('enforces Modern Minimalist Dark design system (no legacy brutalist skew/diagonal-cut classes)', () => {
    const legacyBrutalistRegex = /\b(voktra-skew|voktra-counter-skew|voktra-diagonal-cut)\b/g;
    for (const filePath of sourceFiles) {
      const content = readFileSync(filePath, 'utf8');
      const matches = content.match(legacyBrutalistRegex) ?? [];
      expect(
        matches,
        `Legacy brutalist classes found in ${filePath}: ${matches.join(', ')}`,
      ).toHaveLength(0);
    }
  });

  it('verifies all registered themes meet WCAG 2.1 AA contrast >= 4.5:1', () => {
    const themes = appContainer.themeRegistry.listAll();
    expect(themes.length).toBeGreaterThanOrEqual(5);
    for (const theme of themes) {
      const ratio = contrastRatio(theme.onAccentHex, theme.accentHex);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    }
  });
});
