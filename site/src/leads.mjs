// The top picture and share image for pages whose own first picture would come from another guide
// (a radio guide's car on the cyberattack page, for example).
// address: { pic: file in src/lead, alt, share: the words on the share image }.
// After changing one, run: node make-share.mjs && npm run build
export const LEADS = {
  '/grid-down/how-to-prepare-for-a-cyberattack/': { pic: 'cyberattack.webp', alt: 'A laptop showing a warning sign, next to a radio, a flashlight, cash and water', share: 'Cyberattack survival guide' },
  '/grid-down/what-to-do-if-the-internet-goes-down/': { pic: 'no-internet.webp', alt: 'A Wi-Fi router and a phone with no internet connection', share: 'What to do if the internet goes down' },
  '/grid-down/what-to-do-when-cell-service-is-down/': { pic: 'no-cell.webp', alt: 'A person trying to make a call, with a cell tower far behind them', share: 'What to do when cell service is down' },
  '/grid-down/what-to-do-if-banks-and-atms-go-down/': { pic: 'no-cards.webp', alt: 'A person holding a bank card at a cash machine that is not working', share: 'What to do if banks and ATMs go down' },
  '/grid-down/what-to-do-if-the-power-grid-goes-down/': { pic: 'grid-down.webp', alt: 'A person lighting a dark room with a flashlight and a lantern', share: 'What to do if the power grid goes down' },
  '/grid-down/checklist/': { pic: 'checklist.webp', alt: 'A person ticking off food, water, medicine and cash on a clipboard', share: 'Grid-down checklist' },
  '/prep/mre-guide/': { pic: 'mre.webp', alt: 'An MRE opened on a table: stew, crackers, a cookie and a warm heater pouch', share: 'The MRE guide for beginners' },
  '/prep/best-mres/': { pic: 'mre.webp', alt: 'An MRE opened on a table: stew, crackers, a cookie and a warm heater pouch', share: 'Best MREs, compared' },
  '/prep/mre-shelf-life/': { pic: 'mre-storage.webp', alt: 'Boxes of MREs on a shelf next to a thermometer showing a cool room', share: 'How long do MREs last?' },
  '/prep/best-home-generators/': { pic: 'generators.webp', alt: 'A small inverter generator, a larger portable generator and a battery power station', share: 'Best home generators, compared' },
  '/prep/what-size-generator-do-i-need/': { pic: 'generator-size.webp', alt: 'A person listing what they need to power: a fridge, a lamp and a phone', share: 'What size generator do I need?' },
  '/prep/generator-for-power-outage/': { pic: 'generator-safe.webp', alt: 'A generator running outside, far away from the house', share: 'Using a generator in a power outage' },
  '/prep/bug-out-bag-list/': { pic: 'bug-out.webp', alt: 'A family with backpacks walking from their house to their car', share: 'Bug out bag list' },
  '/prep/emergency-preparedness-checklist/': { pic: 'kit.webp', alt: 'A hand-crank radio, a flashlight, batteries and a power bank on a table', share: 'Emergency preparedness checklist' },
  '/prep/power-outage-checklist/': { pic: 'grid-down.webp', alt: 'A person lighting a dark room with a flashlight and a lantern', share: 'Power outage checklist' },
  '/prep/winter-storm-checklist/': { pic: 'winter.webp', alt: 'A car in deep snow with a person inside wrapped in a blanket and a bright cloth on the antenna', share: 'Winter storm checklist' },
  '/prep/hurricane-kit-checklist/': { pic: 'hurricane.webp', alt: 'A family sitting together in an inside room while a storm blows outside', share: 'Hurricane kit checklist' },
  '/prep/prepper-checklist/': { pic: 'supplies.webp', alt: 'A person putting a water jug on a shelf stocked with water and food', share: 'Prepper checklist' },
};
