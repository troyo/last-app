// A picture under each step of a card, drawn in the same style as "Show me".
// The list lines up with the card's steps: one entry per step, null where words are enough.
// A card's own `pictures` (the labelled diagrams) win over these.
import { REBUILD_PICS } from './rebuild-pictures';
import { SHOW_PICS, ShowPic } from './show-me';

const STEP_PICS: Record<string, (ShowPic | null)[]> = {
  bleeding: ['pressA', 'pressB', 'pressMore', null, 'layWarm'],
  cpr: ['cprShout', 'layFlat', null, 'pushB', 'pushA', 'breathA', null],
  choking: [null, 'slapB', 'thrustA', null, 'pushB'],
  burn: ['burnCoolB', 'burnRings', 'burnCover', 'sipB'],
  'broken-bone': ['boneStill', 'boneSplint', 'boneSling', 'boneCold', 'legsUp'],
  heat: ['heatShade', null, 'heatCoolA', 'heatCloths', 'sipWater'],
  cold: ['coldInsideA', 'coldDry', 'coldWrap', 'coldShare', 'warmDrinkA'],
  'snake-bite': [
    'snakeAway',
    'snakeStill',
    'burnRings',
    'boneSplint',
    'snakeCover',
    'snakeMark',
    'snakeCarry',
  ],
  seizure: [
    'seizureShakeA',
    'seizureClear',
    'seizureTurn',
    'seizurePillow',
    null,
    'seizureTime',
    null,
    'seizureStay',
  ],
  dehydration: ['orsStirB', null, 'sipWater', 'orsWait', 'orsPee', null, null, 'orsFresh'],
  wound: [
    'pressA',
    'washHandsB',
    'woundRinseB',
    'woundTweezers',
    'woundOintment',
    'woundCover',
    'woundCheck',
  ],
  allergy: [
    'allergyPenA',
    'allergyStinger',
    'allergySit',
    'legsUp',
    null,
    'allergyPill',
    'allergySecond',
  ],
  water: ['waterFilter', 'waterBoilB', 'waterBleach', 'waterWait', 'waterStore'],
  lost: ['lostStop', 'lostWarm', 'lostSignalB', 'lostThreeC', 'sipWater'],
  fire: ['fireSpot', 'firePiles', 'fireSnapB', 'fireTent', 'fireLightB', 'fireFeedB'],
  shelter: [
    'shelterEarly',
    'shelterSpot',
    null,
    'shelterFrame',
    'shelterDone',
    'shelterBed',
    'shelterCoverB',
  ],
  'find-water': [
    'saveHeater',
    'findwTarpB',
    'findwDownhill',
    'findwFlow',
    'findwDigB',
    'findwDewB',
    'waterBoilB',
  ],
  signal: [
    'lostThreeC',
    'signalHighB',
    'signalMirrorB',
    'signalSmokeB',
    'signalSos',
    'signalCloth',
  ],
  warm: ['warmLayers', 'warmCover', 'coldDry', 'warmRoom', 'warmFloor', 'coldShare', 'warmDrinkA'],
  birth: [
    null,
    'birthKit',
    'birthPos',
    null,
    'birthGentle',
    null,
    'birthCatch',
    'birthDryB',
    'birthSkin',
    'birthCord',
    'birthWait',
    'birthRubB',
  ],
  power: ['powerLight', 'powerFridge', 'powerUnplug', 'powerPhone', null],
  light: ['powerLight', 'lightCeiling', null, 'lightOil', 'lightLampB'],
  cook: ['cookOutside', 'cookMatch', 'cookBricksB', 'cookLid', 'cookSoak', 'waterBoilB'],
  toilet: ['toiletFlushB', 'toiletBags', 'toiletCoverB', 'toiletTie', 'washHandsB'],
  'food-cold': ['foodShut', 'powerFridge', 'foodFreezer', 'foodCooler', 'foodCookB'],
  cool: ['sipWater', 'heatCloths', 'coolCurtain', 'coolLow', 'coolNight', 'heatShade'],
  phone: ['powerPhone', 'phoneAirplane', 'phonePaper', 'phoneTemp', 'phoneCar'],
  'store-water': ['saveFillB', 'saveTub', 'saveGallon', 'saveHeater', 'saveRainB'],
  latrine: [
    'latSpot',
    null,
    'latDig',
    'latBoards',
    'latScreen',
    'toiletCoverB',
    'latLid',
    'washHandsB',
  ],
  ration: ['ratCount', null, 'ratDivide', 'ratOrder', null, 'ratServe', 'ratRecount'],
  sick: ['sickApart', 'sickOne', 'washHandsB', 'sipA', 'sickCool', null, 'sickOwn', 'sickLog'],
  garden: [
    'garSun',
    'garBed',
    'garDigA',
    'garCompost',
    'garCrops',
    'garSeed',
    'garWaterB',
    'garMulch',
  ],
  tooth: ['toothRinse', 'toothClean', null, 'toothCold', null, 'toothWax', null],
  soap: [
    'soapAsh',
    'soapDripA',
    'soapDripB',
    'soapEgg',
    null,
    'soapPot',
    'soapStirB',
    null,
    'soapBars',
    'soapCure',
  ],
  'keep-food': [
    'keepSlice',
    'keepRack',
    'keepDone',
    'keepMeat',
    'keepHangA',
    'keepBend',
    null,
    'keepStore',
  ],
  firewood: ['fwDead', 'fwCord', 'fwLength', 'fwSplitB', 'fwStack', 'fwCover', 'fwDry', 'fwInside'],
  watch: [
    'watchRules',
    null,
    'watchMeet',
    'watchRota',
    'watchTwo',
    'watchDark',
    'watchSignalA',
    'watchWake',
    'watchHand',
  ],
  forage: ['forSure', null, 'forDandelion', 'forCattail', 'forAcorn', 'forPine', null, 'forSmall'],
  trap: ['trapFish', 'trapBottle', 'trapLines', 'trapWeir', 'trapSnare', 'trapCheck', 'trapCook'],
  chickens: ['chkCoop', 'chkPerch', 'chkWater', 'chkScratchB', null, 'chkShut', 'chkEggs', null],
  mend: [
    null,
    'mendThread',
    'mendTearB',
    'mendPatch',
    'mendBoot',
    'mendCoins',
    'mendKnifeB',
    null,
    'mendOil',
  ],
  'find-way': [
    'wayTell',
    'waySun',
    'wayStick1',
    'wayStick2',
    'wayNorth',
    'wayStar',
    'wayMark',
    'wayLines',
  ],
  death: [null, 'deathBye', 'deathNote', 'deathWrap', 'deathSpot', 'deathGrave', null, 'deathMark'],
};

/** The picture for step i of a card, if it has one. */
// Extra pictures for steps that had none, one per file assets/show/ai/step-<card>-<step>.webp.
const EXTRA_PICS: Record<string, Record<number, number>> = {
  'allergy': {
    4: require('../../assets/show/ai/step-allergy-4.webp'),
  },
  'birth': {
    0: require('../../assets/show/ai/step-birth-0.webp'),
    3: require('../../assets/show/ai/step-birth-3.webp'),
  },
  'chickens': {
    4: require('../../assets/show/ai/step-chickens-4.webp'),
    7: require('../../assets/show/ai/step-chickens-7.webp'),
  },
  'choking': {
    0: require('../../assets/show/ai/step-choking-0.webp'),
  },
  'cpr': {
    6: require('../../assets/show/ai/step-cpr-6.webp'),
  },
  'dehydration': {
    1: require('../../assets/show/ai/step-dehydration-1.webp'),
    5: require('../../assets/show/ai/step-dehydration-5.webp'),
    6: require('../../assets/show/ai/step-dehydration-6.webp'),
  },
  'forage': {
    1: require('../../assets/show/ai/step-forage-1.webp'),
    6: require('../../assets/show/ai/step-forage-6.webp'),
  },
  'heat': {
    1: require('../../assets/show/ai/step-heat-1.webp'),
  },
  'keep-food': {
    6: require('../../assets/show/ai/step-keep-food-6.webp'),
  },
  'latrine': {
    1: require('../../assets/show/ai/step-latrine-1.webp'),
  },
  'light': {
    2: require('../../assets/show/ai/step-light-2.webp'),
  },
  'mend': {
    0: require('../../assets/show/ai/step-mend-0.webp'),
    7: require('../../assets/show/ai/step-mend-7.webp'),
  },
  'power': {
    4: require('../../assets/show/ai/step-power-4.webp'),
  },
  'ration': {
    1: require('../../assets/show/ai/step-ration-1.webp'),
    4: require('../../assets/show/ai/step-ration-4.webp'),
  },
  'seizure': {
    4: require('../../assets/show/ai/step-seizure-4.webp'),
    6: require('../../assets/show/ai/step-seizure-6.webp'),
  },
  'shelter': {
    2: require('../../assets/show/ai/step-shelter-2.webp'),
  },
  'sick': {
    5: require('../../assets/show/ai/step-sick-5.webp'),
  },
  'soap': {
    4: require('../../assets/show/ai/step-soap-4.webp'),
    7: require('../../assets/show/ai/step-soap-7.webp'),
  },
  'tooth': {
    2: require('../../assets/show/ai/step-tooth-2.webp'),
    4: require('../../assets/show/ai/step-tooth-4.webp'),
    6: require('../../assets/show/ai/step-tooth-6.webp'),
  },
  'watch': {
    1: require('../../assets/show/ai/step-watch-1.webp'),
  },
};

export function stepPicture(cardId: string, i: number): number | undefined {
  const key = STEP_PICS[cardId]?.[i];
  if (key) return SHOW_PICS[key];
  return EXTRA_PICS[cardId]?.[i] ?? REBUILD_PICS[cardId]?.[i];
}

export const STEP_PICTURE_CARDS = Object.keys(STEP_PICS);
