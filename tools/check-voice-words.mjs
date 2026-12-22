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

// A command after some talk and a pause.
let hear = makeHearing();
assert.equal(hear('is he breathing', 0), null);
assert.equal(hear('is he breathing next', 3000), 'next');
// The same word straight after talk is part of the sentence.
hear = makeHearing();
assert.equal(hear('stand', 0), null);
assert.equal(hear('stand next', 200), null);
// The same transcript handed over twice keeps its answer.
hear = makeHearing();
hear('is he breathing', 0);
hear('is he breathing next', 3000);
assert.equal(hear('is he breathing next', 5000), 'next');
// A pause inside a command must not cut it in half.
hear = makeHearing();
assert.equal(hear('go', 0), null);
assert.equal(hear('go back', 400), 'back');
// After a pause the phone may start a fresh transcript.
hear = makeHearing();
hear('hold his arm up high', 0);
assert.equal(hear('next', 3000), 'next');
console.log('Voice words: all good');
