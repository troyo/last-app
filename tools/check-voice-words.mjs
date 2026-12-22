// node tools/check-voice-words.mjs
// Checks which spoken words turn the page in a hands-free guide, and which must not.
import assert from 'node:assert/strict';
import { commandIn, makeHearing, wordsOf } from '../src/lib/voice-words.ts';

const says = (s) => commandIn(wordsOf(s));
for (const [said, want] of [
  ['Next', 'next'],
  ['Okay, next please.', 'next'],
  ['next next next', 'next'],
  ['Go to the next step', 'next'],
  ['Go back', 'back'],
  ['Repeat that', 'repeat'],
  ['Say it again', 'repeat'],
  ['Start over', 'restart'],
  ['I’m done', 'done'],
  // Talk between people must never turn the page.
  ['Roll him onto his back', null],
  ['Stand next to him', null],
  ['What do we do next', null],
  ['Is it done yet', null],
  ['Come back', null],
  ['Keep going', null],
  ['Back up', null],
  ['Again', null],
  ['one two three four', null],
  ['', null],
])
  assert.equal(says(said), want, said);

// One line that keeps growing: a command after some talk and a pause.
let hear = makeHearing();
const at = (line, ms, final) => hear([line].flat(), ms, final).command;
assert.equal(at('is he breathing', 0), null);
assert.equal(at('is he breathing next', 3000), 'next');
assert.equal(at('is he breathing next', 5000), 'next'); // the same line again
// The same word straight after talk is part of the sentence.
hear = makeHearing();
assert.equal(at('stand', 0), null);
assert.equal(at('stand next', 200), null);
// A pause inside a command must not cut it in half.
hear = makeHearing();
assert.equal(at('go', 0), null);
assert.equal(at('go back', 400), 'back');
// A fresh line after each pause, shorter, as long, or longer than the one before.
for (const talk of ['hold his arm up high', 'hello', 'okay so']) {
  hear = makeHearing();
  at(talk, 0);
  at(talk, 300, true);
  assert.equal(at('next', 900), 'next', talk);
  hear = makeHearing();
  at(talk, 0);
  assert.equal(at('say it again', 3000), 'repeat', talk);
}
// iOS 18 and later: the word, then an empty line to close the sentence. Nothing is taken back.
hear = makeHearing();
assert.equal(at('Next', 0), 'next');
assert.deepEqual(hear([], 100, true), { command: null, said: '' });
assert.equal(at('Next', 2000), 'next');
// The right word as the phone's second guess, or written down oddly.
hear = makeHearing();
assert.equal(at(['Nixed', 'Next'], 0), 'next');
assert.equal(says('Necks'), 'next');
console.log('Voice words: all good');
