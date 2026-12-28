// "Show me": the emergency cards as moving pictures, one step per screen, with
// only a few words each and a voice that reads them out. Made so that anyone
// can follow along, whatever their reading level, with no internet.
//
// Each step shows one picture, or two that swap back and forth to show the
// movement. The words here are deliberately shorter than on the full card.
import { DIAGRAMS } from './diagrams';
import { REBUILD_CARDS } from './rebuild-cards';
import { TECH_CARDS } from './tech-cards';
import { DROWNING, CRISIS_CARDS, FAMILY_CARDS, CLEANUP_CARDS } from './crisis-cards';
import { CAMP_CARDS } from './camp-cards';
import { CYBER_CARDS } from './cyber-cards';
import { HOME_DANGER_CARDS, INSULIN, MORE_FIRST_AID } from './more-cards';
import { REBUILD_PICS } from './rebuild-pictures';

const P = {
  cprShout: require('../../assets/show/ai/cpr-shout.webp'),
  layWarm: require('../../assets/show/ai/lay-warm.webp'),
  layFlat: require('../../assets/show/ai/lay-flat.webp'),
  pushA: require('../../assets/show/ai/cpr-push.webp'),
  pushB: require('../../assets/show/ai/cpr-push.webp'),
  breathA: require('../../assets/show/ai/cpr-breath.webp'),
  breathB: require('../../assets/show/ai/cpr-breath.webp'),
  pressA: require('../../assets/show/ai/press.webp'),
  pressB: require('../../assets/show/ai/press.webp'),
  pressMore: require('../../assets/show/ai/press-more-stack.webp'),
  legsUp: require('../../assets/show/ai/legs-up.webp'),
  slapA: require('../../assets/show/ai/slap.webp'),
  slapB: require('../../assets/show/ai/slap.webp'),
  thrustA: require('../../assets/show/ai/thrust.webp'),
  thrustB: require('../../assets/show/ai/thrust.webp'),
  burnCoolA: require('../../assets/show/ai/burn-cool.webp'),
  burnCoolB: require('../../assets/show/ai/burn-cool.webp'),
  burnRings: require('../../assets/show/ai/burn-rings.webp'),
  burnCover: require('../../assets/show/ai/burn-cover.webp'),
  burnNoIce: require('../../assets/show/ai/burn-no-ice.webp'),
  sipA: require('../../assets/show/ai/sip.webp'),
  sipB: require('../../assets/show/ai/sip.webp'),
  // Plain water, no blanket: for heat and for drinking through the day.
  sipWater: require('../../assets/show/ai/sip-water.webp'),
  toothSwish: require('../../assets/show/ai/tooth-swish.webp'),
  snakeCover: require('../../assets/show/ai/snake-cover.webp'),
  warmDrinkA: require('../../assets/show/ai/warm-drink.webp'),
  warmDrinkB: require('../../assets/show/ai/warm-drink.webp'),
  boneStill: require('../../assets/show/ai/bone-still.webp'),
  boneSplint: require('../../assets/show/ai/bone-splint.webp'),
  boneCold: require('../../assets/show/ai/bone-cold.webp'),
  boneSling: require('../../assets/show/ai/bone-sling.webp'),
  heatShade: require('../../assets/show/ai/heat-shade.webp'),
  heatCoolA: require('../../assets/show/ai/heat-cool.webp'),
  heatCoolB: require('../../assets/show/ai/heat-cool.webp'),
  heatCloths: require('../../assets/show/ai/heat-cloths.webp'),
  coldInsideA: require('../../assets/show/ai/cold-inside.webp'),
  coldInsideB: require('../../assets/show/ai/cold-inside.webp'),
  coldDry: require('../../assets/show/ai/cold-dry.webp'),
  coldWrap: require('../../assets/show/ai/cold-wrap.webp'),
  coldShare: require('../../assets/show/ai/cold-share.webp'),
  lostSignalA: require('../../assets/show/ai/lost-signal.webp'),
  lostSignalB: require('../../assets/show/ai/lost-signal.webp'),
  lostStop: require('../../assets/show/ai/lost-stop.webp'),
  lostThreeA: require('../../assets/show/ai/lost-three.webp'),
  lostThreeB: require('../../assets/show/ai/lost-three.webp'),
  lostThreeC: require('../../assets/show/ai/lost-three.webp'),
  lostWarm: require('../../assets/show/ai/lost-warm.webp'),
  powerFridge: require('../../assets/show/ai/power-fridge.webp'),
  powerLight: require('../../assets/show/ai/power-light.webp'),
  powerNoCandle: require('../../assets/show/ai/power-no-candle.webp'),
  powerNoGenerator: require('../../assets/show/ai/power-no-generator.webp'),
  powerPhone: require('../../assets/show/ai/power-phone.webp'),
  powerUnplug: require('../../assets/show/ai/power-unplug.webp'),
  waterBleach: require('../../assets/show/ai/water-bleach.webp'),
  waterBoilA: require('../../assets/show/ai/water-boil.webp'),
  waterBoilB: require('../../assets/show/ai/water-boil.webp'),
  waterFilter: require('../../assets/show/ai/water-filter.webp'),
  waterStore: require('../../assets/show/ai/water-store.webp'),
  waterWait: require('../../assets/show/ai/water-wait.webp'),
  fireFeedA: require('../../assets/show/ai/fire-feed.webp'),
  fireFeedB: require('../../assets/show/ai/fire-feed.webp'),
  fireLightA: require('../../assets/show/ai/fire-light.webp'),
  fireLightB: require('../../assets/show/ai/fire-light.webp'),
  fireNoTent: require('../../assets/show/ai/fire-no-tent.webp'),
  firePiles: require('../../assets/show/ai/fire-piles.webp'),
  fireSnapA: require('../../assets/show/ai/fire-snap.webp'),
  fireSnapB: require('../../assets/show/ai/fire-snap.webp'),
  fireSpot: require('../../assets/show/ai/fire-spot.webp'),
  fireTent: require('../../assets/show/ai/fire-tent.webp'),
  foodBin: require('../../assets/show/ai/food-bin.webp'),
  foodCookA: require('../../assets/show/ai/food-cook-outside.webp'),
  foodCookB: require('../../assets/show/ai/food-cook-outside.webp'),
  foodCooler: require('../../assets/show/ai/food-cooler.webp'),
  foodFreezer: require('../../assets/show/ai/food-freezer.webp'),
  foodShut: require('../../assets/show/ai/food-shut.webp'),
  lightCeiling: require('../../assets/show/ai/light-ceiling.webp'),
  lightJug: require('../../assets/show/ai/light-jug.webp'),
  lightLampA: require('../../assets/show/ai/light-lamp.webp'),
  lightLampB: require('../../assets/show/ai/light-lamp.webp'),
  lightNoSleep: require('../../assets/show/ai/light-no-sleep.webp'),
  lightOil: require('../../assets/show/ai/light-oil.webp'),
  saveFillA: require('../../assets/show/ai/save-fill.webp'),
  saveFillB: require('../../assets/show/ai/save-fill.webp'),
  saveGallon: require('../../assets/show/ai/save-gallon.webp'),
  saveHeater: require('../../assets/show/ai/save-heater.webp'),
  saveRainA: require('../../assets/show/ai/save-rain.webp'),
  saveRainB: require('../../assets/show/ai/save-rain.webp'),
  saveTub: require('../../assets/show/ai/save-tub.webp'),
  toiletBags: require('../../assets/show/ai/toilet-bags.webp'),
  toiletCoverA: require('../../assets/show/ai/toilet-cover.webp'),
  toiletCoverB: require('../../assets/show/ai/toilet-cover.webp'),
  toiletFlushA: require('../../assets/show/ai/toilet-flush.webp'),
  toiletFlushB: require('../../assets/show/ai/toilet-flush.webp'),
  toiletTie: require('../../assets/show/ai/toilet-tie.webp'),
  washHandsA: require('../../assets/show/ai/wash-hands.webp'),
  washHandsB: require('../../assets/show/ai/wash-hands.webp'),
  cookBricksA: require('../../assets/show/ai/cook-bricks.webp'),
  cookBricksB: require('../../assets/show/ai/cook-bricks.webp'),
  cookLid: require('../../assets/show/ai/cook-lid.webp'),
  cookMatch: require('../../assets/show/ai/cook-match.webp'),
  cookOutside: require('../../assets/show/ai/cook-outside.webp'),
  cookSoak: require('../../assets/show/ai/cook-soak.webp'),
  coolCurtain: require('../../assets/show/ai/cool-curtain.webp'),
  coolLow: require('../../assets/show/ai/cool-low.webp'),
  coolNight: require('../../assets/show/ai/cool-night.webp'),
  coolNoCar: require('../../assets/show/ai/cool-no-car.webp'),
  findwDewA: require('../../assets/show/ai/findw-dew.webp'),
  findwDewB: require('../../assets/show/ai/findw-dew.webp'),
  findwDigA: require('../../assets/show/ai/findw-dig.webp'),
  findwDigB: require('../../assets/show/ai/findw-dig.webp'),
  findwDownhill: require('../../assets/show/ai/findw-downhill.webp'),
  findwFlow: require('../../assets/show/ai/findw-flow.webp'),
  findwTarpA: require('../../assets/show/ai/findw-tarp.webp'),
  findwTarpB: require('../../assets/show/ai/findw-tarp.webp'),
  phoneAirplane: require('../../assets/show/ai/phone-airplane.webp'),
  phoneCar: require('../../assets/show/ai/phone-car.webp'),
  phonePaper: require('../../assets/show/ai/phone-paper.webp'),
  phoneTemp: require('../../assets/show/ai/phone-temp.webp'),
  shelterBed: require('../../assets/show/ai/shelter-bed.webp'),
  shelterCoverA: require('../../assets/show/ai/shelter-cover.webp'),
  shelterCoverB: require('../../assets/show/ai/shelter-cover.webp'),
  shelterDone: require('../../assets/show/ai/shelter-done.webp'),
  shelterEarly: require('../../assets/show/ai/shelter-early.webp'),
  shelterFrame: require('../../assets/show/ai/shelter-frame.webp'),
  shelterSpot: require('../../assets/show/ai/shelter-spot.webp'),
  signalCloth: require('../../assets/show/ai/signal-cloth.webp'),
  signalHighA: require('../../assets/show/ai/signal-high.webp'),
  signalHighB: require('../../assets/show/ai/signal-high.webp'),
  signalMirrorA: require('../../assets/show/ai/signal-mirror.webp'),
  signalMirrorB: require('../../assets/show/ai/signal-mirror.webp'),
  signalSmokeA: require('../../assets/show/ai/signal-smoke.webp'),
  signalSmokeB: require('../../assets/show/ai/signal-smoke.webp'),
  signalSos: require('../../assets/show/ai/signal-sos.webp'),
  snakeAway: require('../../assets/show/ai/snake-away.webp'),
  snakeCarry: require('../../assets/show/ai/snake-carry.webp'),
  snakeMark: require('../../assets/show/ai/snake-mark.webp'),
  snakeNoCut: require('../../assets/show/ai/snake-no-cut.webp'),
  snakeStill: require('../../assets/show/ai/snake-still.webp'),
  warmCover: require('../../assets/show/ai/warm-cover.webp'),
  warmFloor: require('../../assets/show/ai/warm-floor.webp'),
  warmLayers: require('../../assets/show/ai/warm-layers.webp'),
  warmRoom: require('../../assets/show/ai/warm-room.webp'),
  allergyPenA: require('../../assets/show/ai/allergy-pen-thigh.webp'),
  allergyPenB: require('../../assets/show/ai/allergy-pen-thigh.webp'),
  allergyPill: require('../../assets/show/ai/allergy-pill.webp'),
  allergySecond: require('../../assets/show/ai/allergy-second.webp'),
  allergySit: require('../../assets/show/ai/allergy-sit.webp'),
  allergyStay: require('../../assets/show/ai/allergy-stay.webp'),
  allergyStinger: require('../../assets/show/ai/allergy-stinger.webp'),
  orsFresh: require('../../assets/show/ai/ors-fresh.webp'),
  orsPee: require('../../assets/show/ai/ors-pee.webp'),
  orsSalt: require('../../assets/show/ai/ors-salt.webp'),
  orsStirA: require('../../assets/show/ai/ors-stir.webp'),
  orsStirB: require('../../assets/show/ai/ors-stir.webp'),
  orsSugar: require('../../assets/show/ai/ors-sugar.webp'),
  orsWait: require('../../assets/show/ai/ors-wait.webp'),
  orsWater: require('../../assets/show/ai/ors-water.webp'),
  seizureClear: require('../../assets/show/ai/seizure-clear.webp'),
  seizureNoMouth: require('../../assets/show/ai/seizure-no-mouth.webp'),
  seizurePillow: require('../../assets/show/ai/seizure-pillow-side.webp'),
  seizureShakeA: require('../../assets/show/ai/seizure-shake-side.webp'),
  seizureShakeB: require('../../assets/show/ai/seizure-shake-side.webp'),
  seizureTurn: require('../../assets/show/ai/seizure-turn.webp'),
  seizureStay: require('../../assets/show/ai/seizure-stay.webp'),
  seizureTime: require('../../assets/show/ai/seizure-time.webp'),
  woundCheck: require('../../assets/show/ai/wound-check.webp'),
  woundCover: require('../../assets/show/ai/wound-cover.webp'),
  woundNoAlcohol: require('../../assets/show/ai/wound-no-alcohol.webp'),
  woundOintment: require('../../assets/show/ai/wound-ointment.webp'),
  woundRinseA: require('../../assets/show/ai/wound-rinse.webp'),
  woundRinseB: require('../../assets/show/ai/wound-rinse.webp'),
  woundTweezers: require('../../assets/show/ai/wound-tweezers.webp'),
  floodCarOut: require('../../assets/show/ai/flood-car-out.webp'),
  floodHigh: require('../../assets/show/ai/flood-high.webp'),
  floodNoDrive: require('../../assets/show/ai/flood-no-drive.webp'),
  floodNoWalk: require('../../assets/show/ai/flood-no-walk.webp'),
  floodSwitch: require('../../assets/show/ai/flood-switch.webp'),
  heatCheck: require('../../assets/show/ai/heat-check.webp'),
  heatDawn: require('../../assets/show/ai/heat-dawn.webp'),
  heatFeet: require('../../assets/show/ai/heat-feet.webp'),
  heatSalt: require('../../assets/show/ai/heat-salt.webp'),
  hzBasement: require('../../assets/show/ai/hz-basement.webp'),
  hzCover: require('../../assets/show/ai/hz-cover.webp'),
  hzDitch: require('../../assets/show/ai/hz-ditch.webp'),
  hzEye: require('../../assets/show/ai/hz-eye.webp'),
  hzInside: require('../../assets/show/ai/hz-inside.webp'),
  hzTable: require('../../assets/show/ai/hz-table.webp'),
  hzUpA: require('../../assets/show/ai/hz-up.webp'),
  hzUpB: require('../../assets/show/ai/hz-up.webp'),
  quakeBed: require('../../assets/show/ai/quake-bed.webp'),
  quakeDrop: require('../../assets/show/ai/quake-drop.webp'),
  quakeHoldA: require('../../assets/show/ai/quake-hold.webp'),
  quakeHoldB: require('../../assets/show/ai/quake-hold.webp'),
  quakeOpen: require('../../assets/show/ai/quake-open.webp'),
  wfireDown: require('../../assets/show/ai/wfire-down.webp'),
  wfireDrive: require('../../assets/show/ai/wfire-drive.webp'),
  wfireLeave: require('../../assets/show/ai/wfire-leave.webp'),
  wfireMask: require('../../assets/show/ai/wfire-mask.webp'),
  wfireShut: require('../../assets/show/ai/wfire-shut.webp'),
  winterCar: require('../../assets/show/ai/winter-car.webp'),
  winterDripA: require('../../assets/show/ai/winter-drip.webp'),
  winterDripB: require('../../assets/show/ai/winter-drip.webp'),
  winterFort: require('../../assets/show/ai/winter-fort.webp'),
  garBed: require('../../assets/show/ai/gar-bed.webp'),
  garCompost: require('../../assets/show/ai/gar-compost.webp'),
  garCrops: require('../../assets/show/ai/gar-crops.webp'),
  garDigA: require('../../assets/show/ai/gar-dig.webp'),
  garDigB: require('../../assets/show/ai/gar-dig.webp'),
  garMulch: require('../../assets/show/ai/gar-mulch.webp'),
  garSeed: require('../../assets/show/ai/gar-seed.webp'),
  garSun: require('../../assets/show/ai/gar-sun.webp'),
  garWaterA: require('../../assets/show/ai/gar-water.webp'),
  garWaterB: require('../../assets/show/ai/gar-water.webp'),
  latBoards: require('../../assets/show/ai/lat-boards.webp'),
  latDig: require('../../assets/show/ai/lat-dig.webp'),
  latLid: require('../../assets/show/ai/lat-lid.webp'),
  latScreen: require('../../assets/show/ai/lat-screen.webp'),
  latSpot: require('../../assets/show/ai/lat-spot.webp'),
  ratCount: require('../../assets/show/ai/rat-count.webp'),
  ratDivide: require('../../assets/show/ai/rat-divide.webp'),
  ratOrder: require('../../assets/show/ai/rat-order.webp'),
  ratRecount: require('../../assets/show/ai/rat-recount.webp'),
  ratServe: require('../../assets/show/ai/rat-serve.webp'),
  sickApart: require('../../assets/show/ai/sick-apart.webp'),
  sickCool: require('../../assets/show/ai/sick-cool.webp'),
  sickLog: require('../../assets/show/ai/sick-log.webp'),
  sickOne: require('../../assets/show/ai/sick-one.webp'),
  sickOwn: require('../../assets/show/ai/sick-own.webp'),
  birthKit: require('../../assets/show/ai/birth-kit.webp'),
  birthPos: require('../../assets/show/ai/birth-pos.webp'),
  birthGentle: require('../../assets/show/ai/birth-gentle.webp'),
  birthCatch: require('../../assets/show/ai/birth-catch.webp'),
  birthDryA: require('../../assets/show/ai/birth-dry.webp'),
  birthDryB: require('../../assets/show/ai/birth-dry.webp'),
  birthSkin: require('../../assets/show/ai/birth-skin.webp'),
  birthCord: require('../../assets/show/ai/birth-cord.webp'),
  birthWait: require('../../assets/show/ai/birth-wait.webp'),
  birthRubA: require('../../assets/show/ai/birth-rub.webp'),
  birthRubB: require('../../assets/show/ai/birth-rub.webp'),
  toothRinse: require('../../assets/show/ai/tooth-rinse.webp'),
  toothClean: require('../../assets/show/ai/tooth-clean.webp'),
  toothCold: require('../../assets/show/ai/tooth-cold.webp'),
  toothWax: require('../../assets/show/ai/tooth-wax.webp'),
  toothHold: require('../../assets/show/ai/tooth-hold.webp'),
  toothMilk: require('../../assets/show/ai/tooth-milk.webp'),
  toothDanger: require('../../assets/show/ai/tooth-danger.webp'),
  toothTwig: require('../../assets/show/ai/tooth-twig.webp'),
  soapAsh: require('../../assets/show/ai/soap-ash.webp'),
  soapDripA: require('../../assets/show/ai/soap-drip.webp'),
  soapDripB: require('../../assets/show/ai/soap-drip.webp'),
  soapWarn: require('../../assets/show/ai/soap-warn.webp'),
  soapEgg: require('../../assets/show/ai/soap-egg.webp'),
  soapPot: require('../../assets/show/ai/soap-pot.webp'),
  soapStirA: require('../../assets/show/ai/soap-stir.webp'),
  soapStirB: require('../../assets/show/ai/soap-stir.webp'),
  soapBars: require('../../assets/show/ai/soap-bars.webp'),
  soapCure: require('../../assets/show/ai/soap-cure.webp'),
  keepSlice: require('../../assets/show/ai/keep-slice.webp'),
  keepRack: require('../../assets/show/ai/keep-rack.webp'),
  keepDone: require('../../assets/show/ai/keep-done.webp'),
  keepMeat: require('../../assets/show/ai/keep-meat.webp'),
  keepSalt: require('../../assets/show/ai/keep-salt.webp'),
  keepHangA: require('../../assets/show/ai/keep-hang.webp'),
  keepHangB: require('../../assets/show/ai/keep-hang.webp'),
  keepBend: require('../../assets/show/ai/keep-bend.webp'),
  keepStore: require('../../assets/show/ai/keep-store.webp'),
  fwDead: require('../../assets/show/ai/fw-dead.webp'),
  fwCord: require('../../assets/show/ai/fw-cord.webp'),
  fwLength: require('../../assets/show/ai/fw-length.webp'),
  fwSplitA: require('../../assets/show/ai/fw-split.webp'),
  fwSplitB: require('../../assets/show/ai/fw-split.webp'),
  fwStack: require('../../assets/show/ai/fw-stack.webp'),
  fwCover: require('../../assets/show/ai/fw-cover.webp'),
  fwDry: require('../../assets/show/ai/fw-dry.webp'),
  fwInside: require('../../assets/show/ai/fw-inside.webp'),
  watchRules: require('../../assets/show/ai/watch-rules.webp'),
  watchMeet: require('../../assets/show/ai/watch-meet.webp'),
  watchRota: require('../../assets/show/ai/watch-rota.webp'),
  watchTwo: require('../../assets/show/ai/watch-two.webp'),
  watchDark: require('../../assets/show/ai/watch-dark.webp'),
  watchSignalA: require('../../assets/show/ai/watch-signal.webp'),
  watchSignalB: require('../../assets/show/ai/watch-signal.webp'),
  watchWake: require('../../assets/show/ai/watch-wake.webp'),
  watchHand: require('../../assets/show/ai/watch-hand.webp'),
  forSure: require('../../assets/show/ai/for-sure.webp'),
  forDandelion: require('../../assets/show/ai/for-dandelion.webp'),
  forCattail: require('../../assets/show/ai/for-cattail.webp'),
  forAcorn: require('../../assets/show/ai/for-acorn.webp'),
  forPine: require('../../assets/show/ai/for-pine.webp'),
  forNo: require('../../assets/show/ai/for-no.webp'),
  forSmall: require('../../assets/show/ai/for-small.webp'),
  trapFish: require('../../assets/show/ai/trap-fish.webp'),
  trapBottle: require('../../assets/show/ai/trap-bottle.webp'),
  trapLines: require('../../assets/show/ai/trap-lines.webp'),
  trapWeir: require('../../assets/show/ai/trap-weir.webp'),
  trapSnare: require('../../assets/show/ai/trap-snare.webp'),
  trapCheck: require('../../assets/show/ai/trap-check.webp'),
  chkCoop: require('../../assets/show/ai/chk-coop.webp'),
  chkPerch: require('../../assets/show/ai/chk-perch.webp'),
  chkWater: require('../../assets/show/ai/chk-water.webp'),
  chkScratchA: require('../../assets/show/ai/chk-scratch.webp'),
  chkScratchB: require('../../assets/show/ai/chk-scratch.webp'),
  chkShut: require('../../assets/show/ai/chk-shut.webp'),
  chkEggs: require('../../assets/show/ai/chk-eggs.webp'),
  chkFloat: require('../../assets/show/ai/chk-float.webp'),
  mendThread: require('../../assets/show/ai/mend-thread.webp'),
  mendTearA: require('../../assets/show/ai/mend-tear.webp'),
  mendTearB: require('../../assets/show/ai/mend-tear.webp'),
  mendPatch: require('../../assets/show/ai/mend-patch.webp'),
  mendBoot: require('../../assets/show/ai/mend-boot.webp'),
  mendKnifeA: require('../../assets/show/ai/mend-knife.webp'),
  mendKnifeB: require('../../assets/show/ai/mend-knife.webp'),
  mendCoins: require('../../assets/show/ai/mend-coins.webp'),
  mendOil: require('../../assets/show/ai/mend-oil.webp'),
  wayTell: require('../../assets/show/ai/way-tell.webp'),
  waySun: require('../../assets/show/ai/way-sun.webp'),
  wayStick1: require('../../assets/show/ai/way-stick1.webp'),
  wayStick2: require('../../assets/show/ai/way-stick2.webp'),
  wayNorth: require('../../assets/show/ai/way-north.webp'),
  wayStar: require('../../assets/show/ai/way-star.webp'),
  wayMark: require('../../assets/show/ai/way-mark.webp'),
  wayLines: require('../../assets/show/ai/way-lines.webp'),
  deathBye: require('../../assets/show/ai/death-bye.webp'),
  deathNote: require('../../assets/show/ai/death-note.webp'),
  deathWrap: require('../../assets/show/ai/death-wrap.webp'),
  deathSpot: require('../../assets/show/ai/death-spot.webp'),
  deathGrave: require('../../assets/show/ai/death-grave.webp'),
  deathMark: require('../../assets/show/ai/death-mark.webp'),
  keepStew: require('../../assets/show/ai/keep-stew.webp'),
  trapCook: require('../../assets/show/ai/trap-cook.webp'),
  hands: DIAGRAMS.cpr.image,
  tourniquet: DIAGRAMS.tourniquet.image,
  recovery: DIAGRAMS.recovery.image,
};
/** Every picture by name, so the cards can show the same drawings under their steps. */
export const SHOW_PICS = P;
export type ShowPic = keyof typeof P;

export type ShowStep = {
  /** A few plain words. Shown big and read aloud. */
  say: string;
  /** The rest of the step, when it has more to say. Shown smaller, and read aloud too. */
  more?: string;
  /** One picture, or two that swap to show the movement. */
  pics: number[];
  /** Swap the pictures in time with this many beats a minute (CPR pushes). */
  beat?: number;
  /** Count along up to this number (30 pushes, 5 slaps). */
  count?: number;
  /** How long each picture stays, when there is no beat. */
  holdMs?: number;
  /** Offer a countdown for this many minutes. */
  minutes?: number;
};

export const SHOW_ME: Record<string, ShowStep[]> = {
  cpr: [
    { say: 'Shout for anyone nearby to come and help.', pics: [P.cprShout] },
    { say: 'Lay them on their back on a hard floor.', pics: [P.layFlat] },
    { say: 'Kneel beside them. Put both hands on the middle of the chest.', pics: [P.hands] },
    {
      say: 'Push down hard and fast. Push in time with the beat.',
      pics: [P.pushA, P.pushB],
      beat: 110,
      count: 30,
    },
    {
      say: 'After 30 pushes, tilt the head back and give 2 breaths. If you can’t, just keep pushing.',
      pics: [P.breathA, P.breathB],
      holdMs: 1300,
    },
    {
      say: 'Keep going. Do not stop. Swap with someone every 2 minutes.',
      pics: [P.pushA, P.pushB],
      beat: 110,
      count: 30,
      minutes: 2,
    },
    {
      say: 'Breathing again? Roll them onto their side and keep them warm.',
      pics: [P.recovery],
    },
  ],
  bleeding: [
    {
      say: 'Press hard on the wound with a cloth or your hand.',
      pics: [P.pressA, P.pressB],
      holdMs: 900,
    },
    { say: 'Keep pressing for 10 minutes. Do not lift to look.', pics: [P.pressB], minutes: 10 },
    {
      say: 'Blood coming through? Put more cloth on top and press harder.',
      pics: [P.pressB, P.pressMore],
      holdMs: 1200,
    },
    {
      say: 'Arm or leg still pouring? Tie a wide strip of cloth above the wound. Twist it tight with a stick.',
      pics: [P.tourniquet],
    },
    { say: 'Lay them down and keep them warm.', pics: [P.layWarm] },
  ],
  choking: [
    {
      say: 'Lean them forward. Give 5 hard slaps between the shoulder blades.',
      pics: [P.slapA, P.slapB],
      holdMs: 700,
      count: 5,
    },
    {
      say: 'Still stuck? Stand behind them. Fist above the belly button. Pull in and up, 5 times.',
      pics: [P.thrustA, P.thrustB],
      holdMs: 700,
      count: 5,
    },
    {
      say: 'Keep going. 5 slaps, then 5 pulls, until it comes out.',
      pics: [P.slapA, P.slapB],
      holdMs: 700,
    },
    {
      say: 'If they pass out, lay them down and start pushing on the chest.',
      pics: [P.pushA, P.pushB],
      beat: 110,
    },
  ],
  burn: [
    {
      say: 'Pour cool, clean water over the burn for 20 minutes.',
      pics: [P.burnCoolA, P.burnCoolB],
      holdMs: 700,
      minutes: 20,
    },
    { say: 'Take off rings and watches near it, unless they are stuck.', pics: [P.burnRings] },
    { say: 'Cover it loosely with plastic wrap or a clean cloth.', pics: [P.burnCover] },
    { say: 'No ice. No butter or oil. Do not pop blisters.', pics: [P.burnNoIce] },
    { say: 'Give them water to drink. Keep them warm.', pics: [P.sipA, P.sipB], holdMs: 1200 },
  ],
  'broken-bone': [
    { say: 'Keep it still. Rest it on something soft. Do not straighten it.', pics: [P.boneStill] },
    {
      say: 'Tie it to something stiff, like a stick. Put padding in between. Not too tight.',
      pics: [P.boneSplint],
    },
    { say: 'An arm can rest in a sling made from a shirt.', pics: [P.boneSling] },
    {
      say: 'Put something cold on it, wrapped in cloth, for 20 minutes.',
      pics: [P.boneSplint, P.boneCold],
      holdMs: 1400,
      minutes: 20,
    },
  ],
  heat: [
    { say: 'Get them into shade. Take off extra clothes.', pics: [P.heatShade] },
    {
      say: 'Pour cool water on their skin and fan them.',
      pics: [P.heatCoolA, P.heatCoolB],
      holdMs: 600,
    },
    { say: 'Put wet cloths on the neck, armpits and groin.', more: 'Re-wet them often.', pics: [P.heatCloths] },
    {
      say: 'Fully awake? Give small sips of water. Sleepy or confused? No drinks.',
      pics: [P.sipWater],
      holdMs: 1200,
    },
  ],
  cold: [
    {
      say: 'Get out of the wind, rain and snow.',
      pics: [P.coldInsideA, P.coldInsideB],
      holdMs: 800,
    },
    { say: 'Take off wet clothes. Put on dry ones.', pics: [P.coldDry] },
    { say: 'Wrap them up in blankets or coats. Cover the head too.', pics: [P.coldWrap] },
    {
      say: 'Still cold? Get under the blanket with them and share your body heat.',
      pics: [P.coldShare],
    },
    {
      say: 'Awake? Give warm, sweet drinks and food. No alcohol.',
      pics: [P.warmDrinkA, P.warmDrinkB],
      holdMs: 1200,
    },
  ],
  water: [
    { say: 'Cloudy water? Pour it through a clean cloth first.', pics: [P.waterFilter] },
    {
      say: 'Best way: boil it. Big bubbles for 1 minute. Then let it cool.',
      pics: [P.waterBoilA, P.waterBoilB],
      holdMs: 500,
      minutes: 1,
    },
    {
      say: 'Can’t boil? Use a few drops of plain bleach.',
      more: 'The EPA advises it in an emergency. Never use scented, splashless or color-safe bleach, or any with added cleaners.',
      pics: [P.waterBleach],
    },
    {
      say: 'Check the label. 6% bleach: 8 drops a gallon. 8.25%: 6 drops.',
      more: 'Cloudy or very cold water? Double it. Never add extra. Too much can hurt you.',
      pics: [P.waterBleach],
    },
    {
      say: 'Stir it. Wait 30 minutes before you drink.',
      more: 'It should smell a little of bleach. No smell? Add the same drops one more time and wait 15 more minutes.',
      pics: [P.waterWait],
      minutes: 30,
    },
    { say: 'Keep it in clean containers with the lids on.', pics: [P.waterStore] },
  ],
  lost: [
    {
      say: 'Stop. Sit down. Stay where you are. People who stay put get found faster.',
      pics: [P.lostStop],
    },
    { say: 'Stay warm and dry. Put on layers. Get out of the wind and rain.', pics: [P.lostWarm] },
    {
      say: 'Make yourself easy to see. Open ground. Bright clothes. Wave something bright.',
      pics: [P.lostSignalA, P.lostSignalB],
      holdMs: 700,
    },
    {
      say: 'Signal in threes. 3 whistles, 3 shouts or 3 flashes. Wait, then do it again.',
      pics: [P.lostThreeA, P.lostThreeB, P.lostThreeC],
      holdMs: 700,
    },
    {
      say: 'Sip your water. Do not eat plants you don’t know.',
      pics: [P.sipWater],
      holdMs: 1200,
    },
  ],
  power: [
    { say: 'Use flashlights, not candles.', pics: [P.powerLight, P.powerNoCandle], holdMs: 1600 },
    {
      say: 'Keep the fridge shut. Food stays safe for about 4 hours.',
      pics: [P.powerFridge],
    },
    { say: 'Unplug TVs and computers.', pics: [P.powerUnplug] },
    { say: 'Save your phone battery. Low power mode. Screen dim.', pics: [P.powerPhone] },
    {
      say: 'Never run a generator, grill or camp stove indoors. The fumes can kill.',
      pics: [P.powerNoGenerator],
    },
  ],
  toilet: [
    {
      say: 'Have spare water? Pour a bucket into the bowl. That flushes it.',
      pics: [P.toiletFlushA, P.toiletFlushB],
      holdMs: 900,
    },
    { say: 'No water? Line the dry bowl or a bucket with 2 trash bags.', pics: [P.toiletBags] },
    {
      say: 'After every use, cover it with a cup of dirt, ash, sawdust or cat litter.',
      pics: [P.toiletCoverA, P.toiletCoverB],
      holdMs: 800,
    },
    {
      say: 'Half full? Tie the bag shut. Put it in a bin with a lid, outside.',
      pics: [P.toiletTie],
    },
    {
      say: 'Wash your hands every time.',
      pics: [P.washHandsA, P.washHandsB],
      holdMs: 700,
    },
  ],
  light: [
    { say: 'Use a flashlight first. It is the safest light you have.', pics: [P.powerLight] },
    {
      say: 'To light a whole room, stand it up and point it at the ceiling.',
      pics: [P.lightCeiling],
    },
    { say: 'Or strap a headlamp to a full water jug, light facing in.', pics: [P.lightJug] },
    {
      say: 'No batteries? Half fill a jar with cooking oil. Poke a cloth strip through foil and rest it on the oil.',
      pics: [P.lightOil],
    },
    {
      say: 'Let it soak for 5 minutes, then light it. Stand the jar on a plate.',
      pics: [P.lightLampA, P.lightLampB],
      holdMs: 700,
      minutes: 5,
    },
    { say: 'Never leave a flame burning when you sleep.', pics: [P.lightNoSleep] },
  ],
  'food-cold': [
    { say: 'Keep the fridge and freezer shut.', pics: [P.foodShut] },
    { say: 'A closed fridge keeps food safe for about 4 hours.', pics: [P.powerFridge] },
    { say: 'A full freezer lasts about 2 days. Do not open it to check.', pics: [P.foodFreezer] },
    {
      say: 'Before 4 hours are up, move milk, meat and eggs into a cooler with ice.',
      pics: [P.foodCooler],
    },
    {
      say: 'Cook thawing meat while it is still cold, and eat it today.',
      pics: [P.foodCookA, P.foodCookB],
      holdMs: 800,
    },
    { say: 'Not sure? Do not taste it. Throw it out.', pics: [P.foodBin] },
  ],
  'store-water': [
    {
      say: 'Fill every clean pot, bottle and jug right now.',
      pics: [P.saveFillA, P.saveFillB],
      holdMs: 900,
    },
    { say: 'Fill the bathtub. That water is for washing and flushing.', pics: [P.saveTub] },
    { say: 'Plan on 1 gallon for each person, each day.', pics: [P.saveGallon] },
    {
      say: 'Your water heater is full of clean water. Turn off its power or gas and let it cool. Then open the tap at the bottom.',
      pics: [P.saveHeater],
    },
    {
      say: 'Put out buckets to catch rain.',
      pics: [P.saveRainA, P.saveRainB],
      holdMs: 600,
    },
    {
      say: 'Boil rain and tub water before you drink it.',
      pics: [P.waterBoilA, P.waterBoilB],
      holdMs: 700,
    },
  ],
  fire: [
    {
      say: 'Pick bare dirt, out of the wind, 10 feet from trees and tents.',
      pics: [P.fireSpot],
    },
    {
      say: 'Gather 3 piles first: dry grass, thin twigs, and thick wood.',
      pics: [P.firePiles],
    },
    {
      say: 'Use dry wood. Good sticks snap. If it bends, leave it.',
      pics: [P.fireSnapA, P.fireSnapB],
      holdMs: 1000,
    },
    {
      say: 'Make a ball of dry grass the size of your fist. Lean twigs over it like a tent.',
      pics: [P.fireTent],
    },
    {
      say: 'Light it low, on the side the wind comes from. Blow gently.',
      pics: [P.fireLightA, P.fireLightB],
      holdMs: 800,
    },
    {
      say: 'Add bigger sticks slowly. Leave gaps for air.',
      pics: [P.fireFeedA, P.fireFeedB],
      holdMs: 900,
    },
    { say: 'Never light a fire in a tent, car or closed room.', pics: [P.fireNoTent] },
  ],
  shelter: [
    { say: 'Start 2 hours before dark. Shelter comes before food.', pics: [P.shelterEarly] },
    {
      say: 'Pick a dry, flat spot out of the wind. Stay away from dead trees and rivers.',
      pics: [P.shelterSpot],
    },
    {
      say: 'Rest a long pole between two trees. Lean sticks against one side, close together.',
      pics: [P.shelterFrame],
    },
    {
      say: 'Pile on leaves and branches, as thick as your arm is long.',
      pics: [P.shelterCoverA, P.shelterCoverB],
      holdMs: 1100,
    },
    {
      say: 'Make a thick bed of dry leaves first. The ground steals your heat.',
      pics: [P.shelterBed],
    },
    {
      say: 'Keep it small. Block the opening. Any fire stays outside.',
      pics: [P.shelterDone],
    },
  ],
  'find-water': [
    {
      say: 'At home, turn off the water heater’s power or gas. Let it cool, then drain it.',
      more: 'Melted ice and liquid from cans are good too.',
      pics: [P.saveHeater],
    },
    {
      say: 'Catch rain. Hang a tarp or sheet so it runs into a bucket.',
      pics: [P.findwTarpA, P.findwTarpB],
      holdMs: 700,
    },
    { say: 'Outdoors, walk downhill. Look for green plants.', pics: [P.findwDownhill] },
    { say: 'Pick flowing, clear water over still, cloudy water.', pics: [P.findwFlow] },
    {
      say: 'No water? Dig a hole in a damp, low spot. Wait for it to fill.',
      pics: [P.findwDigA, P.findwDigB],
      holdMs: 1500,
    },
    {
      say: 'At dawn, wipe dew off the grass with a cloth. Wring it into a cup.',
      pics: [P.findwDewA, P.findwDewB],
      holdMs: 1200,
    },
    {
      say: 'Make it safe before you drink. Boil it for 1 minute.',
      pics: [P.waterBoilA, P.waterBoilB],
      holdMs: 700,
    },
  ],
  signal: [
    {
      say: 'Three of anything means help. 3 whistles, 3 shouts or 3 flashes. Wait, then do it again.',
      pics: [P.lostThreeA, P.lostThreeB, P.lostThreeC],
      holdMs: 700,
    },
    {
      say: 'Get into the open, as high as is safe.',
      pics: [P.signalHighA, P.signalHighB],
      holdMs: 700,
    },
    {
      say: 'By day, flash sunlight with a mirror or your phone screen.',
      pics: [P.signalMirrorA, P.signalMirrorB],
      holdMs: 600,
    },
    {
      say: 'Make smoke by day. Put green leaves on a hot fire.',
      pics: [P.signalSmokeA, P.signalSmokeB],
      holdMs: 900,
    },
    {
      say: 'Write SOS on the ground with rocks or clothes. Make each letter longer than a car.',
      pics: [P.signalSos],
    },
    { say: 'Hang bright cloth where it moves in the wind.', pics: [P.signalCloth] },
  ],
  warm: [
    {
      say: 'Put on layers now. Snug next to your skin, thick in the middle, windproof on top.',
      pics: [P.warmLayers],
    },
    { say: 'Cover your head, neck, hands and feet.', more: 'Dry socks matter most.', pics: [P.warmCover] },
    { say: 'Stay dry. Change out of anything damp.', pics: [P.coldDry] },
    {
      say: 'Pick the smallest room. Close the door. Hang blankets over the windows.',
      pics: [P.warmRoom],
    },
    { say: 'Get off the floor. Sit and sleep on cushions or cardboard.', pics: [P.warmFloor] },
    { say: 'Share warmth. Everyone under one pile of blankets.', pics: [P.coldShare] },
    {
      say: 'Eat, and have warm, sweet drinks.',
      pics: [P.warmDrinkA, P.warmDrinkB],
      holdMs: 1200,
    },
    {
      say: 'Never heat the house with a grill, camp stove or generator. The fumes can kill.',
      pics: [P.powerNoGenerator],
    },
  ],
  'snake-bite': [
    { say: 'Move away from the snake. Do not try to catch it.', pics: [P.snakeAway] },
    { say: 'Lay them down. Keep them calm and still.', pics: [P.snakeStill] },
    {
      say: 'Take off rings, watches and anything tight before it swells.',
      pics: [P.burnRings],
    },
    {
      say: 'Keep the bitten arm or leg still, level with the heart. Splint it loosely.',
      pics: [P.boneSplint],
    },
    { say: 'Wash the bite gently. Cover it with a clean, dry cloth.', pics: [P.snakeCover] },
    {
      say: 'Mark the edge of the swelling with a pen and write the time. Mark it again every 30 minutes.',
      pics: [P.snakeMark],
      minutes: 30,
    },
    { say: 'Do not cut it, suck it, ice it or tie it tight.', pics: [P.snakeNoCut] },
    { say: 'Get them to care if you can. Carry them. Do not let them walk.', pics: [P.snakeCarry] },
  ],
  cook: [
    {
      say: 'Cook outside, well away from doors and windows.',
      pics: [P.cookOutside],
    },
    {
      say: 'A gas stovetop may still work. Turn the knob and light it with a match.',
      pics: [P.cookMatch],
    },
    {
      say: 'No stove? Build a small fire between two rows of bricks. Rest the pot on top.',
      pics: [P.cookBricksA, P.cookBricksB],
      holdMs: 800,
    },
    { say: 'Put a lid on every pot. It cooks faster and saves fuel.', pics: [P.cookLid] },
    {
      say: 'Cut food small. Soak rice and beans in water first.',
      more: 'Then boil dry beans hard for 30 minutes. Undercooked beans can poison you.',
      pics: [P.cookSoak],
    },
    {
      say: 'Boil water for 1 minute to make it safe to drink.',
      pics: [P.waterBoilA, P.waterBoilB],
      holdMs: 700,
      minutes: 1,
    },
    {
      say: 'Never use a grill or camp stove indoors. The fumes can kill.',
      pics: [P.powerNoGenerator],
    },
  ],
  cool: [
    { say: 'Sip water all day, before you feel thirsty.', pics: [P.sipWater] },
    { say: 'Put a wet cloth on your neck, wrists and head.', pics: [P.heatCloths] },
    { say: 'Close curtains on sunny windows during the day.', pics: [P.coolCurtain] },
    { say: 'Go low. The lowest floor is the coolest.', pics: [P.coolLow] },
    {
      say: 'At night, open windows on both sides so air moves through.',
      pics: [P.coolNight],
    },
    { say: 'Rest in the shade in the hottest hours.', pics: [P.heatShade] },
    { say: 'Never leave a child or a pet in a parked car.', pics: [P.coolNoCar] },
  ],
  phone: [
    { say: 'Turn on Low Power Mode. Turn the screen all the way down.', pics: [P.powerPhone] },
    {
      say: 'Turn on Airplane Mode. Check for signal only at set times.',
      pics: [P.phoneAirplane],
    },
    { say: 'Write the key steps on paper. Then close the app.', pics: [P.phonePaper] },
    {
      say: 'Keep the phone warm in the cold and shaded in the heat.',
      pics: [P.phoneTemp],
    },
    {
      say: 'Charge from a car, with the engine running outside. Never in a garage.',
      pics: [P.phoneCar],
    },
  ],
  seizure: [
    {
      say: 'Do not hold them down. Just keep them from getting hurt.',
      pics: [P.seizureShakeA, P.seizureShakeB],
      holdMs: 350,
    },
    { say: 'Move hard and sharp things away.', more: 'Ease them to the floor if they are not there already.', pics: [P.seizureClear] },
    {
      say: 'Gently turn them onto one side, mouth toward the floor, so spit can drain.',
      pics: [P.seizureTurn],
    },
    { say: 'Put something soft under the head, like a folded jacket.', pics: [P.seizurePillow] },
    {
      say: 'Time it. Longer than 5 minutes is an emergency.',
      pics: [P.seizureTime],
      minutes: 5,
    },
    { say: 'Never put anything in their mouth.', pics: [P.seizureNoMouth] },
    { say: 'When the shaking stops, keep them on their side.', more: 'Tilt the head back a little to keep the airway open.', pics: [P.recovery] },
    {
      say: 'Stay with them and talk calmly. Sleepy and confused is normal.',
      pics: [P.seizureStay],
    },
  ],
  dehydration: [
    { say: 'Start with 1 liter of safe water. That is about 4 cups.', pics: [P.orsWater] },
    { say: 'Add 6 level teaspoons of sugar.', pics: [P.orsSugar] },
    { say: 'Add half a level teaspoon of salt. No more.', pics: [P.orsSalt] },
    { say: 'Stir until it is clear.', pics: [P.orsStirA, P.orsStirB], holdMs: 600 },
    { say: 'Give small sips, every minute or two.', pics: [P.sipWater] },
    {
      say: 'If they vomit, wait 10 minutes. Then start again, slower.',
      pics: [P.orsWait],
      minutes: 10,
    },
    { say: 'Keep going until their pee is pale yellow.', pics: [P.orsPee] },
    { say: 'Make a fresh batch every day.', more: 'Throw away what is left after 24 hours.', pics: [P.orsFresh] },
  ],
  wound: [
    { say: 'Wash your hands first.', pics: [P.washHandsA, P.washHandsB], holdMs: 700 },
    {
      say: 'Rinse the wound with lots of clean water until no dirt is left.',
      pics: [P.woundRinseA, P.woundRinseB],
      holdMs: 700,
    },
    {
      say: 'Wash the skin around it with soap. Lift out grit with clean tweezers.',
      pics: [P.woundTweezers],
    },
    {
      say: 'Pat it dry. Put on a thin layer of ointment if you have it.',
      pics: [P.woundOintment],
    },
    { say: 'Cover it with a clean bandage or cloth.', more: 'Tape the edges.', pics: [P.woundCover] },
    {
      say: 'Change it every day. Draw around any redness to see if it grows.',
      pics: [P.woundCheck],
    },
    {
      say: 'Do not pour alcohol or peroxide into it. Clean water is better.',
      pics: [P.woundNoAlcohol],
    },
  ],
  allergy: [
    {
      say: 'Do they have an adrenaline pen? Press it hard into the outer thigh. Hold for a slow count of 3.',
      pics: [P.allergyPenA, P.allergyPenB],
      holdMs: 1200,
    },
    { say: 'Bee sting? Scrape the stinger out with the edge of a card.', pics: [P.allergyStinger] },
    { say: 'Trouble breathing? Sit them up, leaning forward a little.', pics: [P.allergySit] },
    { say: 'Faint or pale? Lay them flat and raise their legs.', pics: [P.legsUp] },
    { say: 'If they can swallow, give an antihistamine pill.', pics: [P.allergyPill] },
    {
      say: 'No better after 5 minutes? Use a second pen in the other thigh.',
      pics: [P.allergySecond],
      minutes: 5,
    },
    { say: 'Stay with them for 4 hours. It can come back.', pics: [P.allergyStay] },
  ],
  // The disaster guides: what to do while it is happening.
  'hazard-hurricane': [
    { say: 'Stay inside, away from windows. An inside room is best.', pics: [P.hzInside] },
    { say: 'Fill the bathtub, pots and bottles with water before it hits.', pics: [P.saveTub] },
    { say: 'Turn the fridge to its coldest and keep it shut.', pics: [P.powerFridge] },
    {
      say: 'Water rising inside? Go up. Take an axe so you can break out through the roof.',
      pics: [P.hzUpA, P.hzUpB],
      holdMs: 1100,
    },
    {
      say: 'A sudden calm is the eye of the storm. The wind comes back. Stay in.',
      pics: [P.hzEye],
    },
  ],
  'hazard-tornado': [
    { say: 'Go to your safe spot now. The lowest floor, in the middle.', pics: [P.hzBasement] },
    { say: 'Get low, under something sturdy like a heavy table.', pics: [P.hzTable] },
    {
      say: 'Cover your head and neck with your arms, a mattress or thick blankets.',
      pics: [P.hzCover],
    },
    {
      say: 'Caught outside? Lie flat in a ditch or low spot. Cover your head.',
      pics: [P.hzDitch],
    },
  ],
  'hazard-earthquake': [
    { say: 'Drop to your hands and knees.', pics: [P.quakeDrop] },
    { say: 'Cover your head and neck. Get under a sturdy table.', pics: [P.hzTable] },
    {
      say: 'Hold on until the shaking stops.',
      pics: [P.quakeHoldA, P.quakeHoldB],
      holdMs: 300,
    },
    { say: 'In bed? Stay there. Cover your head with a pillow.', pics: [P.quakeBed] },
    {
      say: 'Outside? Move into the open, away from buildings, wires and trees.',
      pics: [P.quakeOpen],
    },
  ],
  'hazard-wildfire': [
    { say: 'Leave as soon as you see or smell it close. Do not wait.', pics: [P.wfireLeave] },
    {
      say: 'Wear long clothes, sturdy shoes, and a mask or dry cloth over your nose.',
      pics: [P.wfireMask],
    },
    {
      say: 'Before you go, shut all windows and doors. Turn off the gas.',
      pics: [P.wfireShut],
    },
    { say: 'Drive with headlights on and windows up. Go slow in smoke.', pics: [P.wfireDrive] },
    {
      say: 'Trapped? Find a spot with nothing to burn. Lie face down and cover up.',
      pics: [P.wfireDown],
    },
  ],
  'hazard-flood': [
    { say: 'Go to higher ground now. Do not wait.', pics: [P.floodHigh] },
    {
      say: 'Never walk or drive into moving water.',
      pics: [P.floodNoWalk, P.floodNoDrive],
      holdMs: 1600,
    },
    {
      say: 'Water coming in? Turn off the power at the main switch, only if you can reach it dry.',
      pics: [P.floodSwitch],
    },
    {
      say: 'Trapped inside? Go to the top floor or the roof.',
      pics: [P.hzUpA, P.hzUpB],
      holdMs: 1100,
    },
    { say: 'Car stalls in water? Get out and get to higher ground.', pics: [P.floodCarOut] },
  ],
  'hazard-winter': [
    { say: 'Pick one small room and live in it. Hang blankets over windows.', pics: [P.warmRoom] },
    {
      say: 'Put up a tent or blanket fort in that room. Sleep in it together.',
      pics: [P.winterFort],
    },
    { say: 'Wear layers and a hat, even in bed. Stay dry.', pics: [P.warmCover] },
    {
      say: 'Eat and drink often. Food is fuel for body heat.',
      pics: [P.warmDrinkA, P.warmDrinkB],
      holdMs: 1200,
    },
    {
      say: 'Let the taps drip so the pipes do not freeze.',
      pics: [P.winterDripA, P.winterDripB],
      holdMs: 700,
    },
    {
      say: 'Stuck in a car? Stay with it. Run the engine 10 minutes each hour.',
      more: 'Clear snow off the tailpipe and open a window a little first, or the fumes can kill.',
      pics: [P.winterCar],
      minutes: 10,
    },
  ],
  'hazard-heat': [
    { say: 'Drink before you are thirsty.', pics: [P.sipWater] },
    {
      say: 'Stay in the coolest room. Close curtains by day. Open everything at night.',
      pics: [P.coolCurtain, P.coolNight],
      holdMs: 2200,
    },
    { say: 'Wet your skin and clothes. Soak your feet in cool water.', pics: [P.heatFeet] },
    { say: 'Do hard work only at dawn and dusk.', pics: [P.heatDawn] },
    {
      say: 'Sweating for hours? Add a pinch of salt and a little sugar to your water.',
      pics: [P.heatSalt],
    },
    { say: 'Check on babies, older people and pets often.', pics: [P.heatCheck] },
  ],
  // Skills for the long haul.
  latrine: [
    {
      say: 'Pick a spot 200 feet from any water, and downhill from it. That is about 70 big steps.',
      pics: [P.latSpot],
    },
    {
      say: 'Dig a hole 3 feet wide and at least 5 feet deep.',
      more: 'Deep holes can cave in. Slope the sides, never dig alone, and get out if the dirt cracks.',
      pics: [P.latDig],
    },
    {
      say: 'Lay strong boards across the top. Leave a gap 1 foot wide to squat over.',
      pics: [P.latBoards],
    },
    { say: 'Put up a screen so people have privacy.', pics: [P.latScreen] },
    {
      say: 'After every use, throw in a scoop of ash or dry dirt.',
      pics: [P.toiletCoverA, P.toiletCoverB],
      holdMs: 800,
    },
    { say: 'Cover the gap with a board to keep flies out.', pics: [P.latLid] },
    {
      say: 'Wash your hands every time. Make it the rule.',
      pics: [P.washHandsA, P.washHandsB],
      holdMs: 700,
    },
  ],
  ration: [
    { say: 'Bring all the food to one place. Count it and write it down.', pics: [P.ratCount] },
    {
      say: 'Divide it by the number of people and the days it must last. That is one share.',
      pics: [P.ratDivide],
    },
    { say: 'Eat what spoils first. Fresh, then frozen, then cans.', pics: [P.ratOrder] },
    {
      say: 'Serve meals together, so everyone can see the shares are fair.',
      pics: [P.ratServe],
    },
    { say: 'Count again every week. Change the shares early.', pics: [P.ratRecount] },
    { say: 'Never cut water to save it.', pics: [P.sipWater] },
  ],
  sick: [
    { say: 'Give them their own space, away from the others.', more: 'A separate room, or a corner with a sheet hung up.', pics: [P.sickApart] },
    { say: 'Pick one person to care for them. Everyone else stays out.', pics: [P.sickOne] },
    {
      say: 'Wash your hands every time you leave them.',
      pics: [P.washHandsA, P.washHandsB],
      holdMs: 700,
    },
    { say: 'Get them to drink a cup every hour.', pics: [P.sipA, P.sipB], holdMs: 1200 },
    {
      say: 'Fever? Take off extra blankets. Wipe the skin with a cool wet cloth.',
      pics: [P.sickCool],
    },
    { say: 'Give them their own cup, bowl and bucket. Wash these apart.', pics: [P.sickOwn] },
    {
      say: 'Check on them morning and night. Write down how they are doing.',
      pics: [P.sickLog],
    },
  ],
  garden: [
    { say: 'Pick the sunniest spot. Vegetables need 6 hours of sun.', pics: [P.garSun] },
    { say: 'Start small. A bed 4 feet wide and 10 feet long.', pics: [P.garBed] },
    {
      say: 'Clear the weeds. Dig and loosen the soil as deep as the shovel blade.',
      pics: [P.garDigA, P.garDigB],
      holdMs: 900,
    },
    { say: 'Mix in rotted leaves, old manure or compost.', more: 'Never use fresh manure on a bed you are about to plant.', pics: [P.garCompost] },
    {
      say: 'Plant filling crops first: potatoes, beans, corn and squash.', more: 'Add fast ones for food within weeks: radishes, lettuce and peas.',
      pics: [P.garCrops],
    },
    { say: 'Plant each seed about twice as deep as it is wide.', pics: [P.garSeed] },
    {
      say: 'Water gently in the early morning.',
      pics: [P.garWaterA, P.garWaterB],
      holdMs: 700,
    },
    { say: 'Cover bare soil with dry grass or leaves. It holds the water in.', pics: [P.garMulch] },
  ],
  birth: [
    {
      say: 'Wash your hands and arms well with soap.', more: 'Lay out clean towels, a dry blanket, 2 clean strings or shoelaces, and a clean sharp blade or scissors. Boil the strings and blade if there is time.',
      pics: [P.washHandsA, P.washHandsB],
      holdMs: 700,
    },
    {
      say: 'Lay out clean towels, a blanket, 2 clean strings and a clean blade.',
      pics: [P.birthKit],
    },
    {
      say: 'Let her choose how to be: on her side, squatting, or on hands and knees.',
      pics: [P.birthPos],
    },
    {
      say: 'When the head shows, she pants and pushes gently. Let it come slowly. Never pull.',
      pics: [P.birthGentle],
    },
    {
      say: 'Hold the baby with both hands as it slides out. It is slippery.',
      pics: [P.birthCatch],
    },
    {
      say: 'Dry the baby right away and rub its back until it cries.',
      pics: [P.birthDryA, P.birthDryB],
      holdMs: 600,
    },
    { say: 'Lay the baby bare on her bare chest. Cover them both.', pics: [P.birthSkin] },
    {
      say: 'When the cord stops throbbing, tie it tight in 2 places and cut between the ties.',
      pics: [P.birthCord],
    },
    {
      say: 'The afterbirth comes by itself, most often within half an hour. Don’t pull the cord.',
      pics: [P.birthWait],
    },
    {
      say: 'Then rub her lower belly firmly until the womb feels hard. It slows the bleeding.',
      pics: [P.birthRubA, P.birthRubB],
      holdMs: 700,
    },
  ],
  tooth: [
    { say: 'Stir half a teaspoon of salt into a cup of warm water.', pics: [P.toothRinse] },
    {
      say: 'Swish it around the tooth and spit. Do this several times a day.',
      pics: [P.toothSwish],
      holdMs: 1200,
    },
    { say: 'Use thread to get out any food stuck beside the tooth.', pics: [P.toothClean] },
    { say: 'Hold a cold wet cloth on the cheek.', pics: [P.toothCold] },
    { say: 'A hole or a lost filling? Dry it and pack it with candle wax.', pics: [P.toothWax] },
    { say: 'Tooth knocked out? Pick it up by the white top, not the root.', pics: [P.toothHold] },
    { say: 'Push it back into its hole, or keep it in milk.', pics: [P.toothMilk] },
    {
      say: 'A swelling that spreads, or a fever, means danger. Reach help any way you can.',
      pics: [P.toothDanger],
    },
    {
      say: 'Clean your teeth twice a day. A frayed green twig works as a brush.',
      pics: [P.toothTwig],
    },
  ],
  soap: [
    { say: 'Save the white ash from hardwood fires.', more: 'No charcoal lumps, and never ash from painted or treated wood.', pics: [P.soapAsh] },
    {
      say: 'Fill a bucket with holes in the bottom with ash. Slowly pour rainwater through it.',
      pics: [P.soapDripA, P.soapDripB],
      holdMs: 700,
    },
    {
      say: 'The brown water is lye. It burns skin and eyes. Cover up and keep children away.',
      pics: [P.soapWarn],
    },
    { say: 'Test it. A fresh egg should float with a small patch showing.', pics: [P.soapEgg] },
    {
      say: 'Work outside. Melt clean fat on low heat in a steel pot. Never aluminum.',
      pics: [P.soapPot],
    },
    {
      say: 'Stir in the lye a little at a time. Simmer and stir until it is thick like porridge.',
      pics: [P.soapStirA, P.soapStirB],
      holdMs: 800,
    },
    { say: 'Pour it into a lined box. After 2 days, cut it into bars.', pics: [P.soapBars] },
    { say: 'Dry the bars in the air for 4 weeks before you use them.', pics: [P.soapCure] },
  ],
  'keep-food': [
    { say: 'Cut fruit and vegetables into slices as thin as a coin.', pics: [P.keepSlice] },
    {
      say: 'Lay them on a rack in sun and moving air. Cover with thin cloth to keep flies off.',
      pics: [P.keepRack],
    },
    { say: 'They are done when fruit bends like leather and vegetables snap.', pics: [P.keepDone] },
    { say: 'For meat, cut off all the fat. Slice it as thin as a pencil.', pics: [P.keepMeat] },
    {
      say: 'Rub the strips with plenty of salt. Then boil them for 5 minutes.',
      more: 'Drying alone does not kill every germ.',
      pics: [P.keepSalt],
    },
    {
      say: 'Hang them in sun and wind, or high over a small smoky fire. Warm, not hot.',
      pics: [P.keepHangA, P.keepHangB],
      holdMs: 800,
    },
    {
      say: 'The meat is done when a strip cracks as it bends but does not snap.',
      pics: [P.keepBend],
    },
    {
      say: 'Store dried food somewhere cool, dry and dark. Check it every week.',
      pics: [P.keepStore],
    },
    {
      say: 'Boil dried meat in a soup or stew before you eat it.',
      pics: [P.keepStew],
    },
  ],
  firewood: [
    {
      say: 'This year, gather dead branches and dead standing trees first. They are already dry.',
      pics: [P.fwDead],
    },
    {
      say: 'One cord is a stack 4 feet high, 4 feet deep and 8 feet long. One room can need 3 for a cold winter.',
      pics: [P.fwCord],
    },
    { say: 'Cut logs to fit your stove, about as long as your forearm.', pics: [P.fwLength] },
    {
      say: 'Split anything thicker than your wrist. Feet apart, and nobody in front or behind.',
      pics: [P.fwSplitA, P.fwSplitB],
      holdMs: 800,
    },
    { say: 'Stack it off the ground, one row deep, in the sun and wind.', pics: [P.fwStack] },
    { say: 'Cover only the top. Leave the sides open so air blows through.', pics: [P.fwCover] },
    {
      say: 'Dry wood has cracks in the ends and rings when you knock two pieces together.',
      pics: [P.fwDry],
    },
    { say: 'Keep a week of wood and dry kindling inside, by the door.', pics: [P.fwInside] },
  ],
  watch: [
    {
      say: 'Agree on a few rules together. Write them where everyone can see.',
      pics: [P.watchRules],
    },
    {
      say: 'Meet at the same time every day. Count heads and share out the jobs.',
      pics: [P.watchMeet],
    },
    { say: 'Put the jobs on a list and swap the worst ones around.', pics: [P.watchRota] },
    {
      say: 'At night, keep 2 people awake together. Change them every 2 to 3 hours.',
      pics: [P.watchTwo],
    },
    {
      say: 'Watchers sit in the dark, away from the fire, where they can see the ways in.', more: 'They walk around quietly now and then, and check the fire, the sick and the food store.',
      pics: [P.watchDark],
    },
    {
      say: 'Agree on one loud signal that means everybody up, and one place to gather.',
      pics: [P.watchSignalA, P.watchSignalB],
      holdMs: 500,
    },
    { say: 'The watch wakes people. It does not fight alone.', pics: [P.watchWake] },
    {
      say: 'When the watch changes, tell the next pair what you saw and heard.',
      pics: [P.watchHand],
    },
  ],
  forage: [
    { say: 'Only eat a plant you can name for sure. Not sure? Leave it.', pics: [P.forSure] },
    {
      say: 'Dandelion. A yellow flower on a hollow stem, with toothed leaves flat on the ground. You can eat all of it.',
      pics: [P.forDandelion],
    },
    {
      say: 'Cattail. It grows in shallow water with a brown head like a sausage. Peel and eat the white bottom of the stalk.',
      pics: [P.forCattail],
    },
    {
      say: 'Acorns. Shell them, then boil them in fresh water again and again until they are not bitter.',
      pics: [P.forAcorn],
    },
    {
      say: 'Pine needles. Soak chopped green needles in hot water for a tea with vitamin C.',
      pics: [P.forPine],
    },
    {
      say: 'Never eat wild mushrooms, white berries, or plants with umbrella-shaped flowers.',
      pics: [P.forNo],
    },
    {
      say: 'Try a small amount first, and only one new food a day.',
      more: 'Only plants you know for sure. Never taste a strange plant to test it.',
      pics: [P.forSmall],
    },
  ],
  trap: [
    { say: 'Go for fish first. Traps work while you sleep.', pics: [P.trapFish] },
    {
      say: 'Bottle trap. Cut the top off a bottle and push it back in upside down. Add bait and a stone, and sink it on a string.',
      pics: [P.trapBottle],
    },
    {
      say: 'Set lines. Hang several short baited lines from a branch over the water.',
      pics: [P.trapLines],
    },
    {
      say: 'Fish fence. Build a V of stones in a shallow stream, leading into a pen.',
      pics: [P.trapWeir],
    },
    {
      say: 'Rabbit snare. A wire loop the size of your fist, a hand’s width above a narrow animal path.',
      pics: [P.trapSnare],
    },
    { say: 'Set many traps. Check every one at dawn and at dusk.', pics: [P.trapCheck] },
    {
      say: 'Gut your catch right away and cook it all the way through.',
      pics: [P.trapCook],
    },
  ],
  chickens: [
    { say: 'Give them a dry house, out of the wind, that shuts tight.', pics: [P.chkCoop] },
    { say: 'Inside, put a pole to sleep on and a box of straw for laying.', pics: [P.chkPerch] },
    { say: 'Give clean water every day.', more: 'Hens stop laying without it.', pics: [P.chkWater] },
    {
      say: 'Let them out in the day to scratch for bugs and weeds. Add scraps.',
      pics: [P.chkScratchA, P.chkScratchB],
      holdMs: 600,
    },
    { say: 'Shut them in every evening at dusk.', more: 'Foxes, raccoons, dogs and hawks all want them.', pics: [P.chkShut] },
    { say: 'Collect the eggs every day.', pics: [P.chkEggs] },
    {
      say: 'Not sure about an egg? Put it in water. Sinks, eat it. Floats, throw it out.',
      pics: [P.chkFloat],
    },
  ],
  mend: [
    { say: 'Thread a needle with thread as long as your arm. Knot the end.', pics: [P.mendThread] },
    {
      say: 'A tear. Sew over and over the edge with small stitches, close together.',
      pics: [P.mendTearA, P.mendTearB],
      holdMs: 900,
    },
    { say: 'A hole. Sew on a patch that is bigger than the hole.', pics: [P.mendPatch] },
    { say: 'Rub leather boots with fat. Dry them away from the fire.', pics: [P.mendBoot] },
    {
      say: 'A dull knife. Wet a flat stone. Lift the back of the blade about two coins high.',
      pics: [P.mendCoins],
    },
    {
      say: 'Push the blade along the stone, edge first. Ten strokes on each side.',
      pics: [P.mendKnifeA, P.mendKnifeB],
      holdMs: 800,
    },
    { say: 'Wipe tools dry, then rub the metal with a little oil or fat.', pics: [P.mendOil] },
  ],
  'find-way': [
    {
      say: 'Tell someone where you are going and when you will be back. Go in pairs.',
      pics: [P.wayTell],
    },
    {
      say: 'The sun rises in the east and sets in the west. North of the equator, like in the US, it is in the south at midday. South of the equator it is in the north.',
      pics: [P.waySun],
    },
    {
      say: 'Push a straight stick into flat ground. Put a stone at the tip of its shadow.',
      pics: [P.wayStick1],
    },
    {
      say: 'Wait 15 minutes. Put a second stone at the new tip of the shadow.',
      pics: [P.wayStick2],
      minutes: 15,
    },
    {
      say: 'Stand with the first stone by your left foot and the second by your right. You are facing north.',
      pics: [P.wayNorth],
    },
    {
      say: 'At night, the two stars at the end of the Big Dipper’s cup point to the North Star.',
      pics: [P.wayStar],
    },
    {
      say: 'Mark every turn with stones or cloth, so you can find the way back.',
      pics: [P.wayMark],
    },
    { say: 'Follow streams, roads and power lines. They lead to people.', pics: [P.wayLines] },
  ],
  death: [
    {
      say: 'Be sure first: no breathing, no pulse. Then let people say goodbye.',
      more: 'Found very cold? They can look dead and still be alive. Warm them and do CPR first.',
      pics: [P.deathBye],
    },
    {
      say: 'Write down the name, the date, how they died and where they will be buried.', more: 'Keep their papers and personal things for the family.',
      pics: [P.deathNote],
    },
    {
      say: 'Cover your hands. Wrap the body in a sheet or blanket. Wash your hands after.',
      pics: [P.deathWrap],
    },
    {
      say: 'Pick a place 200 feet from any water, away from homes and gardens.',
      pics: [P.deathSpot],
    },
    {
      say: 'Dig about 5 feet deep, so 3 feet of earth covers the body.',
      more: 'Slope the sides and never dig alone. Deep holes can cave in.',
      pics: [P.deathGrave],
    },
    {
      say: 'Mark the grave with the name and date. Say a few words together.',
      pics: [P.deathMark],
    },
  ],
};

// The Rebuild cards: one screen for each step that has a picture, in the card's own words.
// The first sentence is the big line, plus the next one when the first is only a few words. The
// rest of the step always comes with it: cutting it off once dropped the 30 chest pushes from
// Drowning and the whole answer to "A bear attacks?".
const wordsOf = (step: string): Pick<ShowStep, 'say' | 'more'> => {
  const parts = step.split(/(?<=[.?!])\s+/);
  const big = parts[0].split(' ').length <= 4 ? 2 : 1;
  const more = parts.slice(big).join(' ');
  return { say: parts.slice(0, big).join(' '), ...(more && { more }) };
};
for (const card of [...REBUILD_CARDS, ...TECH_CARDS, DROWNING, ...CRISIS_CARDS, ...FAMILY_CARDS, ...CLEANUP_CARDS, ...CAMP_CARDS, ...MORE_FIRST_AID, INSULIN, ...HOME_DANGER_CARDS, ...CYBER_CARDS]) {
  const pics = REBUILD_PICS[card.id];
  if (!pics || SHOW_ME[card.id]) continue;
  // A step with no picture would silently drop out, and it could be the one that matters most.
  // Until every step has one, the guide shows its written steps instead.
  if (card.steps.some((_, i) => !pics[i])) continue;
  SHOW_ME[card.id] = Object.keys(pics)
    .map(Number)
    .sort((a, b) => a - b)
    .map((i) => ({ ...wordsOf(card.steps[i]), pics: [pics[i]] }));
}

/** Everything a step says, for reading aloud. */
export const stepWords = (step: ShowStep) => (step.more ? `${step.say} ${step.more}` : step.say);

export const hasShowMe = (id: string) => !!SHOW_ME[id];
