const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Loudness of clip.flac in 76 even slices, 0 to 99.
const LOUD = [0, 0, 0, 0, 0, 0, 0, 27, 18, 36, 15, 69, 99, 91, 45, 25, 10, 10, 2, 1, 1, 17, 56, 52, 75, 94, 76, 4, 4, 51, 64, 69, 50, 48, 8, 10, 15, 22, 15, 24, 25, 18, 9, 5, 9, 32, 2, 47, 58, 41, 8, 6, 6, 4, 15, 10, 15, 10, 23, 17, 18, 8, 33, 37, 29, 16, 15, 21, 36, 41, 33, 18, 2, 0, 0, 0];
// When each word of the transcript starts, in seconds.
const STARTS = [0.47, 0.60, 0.67, 1.49, 1.66, 1.88, 2.43, 2.92, 3.24, 3.66, 3.98, 4.17, 4.60];
const LENGTH = 5.21, clip = $('clip');

// The parrot listens to the clip, then reads out the transcript.
const scene = $('scene'), listen = $('listen'), parrot = $('parrot'), looks = scene.querySelectorAll('.look'), jaw = $('jaw'), line = $('line');
const LINES = [
  'I repeat what I hear. So does every language model.',
  'Polly wants a GPU.',
  'Mithu bolo? No. You bolo.',
  'Please stop poking me. I have feelings. Probably.',
  'He fine-tunes models. Nobody could fine-tune me.'
];
const words = $('words').textContent.split(' ').map(word => {
  const span = document.createElement('span');
  span.textContent = word;
  return span;
});
$('words').replaceChildren(...words.flatMap(span => [span, ' ']));
const beak = open => { jaw.style.transform = `translateY(${open * 7}px) scaleY(${1 + open * 0.8})`; };
const follow = () => {
  const now = clip.currentTime;
  words.forEach((span, i) => span.classList.toggle('on', clip.ended || now >= STARTS[i]));
  beak(clip.paused ? 0 : Math.min(1, LOUD[Math.min(75, Math.floor(now / LENGTH * 76))] / 50));
  if (!clip.paused) requestAnimationFrame(follow);
};
const sync = () => {
  $('icon').setAttribute('d', clip.paused ? 'M8 5v14l11-7z' : 'M7 5h4v14H7zM13 5h4v14h-4z');
  $('play').setAttribute('aria-label', clip.paused ? 'Play the test clip' : 'Pause the test clip');
  scene.classList.toggle('playing', !clip.paused);
  if (!clip.paused) listen.classList.add('reading');
  follow();
};
$('play').addEventListener('click', () => clip.paused ? clip.play() : clip.pause());
['play', 'pause', 'ended'].forEach(name => clip.addEventListener(name, sync));

const GUY = ['He waves. I do the talking.', 'Shh. He is listening to the same clip again.'];
const timers = {};
const act = (name, ms) => {
  scene.classList.remove(name);
  void scene.offsetWidth;
  scene.classList.add(name);
  clearTimeout(timers[name]);
  timers[name] = setTimeout(() => scene.classList.remove(name), ms);
};
let joke = 0, guyJoke = 0;
const say = text => {
  if (!clip.paused) return;
  listen.classList.remove('reading');
  line.textContent = text;
};
parrot.addEventListener('click', () => { act('hop', 420); say(LINES[joke++ % LINES.length]); });
$('guy').addEventListener('click', () => { act('wave', 2000); say(GUY[guyJoke++ % GUY.length]); });
setTimeout(() => act('wave', 2000), 700);

// Both of them watch the pointer.
addEventListener('pointermove', e => {
  looks.forEach((look, i) => {
    const box = look.parentNode.getBoundingClientRect();
    const dx = e.clientX - box.left - box.width / 2, dy = e.clientY - box.top - box.height * 0.45, far = Math.hypot(dx, dy) || 1;
    const reach = Math.min(i ? 5 : 3.6, far / 12);
    look.setAttribute('transform', `translate(${dx / far * reach} ${dy / far * reach})`);
  });
}, { passive: true });

// The intro fills in a few words at a time, the way BlockScribe writes.
if (!calm.matches) {
  const intro = $('intro'), done = intro.innerHTML, spans = [];
  const walk = document.createTreeWalker(intro, NodeFilter.SHOW_TEXT), texts = [];
  while (walk.nextNode()) texts.push(walk.currentNode);
  for (const text of texts) {
    text.replaceWith(...text.data.split(/(\s+)/).filter(Boolean).map(part => {
      if (!part.trim()) return part;
      const span = document.createElement('span');
      span.className = 'w wait';
      span.textContent = part;
      spans.push(span);
      return span;
    }));
  }
  const groups = [];
  for (let i = 0; i < spans.length; i += 8) {
    const block = spans.slice(i, i + 8).sort(() => Math.random() - 0.5);
    while (block.length) groups.push(block.splice(0, 3));
  }
  groups.forEach((group, i) => setTimeout(() => group.forEach(span => span.classList.remove('wait')), 250 + i * 110));
  setTimeout(() => { intro.innerHTML = done; }, 900 + groups.length * 110);
}

// A toy: the visitor is the big model and rejects the bad word.
const DRAFTS = [['The sky is', 'green', 'blue'], ['This meeting could have been an', 'elephant', 'email'], ['Please do not feed the', 'printer', 'ducks']];
let turn = 0;
const toy = $('toy');
const button = (text, act) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.addEventListener('click', () => { act(); toy.querySelector('button')?.focus({ preventScroll: true }); });
  return b;
};
const tag = (name, text) => Object.assign(document.createElement(name), { textContent: text });
const ask = () => {
  const [start, bad, good] = DRAFTS[turn];
  toy.replaceChildren(`You be the big model. Click the bad word: ${start} `, button(bad, () => {
    turn = (turn + 1) % DRAFTS.length;
    toy.replaceChildren(`${start} `, tag('s', bad), ' ', tag('b', good), '. ', turn ? 'Good catch. ' : 'Three out of three. You are hired. ', button(turn ? 'Next' : 'Again', ask));
  }), '.');
};
ask();
toy.hidden = false;
