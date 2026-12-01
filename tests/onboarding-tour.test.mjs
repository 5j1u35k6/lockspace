import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STEPS, TOUR_TEXT, tourText, placeCard, unionRect } from '../onboarding.js';

const LANGUAGES = ['zh-Hant', 'en', 'ja', 'ko', 'vi', 'ms', 'fil'];

test('every tour step and button has copy in all seven languages', () => {
  const keys = Object.keys(TOUR_TEXT['zh-Hant']);
  for (const language of LANGUAGES) {
    assert.deepEqual(Object.keys(TOUR_TEXT[language]).sort(), [...keys].sort(), language);
    for (const step of STEPS) {
      const [title, body] = TOUR_TEXT[language][step.id];
      assert.ok(title && body, `${language} ${step.id}`);
    }
  }
  assert.equal(tourText('xx', 'next'), 'Next');
});

test('every step points at a control that exists on the member page', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ids = ['verificationGate', 'openTaskButton', 'taskIdeaButton', 'streakCard', 'feedSection', 'editProfileButton', 'badgeButton', 'inviteButton', 'recoveryButton', 'onboardingButton'];
  for (const id of ids) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /class="account-menu"><summary>/);
  assert.doesNotMatch(html, /onboardingDialog/);
});

test('the card sits below the lit control when it fits, else above, and stays on screen', () => {
  const view = { width: 390, height: 844 }, card = { width: 340, height: 200 };
  const top = { left: 20, top: 100, right: 370, bottom: 180, width: 350, height: 80 };
  const below = placeCard(top, card, view);
  assert.equal(below.arrow, 'up');
  assert.equal(below.top, 194);
  assert.ok(below.left >= 16 && below.left + card.width <= view.width - 16 + 1);
  const low = { left: 300, top: 700, right: 380, bottom: 780, width: 80, height: 80 };
  const above = placeCard(low, card, view);
  assert.equal(above.arrow, 'down');
  assert.equal(above.top, 700 - 14 - 200);
  assert.equal(above.left, 390 - 340 - 16);
  assert.ok(above.arrowX > 200 && above.arrowX <= card.width - 18);
  const huge = { left: 0, top: 20, right: 390, bottom: 820, width: 390, height: 800 };
  assert.equal(placeCard(huge, card, view).arrow, 'none');
});

test('two lit tiles become one spotlight', () => {
  assert.deepEqual(unionRect([{ left: 10, top: 10, right: 50, bottom: 40, width: 40, height: 30 }, { left: 60, top: 10, right: 100, bottom: 40, width: 40, height: 30 }, { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }]),
    { left: 10, top: 10, right: 100, bottom: 40, width: 90, height: 30 });
  assert.equal(unionRect([]), null);
});
