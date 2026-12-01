import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './markdown';

describe('renderMarkdown', () => {
  it('renders common Markdown', () => {
    const html = renderMarkdown('**bold** and `code`\n\n- one\n- two');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<code>code</code>');
    expect(html).toMatch(/<ul>\s*<li>one<\/li>\s*<li>two<\/li>\s*<\/ul>/);
  });

  it('opens links safely in a new tab', () => {
    const html = renderMarkdown('[docs](https://example.com)');
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer nofollow"');
  });

  it('strips scripts, event handlers and javascript: URLs', () => {
    const html = renderMarkdown('<script>alert(1)</script><b onclick="alert(2)">x</b> <img src=x onerror=alert(4)>');
    expect(html).not.toMatch(/<script|onclick|onerror|<img/i);
    expect(html).toContain('<b>x</b>');

    const link = renderMarkdown('Click [here](javascript:alert(3))');
    expect(link).not.toMatch(/href="javascript:/i);
    expect(link).toContain('here');
  });
});
