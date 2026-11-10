import { describe, expect, it } from 'vitest';
import { formatLegalDocument } from '@/lib/legalDocument';

describe('formatLegalDocument', () => {
  it('renders table content as readable document sections without table markup or styling', () => {
    const formatted = formatLegalDocument(`
      <style>.legal-doc { color: red; }</style>
      <table class="legal-doc" style="color: white">
        <tr><th style="background: black">Cel</th></tr>
        <tr><td style="background: black"><p>Świadczenie usługi</p></td></tr>
      </table>
    `);

    expect(formatted).toContain('<h2>Cel</h2>');
    expect(formatted).toContain('<p>Świadczenie usługi</p>');
    expect(formatted).not.toContain('<table');
    expect(formatted).not.toContain('<tr');
    expect(formatted).not.toContain('<td');
    expect(formatted).not.toContain('style=');
  });
});
