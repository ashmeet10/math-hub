import { shuffle } from './trails/tools.js';

export function setupJokes(button, bubble) {
  const deck = shuffle(jokes);
  const label = button.querySelector('span');
  let joke = 0, reveal = false;
  function tell() {
    bubble.textContent = deck[joke][reveal ? 1 : 0];
    label.textContent = reveal ? 'Another maths joke' : 'Tell me the punchline!';
    if (reveal && ++joke === deck.length) {
      label.textContent = 'All jokes explored!';
      button.disabled = true;
    }
    reveal = !reveal;
  }
  button.addEventListener('click', tell);
  tell();
}

// Each punchline carries a fact children can check, not just a maths word.
export const jokes = [
  ['Why did the cube pack six hats?', 'One for each face!'],
  ['Why did two halves book just one seat?', 'Together they make exactly one whole.'],
  ['Why did a square buy four matching shoelaces?', 'All four sides needed the same length!'],
  ['Why was the decimal point such a good crossing guard?', 'It kept the ones on one side and the tenths on the other.'],
  ['How did 0.4 sneak into the hundredths club?', 'It put on a zero: 0.40. Same number, new outfit!'],
  ['Why did 999 bring a spare digit to the race?', 'One more step and it would need four digits: 1,000!'],
  ['What did the thousands digit say after moving one place left?', 'My place is ten times as big now!'],
  ['Why did zero insist on staying in 205?', 'Without its place on the team, 205 would read 25!'],
  ['Why did 48 sit closer to 50 than 40?', 'Two steps to one seat, eight to the other. That settled the rounding!'],
  ['Why did minus three take the lift up five floors?', 'It wanted to visit plus two, with a stop at zero along the way.'],
  ['Why did minus one win against minus ten?', 'On the number line, it was further to the right!'],
  ['What did a pair of socks teach the number six?', 'Nobody is left out when an even number pairs up.'],
  ['Why did seven ask for a spare dance partner?', 'Three pairs on the floor and one odd dancer left!'],
  ['Why did eleven start such a tiny factor club?', 'Only 1 and 11 divide it exactly. That’s prime membership!'],
  ['Why couldn’t one join the prime club?', 'The club requires exactly two positive factors. One has only one!'],
  ['Why did twelve need a bigger factor table?', '1, 2, 3, 4, 6 and 12 all turned up. Definitely composite!'],
  ['How did sixteen arrange its class photo?', 'Four rows of four. A square number likes a square photo!'],
  ['Why did the sixes and eights meet at 24?', 'It was the first positive stop on both their multiples routes.'],
  ['Why did 99 borrow a counter before adding?', 'Adding 100 was easy. It gave the counter back by subtracting 1!'],
  ['Why did 25 bring three friends to the till?', 'Four lots of 25 cents make exactly a dollar.'],
  ['Why did 36 split into 30 and 6 for multiplication?', 'Both parts could do their bit, then add their products together!'],
  ['Why did division leave two biscuits on the plate?', 'Four friends shared fourteen equally: three each and a remainder of two.'],
  ['Why did the remainder have to be smaller than the divisor?', 'Otherwise there was room for one more whole group!'],
  ['Why did the brackets go to the front of the queue?', 'Their calculation gets done before the operations outside.'],
  ['Why did three put a tiny three on its shoulder?', 'It was cubing itself: 3 × 3 × 3 makes 27.'],
  ['What was the square root of 49 looking for?', 'Seven! Seven times itself makes 49.'],
  ['Why did a unit fraction order just one slice?', 'Its numerator is 1: one of the equal pieces.'],
  ['Why did two quarters shake hands with one half?', 'They covered exactly the same amount of the same whole!'],
  ['Why did eighths ask quarters to change clothes?', 'In eighths they could add straight away: one quarter is two eighths.'],
  ['Why did five quarters carry a whole pizza box?', 'Four quarters filled it. One quarter still needed a plate!'],
  ['Why did the hundredth need nine friends to visit a tenth?', 'Ten hundredths together are one tenth.'],
  ['How did a thousandth become a hundredth?', 'It joined nine other thousandths. Tiny pieces add up!'],
  ['Why did 0.9 beat 0.12 in the long jump?', 'It jumped ninety hundredths, not nine hundredths!'],
  ['What did 0.5 say after doubling?', 'I feel whole again! Two halves make 1.'],
  ['Why did dividing by a half make the group count grow?', 'Two half-size groups fit in each whole.'],
  ['Why did ten per cent take the short route?', 'It just divided the whole amount by ten.'],
  ['Why did 75% leave one chair empty at a table for four?', 'It needed three quarters of the seats.'],
  ['Why did a metre invite a hundred centimetres?', 'Together they stretched exactly the same distance.'],
  ['Why did a litre bring such a big guest list?', 'It had room for a thousand millilitres!'],
  ['Why did perimeter walk round the garden instead of through it?', 'It was counting the boundary, not the area.'],
  ['Why did the rectangle count its floor tiles in rows?', 'Rows times tiles per row gives the area in square units.'],
  ['Why did the minute hand run twelve laps?', 'That’s how many it takes while the hour hand runs just one.'],
  ['What did 14:00 wear to an afternoon party?', 'Its 2 pm disguise. Same time, different clock!'],
  ['Why did the right angle stop after a quarter-turn?', 'It had reached its favourite number: 90 degrees.'],
  ['Why did the straight angle lie down?', 'After half a turn, its rays point opposite ways: 180 degrees.'],
  ['Why did the mirror send the triangle back the same size?', 'A reflection flips a shape without stretching it.'],
  ['How did the point remember its map directions?', 'Across for x, then up or down for y. No guessing at the crossroads!'],
  ['Why was the median patient in the lunch queue?', 'Once the values were in order, its place was in the middle.'],
  ['Why did the mode get so much fan mail?', 'It was the value that showed up most often!'],
  ['How did the range measure a whole crowd?', 'It only needed the largest and smallest values, then subtracted.'],
  ['Why did the mean share out every counter again?', 'The total stayed the same, but each group got an equal share.'],
  ['Why did one dot refuse to stand for two birds?', 'The dot plot’s key said one observation per dot!'],
  ['Why did the fair coin refuse to pick a favourite?', 'Heads and tails each get a one-half chance.'],
  ['Why did zero per cent stay home from the draw?', 'An impossible outcome has no chance of turning up!'],
  ['Why did the tally marks form little teams?', 'Four upright marks and one across make five easy to count.']
];
