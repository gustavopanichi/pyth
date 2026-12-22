// Every number that shapes how the skiing feels. The Tune panel in the game changes these live.
export const DEFAULTS={
  seed:2027,            // one mountain for everybody
  // steering
  dragRange:92,         // how far the thumb moves for a full turn, CSS pixels
  deadZone:5,           // thumb movement that is ignored, CSS pixels
  edgeTime:.11,         // seconds for the edges to build up
  maxTurn:62,           // how far across the hill a full turn points the skis, degrees
  turnRate:3.6,         // how fast the skis can swing, radians a second
  // snow: the hardest sideways force the edges hold, m/s2
  gripGroomed:21,gripPowder:16,gripIce:9,
  skidBrake:8,          // extra braking when the skis are across the direction of travel, m/s2
  // speed
  pull:1.9,             // how hard the hill pulls, 1 is what real gravity would do
  fastStart:33,fastEnd:88,fastOver:2600, // the speed a tuck runs up to, m/s: at the top, far down, and over how many metres it climbs
  standDrag:1.35,powderDrag:.12,         // how much more air and powder hold back somebody who carves
  minShare:.5,          // nobody can crawl: never slower than this share of it
  rampLength:2800,      // metres until the slope is at its hardest
  // air
  jump:3.7,jumpHeld:1.7,gravity:10.5,spinRate:6.4,
  // camera
  camBack:5.2,camUp:2.35,camFov:64
};
export const CFG={...DEFAULTS};
