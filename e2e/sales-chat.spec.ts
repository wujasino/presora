import { test, expect } from './fixtures';

declare global {
  interface Window {
    testVoice: {
      result: (text: string) => void;
      fail: (error: string) => void;
      spoken: { text: string; lang: string }[];
      language: string;
      aborted: number;
      cancelled: number;
    };
  }
}

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('dialog', { name: 'Cookie consent' }).getByRole('button', { name: 'Close', exact: true }).click();
  await page.evaluate(() => window.scrollTo(0, window.innerHeight));
  await page.getByRole('button', { name: 'Open chat', exact: true }).click();
});

test('formats answers, keeps follow-up context, and supports keyboard dismissal', async ({ page }, testInfo) => {
  const requests: { messages: { role: string; text: string }[] }[] = [];
  await page.route('**/.netlify/functions/chat-sales', async route => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({ json: { reply: '**Start with a scan.**\n\n- Compare your results\n- Prioritize improvements\n\n<script>alert(1)</script>' } });
  });
  const panel = page.getByRole('dialog', { name: 'Ask Presora' });
  const input = panel.getByRole('textbox', { name: 'Ask a question' });
  await expect(input).toBeFocused();
  await panel.getByRole('button', { name: 'How can Presora help my agency?' }).click();
  await expect(panel.locator('strong')).toHaveText('Start with a scan.');
  await expect(panel.getByRole('listitem')).toHaveCount(2);
  await expect(panel.getByText('<script>alert(1)</script>', { exact: true })).toBeVisible();
  await expect(panel.locator('script')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('chat-layout.png') });
  await input.fill('What should I do next?');
  await input.press('Shift+Enter');
  await expect(input).toHaveValue('What should I do next?\n');
  await input.press('Enter');
  await expect.poll(() => requests.length).toBe(2);
  expect(requests[0].messages).toEqual([{ role: 'user', text: 'How can Presora help my agency?' }]);
  expect(requests[1].messages.map(m => m.role)).toEqual(['user', 'assistant', 'user']);
  const box = await panel.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await input.press('Escape');
  await expect(panel).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Open chat', exact: true })).toBeFocused();
});

test('retries a failed answer without duplicating the question', async ({ page }) => {
  let calls = 0;
  await page.route('**/.netlify/functions/chat-sales', async route => {
    calls++;
    await route.fulfill(calls === 1
      ? { status: 503, body: 'Unavailable' }
      : { json: { reply: 'You can explore the available plans on the pricing page.' } });
  });
  const panel = page.getByRole('dialog', { name: 'Ask Presora' });
  await panel.getByRole('button', { name: 'How much does it cost?' }).click();
  await expect(panel.getByRole('alert')).toContainText('Please try again');
  await panel.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(panel.getByText('You can explore the available plans on the pricing page.')).toBeVisible();
  await expect(panel.getByText('How much does it cost?', { exact: true })).toHaveCount(1);
  await expect(panel.getByRole('alert')).toHaveCount(0);
  await expect(panel.getByRole('link', { name: 'See all plans and pricing' })).toHaveAttribute('href', '/pricing');
});

test.describe('voice chat', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const state = window.testVoice = {
        result: () => {},
        fail: () => {},
        spoken: [],
        language: '',
        aborted: 0,
        cancelled: 0,
      };
      class RecognitionMock {
        lang = '';
        onresult: ((event: object) => void) | null = null;
        onerror: ((event: object) => void) | null = null;
        onend: (() => void) | null = null;
        start() {
          state.language = this.lang;
          state.result = text => {
            this.onresult?.({ resultIndex: 0, results: [{ 0: { transcript: text }, isFinal: true }] });
            this.onend?.();
          };
          state.fail = error => {
            this.onerror?.({ error });
            this.onend?.();
          };
        }
        stop() { this.onend?.(); }
        abort() { state.aborted++; }
      }
      class UtteranceMock {
        lang = '';
        onend: (() => void) | null = null;
        onerror: (() => void) | null = null;
        constructor(public text: string) {}
      }
      Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: RecognitionMock });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: UtteranceMock });
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: {
          speak: (utterance: UtteranceMock) => state.spoken.push({ text: utterance.text, lang: utterance.lang }),
          cancel: () => { state.cancelled++; },
        },
      });
    });
    await page.reload();
    const cookieDialog = page.getByRole('dialog', { name: 'Cookie consent' });
    await cookieDialog.getByRole('button', { name: 'Close', exact: true }).click();
    await page.evaluate(() => window.scrollTo(0, window.innerHeight));
    await page.getByRole('button', { name: 'Open chat', exact: true }).click();
  });

  test('sends a spoken question and reads the answer aloud', async ({ page }) => {
    const requests: { messages: { role: string; text: string }[] }[] = [];
    await page.route('**/.netlify/functions/chat-sales', async route => {
      requests.push(route.request().postDataJSON());
      await route.fulfill({ json: { reply: '**Here are the plans.**' } });
    });
    const panel = page.getByRole('dialog', { name: 'Ask Presora' });
    await expect(panel.getByText(/browser may send audio/i)).toBeVisible();
    await panel.getByRole('button', { name: 'Start voice input' }).click();
    await expect(panel.getByRole('status')).toContainText('Listening');
    await page.evaluate(() => window.testVoice.result('How much does it cost?'));
    await expect.poll(() => requests.length).toBe(1);
    expect(requests[0].messages).toEqual([{ role: 'user', text: 'How much does it cost?' }]);
    await expect.poll(() => page.evaluate(() => window.testVoice.spoken)).toEqual([{ text: 'Here are the plans.', lang: 'en-US' }]);
    expect(await page.evaluate(() => window.testVoice.language)).toBe('en-US');
    await panel.getByRole('button', { name: 'Stop reading aloud' }).click();
    expect(await page.evaluate(() => window.testVoice.cancelled)).toBe(1);
  });

  test('shows microphone permission errors and does not send a question', async ({ page }) => {
    let requests = 0;
    await page.route('**/.netlify/functions/chat-sales', route => {
      requests++;
      return route.abort();
    });
    const panel = page.getByRole('dialog', { name: 'Ask Presora' });
    await panel.getByRole('button', { name: 'Start voice input' }).click();
    await page.evaluate(() => window.testVoice.fail('not-allowed'));
    await expect(panel.getByRole('alert')).toContainText('Microphone access was denied');
    expect(requests).toBe(0);
    await panel.getByRole('button', { name: 'Start voice input' }).click();
    await panel.getByRole('button', { name: 'Close chat' }).click();
    expect(await page.evaluate(() => window.testVoice.aborted)).toBe(1);
  });

  test('does not read a pending answer after the chat is closed and reopened', async ({ page }) => {
    let release: () => void = () => {};
    const pending = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/.netlify/functions/chat-sales', async route => {
      await pending;
      await route.fulfill({ json: { reply: 'This is your answer.' } });
    });
    const panel = page.getByRole('dialog', { name: 'Ask Presora' });
    await panel.getByRole('button', { name: 'Start voice input' }).click();
    const request = page.waitForRequest('**/.netlify/functions/chat-sales');
    await page.evaluate(() => window.testVoice.result('Tell me more.'));
    await request;
    await panel.getByRole('button', { name: 'Close chat' }).click();
    await page.getByRole('button', { name: 'Open chat', exact: true }).click();
    release();
    await expect(panel.getByText('This is your answer.')).toBeVisible();
    expect(await page.evaluate(() => window.testVoice.spoken)).toEqual([]);
  });

  test('uses the selected Polish language for recognition and speech', async ({ page }) => {
    await page.route('**/.netlify/functions/chat-sales', route => route.fulfill({ json: { reply: 'Oto odpowiedź.' } }));
    await page.getByRole('button', { name: 'Polski' }).click();
    const panel = page.getByRole('dialog', { name: 'Zapytaj Presorę' });
    await panel.getByRole('button', { name: 'Włącz wpisywanie głosowe' }).click();
    await page.evaluate(() => window.testVoice.result('Ile to kosztuje?'));
    await expect.poll(() => page.evaluate(() => window.testVoice.spoken)).toEqual([{ text: 'Oto odpowiedź.', lang: 'pl-PL' }]);
    expect(await page.evaluate(() => window.testVoice.language)).toBe('pl-PL');
  });
});

test('keeps text chat available when voice recognition is unsupported', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: undefined });
    Object.defineProperty(window, 'webkitSpeechRecognition', { configurable: true, value: undefined });
  });
  await page.reload();
  await page.getByRole('dialog', { name: 'Cookie consent' }).getByRole('button', { name: 'Close', exact: true }).click();
  await page.evaluate(() => window.scrollTo(0, window.innerHeight));
  await page.getByRole('button', { name: 'Open chat', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Ask Presora' });
  await expect(panel.getByText('Voice input is unavailable in this browser. You can still type.')).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Start voice input' })).toBeDisabled();
  await expect(panel.getByRole('textbox', { name: 'Ask a question' })).toBeEnabled();
});
