// Where the built-in cards get their advice from.
//
// Every card, situation and disaster page shows its sources with links, and
// More > Sources lists them all. Apple requires this for any app with health
// or medical information (App Review guideline 1.4.1), and people deserve to
// be able to check what they are told.
//
// When a card's advice changes, update its sources here too.

export type Source = {
  /** Who publishes it. */
  by: string;
  /** The page, book or manual. */
  title: string;
  url: string;
};

const S = {
  redcrossFirstAid: {
    by: 'American Red Cross',
    title: 'First aid steps',
    url: 'https://www.redcross.org/take-a-class/first-aid/performing-first-aid/first-aid-steps',
  },
  redcrossPrepare: {
    by: 'American Red Cross',
    title: 'How to prepare for emergencies',
    url: 'https://www.redcross.org/get-help/how-to-prepare-for-emergencies.html',
  },
  clevelandTourniquet: {
    by: 'Cleveland Clinic',
    title: 'Tourniquets',
    url: 'https://my.clevelandclinic.org/health/treatments/tourniquet',
  },
  stopTheBleed: {
    by: 'American College of Surgeons',
    title: 'Stop the Bleed',
    url: 'https://www.stopthebleed.org/',
  },
  ahaGuidelines2025: {
    by: 'American Heart Association',
    title: '2025 CPR and choking guidelines: what changed',
    url: 'https://newsroom.heart.org/news/updated-cpr-guidelines-tackle-choking-response-opioid-related-emergencies-and-a-revised-chain-of-survival',
  },
  ahaCpr: {
    by: 'American Heart Association',
    title: 'What is CPR',
    url: 'https://cpr.heart.org/en/resources/what-is-cpr',
  },
  whoBasicCare: {
    by: 'World Health Organization and Red Cross (ICRC)',
    title: 'Basic emergency care: approach to the acutely ill and injured',
    url: 'https://www.who.int/publications/i/item/9789241513081',
  },
  armyFirstAid: {
    by: 'US Army',
    title: 'First Aid (TC 4-02.1)',
    url: 'https://armypubs.army.mil/',
  },
  armySurvival: {
    by: 'US Army',
    title: 'Survival (FM 3-05.70)',
    url: 'https://armypubs.army.mil/',
  },
  hesperianDoctor: {
    by: 'Hesperian Health Guides',
    title: 'Where There Is No Doctor',
    url: 'https://en.hesperian.org/hhg/Where_There_Is_No_Doctor_Series',
  },
  hesperianDentist: {
    by: 'Hesperian Health Guides',
    title: 'Where There Is No Dentist',
    url: 'https://en.hesperian.org/hhg/Where_There_Is_No_Dentist',
  },
  hesperianMidwives: {
    by: 'Hesperian Health Guides',
    title: 'A Book for Midwives',
    url: 'https://en.hesperian.org/hhg/A_Book_for_Midwives',
  },
  medFirstAid: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'First aid',
    url: 'https://medlineplus.gov/firstaid.html',
  },
  medBleeding: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Bleeding',
    url: 'https://medlineplus.gov/bleeding.html',
  },
  medCpr: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'CPR',
    url: 'https://medlineplus.gov/cpr.html',
  },
  medChoking: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Choking',
    url: 'https://medlineplus.gov/choking.html',
  },
  medBurns: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Burns',
    url: 'https://medlineplus.gov/burns.html',
  },
  medFractures: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Fractures',
    url: 'https://medlineplus.gov/fractures.html',
  },
  medHeat: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Heat illness',
    url: 'https://medlineplus.gov/heatillness.html',
  },
  medHypothermia: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Hypothermia',
    url: 'https://medlineplus.gov/hypothermia.html',
  },
  medBites: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Animal bites',
    url: 'https://medlineplus.gov/animalbites.html',
  },
  medSeizures: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Seizures',
    url: 'https://medlineplus.gov/seizures.html',
  },
  medDehydration: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Dehydration',
    url: 'https://medlineplus.gov/dehydration.html',
  },
  medWounds: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Wounds and injuries',
    url: 'https://medlineplus.gov/woundsandinjuries.html',
  },
  medAnaphylaxis: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Anaphylaxis',
    url: 'https://medlineplus.gov/anaphylaxis.html',
  },
  medTeeth: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Tooth disorders',
    url: 'https://medlineplus.gov/toothdisorders.html',
  },
  medChildbirth: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Childbirth',
    url: 'https://medlineplus.gov/childbirth.html',
  },
  medHerbal: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Herbal medicine',
    url: 'https://medlineplus.gov/herbalmedicine.html',
  },
  cdcHeat: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Heat and your health',
    url: 'https://www.cdc.gov/heat-health/about/index.html',
  },
  cdcWinter: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Winter weather: staying safe and warm',
    url: 'https://www.cdc.gov/winter-weather/',
  },
  cdcWater: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Making water safe in an emergency',
    url: 'https://www.cdc.gov/water-emergency/',
  },
  cdcSnakes: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Venomous snakes',
    url: 'https://www.cdc.gov/niosh/outdoor-workers/about/venomous-snakes.html',
  },
  cdcSeizures: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'First aid for seizures',
    url: 'https://www.cdc.gov/epilepsy/first-aid-for-seizures/',
  },
  cdcFood: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Food safety',
    url: 'https://www.cdc.gov/food-safety/',
  },
  cdcCarbonMonoxide: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Carbon monoxide poisoning',
    url: 'https://www.cdc.gov/carbon-monoxide/',
  },
  cdcHands: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Clean hands',
    url: 'https://www.cdc.gov/clean-hands/',
  },
  cdcDisasters: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Natural disasters and severe weather',
    url: 'https://www.cdc.gov/natural-disasters/',
  },
  epaWater: {
    by: 'US Environmental Protection Agency (EPA)',
    title: 'Emergency disinfection of drinking water',
    url: 'https://www.epa.gov/ground-water-and-drinking-water/emergency-disinfection-drinking-water',
  },
  readyKit: {
    by: 'Ready.gov (FEMA)',
    title: 'Build a kit',
    url: 'https://www.ready.gov/kit',
  },
  readyPower: {
    by: 'Ready.gov (FEMA)',
    title: 'Power outages',
    url: 'https://www.ready.gov/power-outages',
  },
  readyWater: {
    by: 'Ready.gov (FEMA)',
    title: 'Water',
    url: 'https://www.ready.gov/water',
  },
  readyFood: {
    by: 'Ready.gov (FEMA)',
    title: 'Food',
    url: 'https://www.ready.gov/food',
  },
  readyFire: {
    by: 'Ready.gov (FEMA)',
    title: 'Home fires',
    url: 'https://www.ready.gov/home-fires',
  },
  readyShelter: {
    by: 'Ready.gov (FEMA)',
    title: 'Shelter',
    url: 'https://www.ready.gov/shelter',
  },
  readyEvacuation: {
    by: 'Ready.gov (FEMA)',
    title: 'Evacuation',
    url: 'https://www.ready.gov/evacuation',
  },
  readyHurricanes: {
    by: 'Ready.gov (FEMA)',
    title: 'Hurricanes',
    url: 'https://www.ready.gov/hurricanes',
  },
  readyTornadoes: {
    by: 'Ready.gov (FEMA)',
    title: 'Tornadoes',
    url: 'https://www.ready.gov/tornadoes',
  },
  readyEarthquakes: {
    by: 'Ready.gov (FEMA)',
    title: 'Earthquakes',
    url: 'https://www.ready.gov/earthquakes',
  },
  readyWildfires: {
    by: 'Ready.gov (FEMA)',
    title: 'Wildfires',
    url: 'https://www.ready.gov/wildfires',
  },
  usfaSmoke: {
    by: 'US Fire Administration (FEMA)',
    title: 'The dangers of smoke',
    url: 'https://www.usfa.fema.gov/stories/the-dangers-of-smoke/',
  },
  usfaApartment: {
    by: 'US Fire Administration (FEMA)',
    title: 'Apartment fire safety',
    url: 'https://www.usfa.fema.gov/downloads/fief/apartment_fire_safety.pdf',
  },
  usfaCookingFire: {
    by: 'US Fire Administration (FEMA)',
    title: 'Cooking fire safety',
    url: 'https://www.usfa.fema.gov/downloads/fief/handouts/fief_cooking_safety_flyer.pdf',
  },
  usfaAfterFire: {
    by: 'US Fire Administration (FEMA)',
    title: 'After the fire',
    url: 'https://www.usfa.fema.gov/downloads/pdf/publications/fa_46.pdf',
  },
  glosCutOff: {
    by: 'Gloucestershire Fire and Rescue, UK',
    title: 'If you are cut off by fire',
    url: 'https://www.gloucestershire.gov.uk/glosfire/your-safety/stay-safe-from-fire/if-you-are-cut-off-by-fire',
  },
  clevelandSmoke: {
    by: 'Cleveland Clinic',
    title: 'Smoke inhalation',
    url: 'https://my.clevelandclinic.org/health/diseases/smoke-inhalation',
  },
  mnFireFood: {
    by: 'Minnesota Department of Health',
    title: 'Food safety after a fire',
    url: 'https://www.health.state.mn.us/people/foodsafety/emergency/fire.html',
  },
  edmontonExtinguisher: {
    by: 'City of Edmonton Fire Rescue, Canada',
    title: 'Portable fire extinguishers',
    url: 'https://www.edmonton.ca/residential_neighbourhoods/fire_safety/portable-fire-extinguishers',
  },
  kidsCarsWater: {
    by: 'Kids and Car Safety',
    title: 'Surviving vehicle submersion in 60 seconds',
    url: 'https://www.kidsandcars.org/vehicle-submersion/safety-tips',
  },
  giesbrechtSinking: {
    by: 'Gordon Giesbrecht, University of Manitoba',
    title: 'How to get out of a sinking vehicle (Annals of Emergency Dispatch & Response, 2016)',
    url: 'https://www.jgllaw.com/wp-content/uploads/2025/08/AEDR-2016-v4.1-Giesbrecht-Sinking-Vehicle-1.pdf',
  },
  aaaEscapeTools: {
    by: 'AAA',
    title: 'Vehicle escape tools',
    url: 'https://newsroom.aaa.com/auto/vehicle-escape-tools/',
  },
  mpiWater: {
    by: 'Manitoba Public Insurance, Canada',
    title: 'Driver’s handbook: vehicle in water',
    url: 'https://apps.mpi.mb.ca/comms/drivershandbook/vehicle-water.html',
  },
  readyFloods: {
    by: 'Ready.gov (FEMA)',
    title: 'Floods',
    url: 'https://www.ready.gov/floods',
  },
  readyWinter: {
    by: 'Ready.gov (FEMA)',
    title: 'Winter weather',
    url: 'https://www.ready.gov/winter-weather',
  },
  readyHeat: {
    by: 'Ready.gov (FEMA)',
    title: 'Extreme heat',
    url: 'https://www.ready.gov/heat',
  },
  nwsCold: {
    by: 'US National Weather Service',
    title: 'Cold weather safety',
    url: 'https://www.weather.gov/safety/cold',
  },
  nwsHeat: {
    by: 'US National Weather Service',
    title: 'Heat safety',
    url: 'https://www.weather.gov/safety/heat',
  },
  forestLost: {
    by: 'US Forest Service',
    title: 'If you get lost',
    url: 'https://www.fs.usda.gov/visit/know-before-you-go/if-you-get-lost',
  },
  usdaFoodSafety: {
    by: 'US Department of Agriculture (USDA)',
    title: 'Food safety',
    url: 'https://www.fsis.usda.gov/food-safety',
  },
  homeFoodPreservation: {
    by: 'National Center for Home Food Preservation',
    title: 'How to preserve food at home',
    url: 'https://nchfp.uga.edu/',
  },
  usda: {
    by: 'US Department of Agriculture (USDA)',
    title: 'Farming, gardening and livestock guides',
    url: 'https://www.usda.gov/',
  },
  fao: {
    by: 'Food and Agriculture Organization of the United Nations (FAO)',
    title: 'Small-scale farming and food guides',
    url: 'https://www.fao.org/',
  },
  cpscGenerators: {
    by: 'US Consumer Product Safety Commission (CPSC)',
    title: 'Portable generators: what to know',
    url: 'https://www.cpsc.gov/Safety-Education/Safety-Guides/Carbon-Monoxide-Home/Generators-and-Engine-Driven-Tools',
  },
  nhtsaTires: {
    by: 'National Highway Traffic Safety Administration (NHTSA)',
    title: 'Tires: age, tread and pressure',
    url: 'https://www.nhtsa.gov/vehicle-safety/tires',
  },
  aaaJump: {
    by: 'AAA',
    title: 'How to jump a battery',
    url: 'https://www.aaa.com/autorepair/articles/how-to-jump-a-battery-and-get-yourself-back-on-the-road',
  },
  aaaTire: {
    by: 'AAA',
    title: 'How to change a tire',
    url: 'https://www.aaa.com/autorepair/articles/how-to-change-a-tire-in-11-easy-steps',
  },
  geicoOverheat: {
    by: 'GEICO',
    title: 'What to do if your car overheats',
    url: 'https://www.geico.com/living/what-to-do-if-your-car-overheats/',
  },
  armyRecovery: {
    by: 'US Army and US Marine Corps',
    title: 'Battle Damage Assessment, Repair and Recovery, ATP 4-31',
    url: 'https://www.marines.mil/Portals/1/Publications/MCRP%203-40E.1%20(SECURED).pdf',
  },
  forestDriver: {
    by: 'USDA Forest Service',
    title: 'Driver-Operator Guide',
    url: 'https://www.fs.usda.gov/t-d/pubs/htmlpubs/htm07713801/page02.htm',
  },
  albertaFuel: {
    by: 'Alberta Agriculture',
    title: 'Farm fuel storage and handling',
    url: 'https://www1.agric.gov.ab.ca/$Department/deptdocs.nsf/all/agdex12374',
  },
  wikibooksBicycles: {
    by: 'Wikibooks',
    title: 'Bicycles: maintenance and repair',
    url: 'https://en.wikibooks.org/wiki/Bicycles',
  },
  esfiLines: {
    by: 'Electrical Safety Foundation (ESFI)',
    title: 'Power line safety',
    url: 'https://www.esfi.org/power-lines-safety-tips/',
  },
  navyElectricity: {
    by: 'US Navy',
    title: 'Navy Electricity and Electronics Training Series',
    url: 'https://archive.org/details/NEETSModules',
  },
  kuphaldt: {
    by: 'Tony R. Kuphaldt',
    title: 'Lessons in Electric Circuits',
    url: 'https://ibiblio.org/kuphaldt/electricCircuits/index.htm',
  },
  fireBatteries: {
    by: 'Fire and Rescue NSW',
    title: 'What to do if a battery is smoking or on fire',
    url: 'https://www.fire.nsw.gov.au/batteries/what-to-do',
  },
  fccFrs: {
    by: 'Federal Communications Commission (FCC)',
    title: 'Family Radio Service (FRS)',
    url: 'https://www.fcc.gov/general/family-radio-service-frs',
  },
  nwsRadio: {
    by: 'National Weather Service (NOAA)',
    title: 'NOAA Weather Radio',
    url: 'https://www.weather.gov/nwr/',
  },
  // The 11 guides added after the December 2026 audit (read 2026-12-21)
  medHeadInjury: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Head injury: first aid',
    url: 'https://medlineplus.gov/ency/article/000028.htm',
  },
  cdcConcussion: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Signs and symptoms of concussion',
    url: 'https://www.cdc.gov/heads-up/signs-symptoms/',
  },
  cdcAfterConcussion: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'What to do after a mild brain injury or concussion',
    url: 'https://www.cdc.gov/traumatic-brain-injury/response',
  },
  mayoHead: {
    by: 'Mayo Clinic',
    title: 'Head trauma: first aid',
    url: 'https://www.mayoclinic.org/health/first-aid-head-trauma/FA00008',
  },
  medHeartAttack: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Heart attack first aid',
    url: 'https://medlineplus.gov/ency/article/000063.htm',
  },
  redcrossHeartAttack: {
    by: 'American Red Cross',
    title: 'Heart attack: signs and first aid',
    url: 'https://www.redcross.org/take-a-class/resources/learn-first-aid/heart-attack',
  },
  mayoHeartAttack: {
    by: 'Mayo Clinic',
    title: 'Heart attack: first aid',
    url: 'https://www.mayoclinic.org/first-aid/first-aid-heart-attack/basics/art-20056679',
  },
  sjaHeartAttack: {
    by: 'St John Ambulance',
    title: 'Heart attack: first aid advice',
    url: 'https://www.sja.org.uk/first-aid-advice/heart-attack/',
  },
  cdcHeartAttack: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Heart attack symptoms, risk and recovery',
    url: 'https://www.cdc.gov/heart-disease/about/heart-attack.html',
  },
  dailymedNitro: {
    by: 'DailyMed, US National Library of Medicine',
    title: 'Nitroglycerin tablets: label',
    url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=84739085-81df-4a43-8456-c9edfbf971e9',
  },
  medAorta: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Aortic dissection (a tear in the big blood vessel)',
    url: 'https://medlineplus.gov/ency/article/000181.htm',
  },
  harvardAspirin: {
    by: 'Harvard Health Publishing',
    title: 'Should I take an aspirin if I think I’m having a heart attack?',
    url: 'https://www.health.harvard.edu/heart-health/should-i-take-an-aspirin-if-i-think-im-having-a-heart-attack',
  },
  medAspirin: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Aspirin and heart disease',
    url: 'https://medlineplus.gov/ency/patientinstructions/000092.htm',
  },
  medHeartHome: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Heart attack: going home',
    url: 'https://medlineplus.gov/ency/patientinstructions/000090.htm',
  },
  cochraneBedRest: {
    by: 'Cochrane',
    title: 'Bed rest after a heart attack',
    url: 'https://www.cochrane.org/evidence/CD003836_bed-rest-acute-uncomplicated-myocardial-infarction',
  },
  cdcStroke: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Signs and symptoms of stroke',
    url: 'https://www.cdc.gov/stroke/signs-symptoms',
  },
  redcrossStroke: {
    by: 'American Red Cross',
    title: 'Stroke: signs and first aid',
    url: 'https://www.redcross.org/take-a-class/resources/learn-first-aid/stroke',
  },
  mgbStroke: {
    by: 'Mass General Brigham',
    title: 'What to do in a stroke emergency',
    url: 'https://www.massgeneralbrigham.org/en/health-wellness/what-to-do-in-a-stroke-emergency',
  },
  poisonFirstAid: {
    by: 'National Capital Poison Center',
    title: 'First aid for poisonings: act fast',
    url: 'https://www.poison.org/first-aid-for-poisonings-act-fast',
  },
  poisonBattery: {
    by: 'National Capital Poison Center',
    title: 'Button battery guideline',
    url: 'https://www.poison.org/battery/guideline',
  },
  medPoison: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Poisoning first aid',
    url: 'https://medlineplus.gov/ency/article/007579.htm',
  },
  mayoPoison: {
    by: 'Mayo Clinic',
    title: 'Poisoning: first aid',
    url: 'https://www.mayoclinic.org/first-aid/first-aid-poisoning/basics/art-20056657',
  },
  poisonGasoline: {
    by: 'National Capital Poison Center',
    title: 'Siphoning gasoline',
    url: 'https://www.poison.org/articles/siphoning-gasoline',
  },
  cdcOverdose: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'How to respond to an overdose',
    url: 'https://www.cdc.gov/stop-overdose/response/index.html',
  },
  cdcRabies: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Rabies prevention and control',
    url: 'https://www.cdc.gov/rabies/prevention/index.html',
  },
  clevelandBabyWater: {
    by: 'Cleveland Clinic',
    title: 'When can babies have water?',
    url: 'https://health.clevelandclinic.org/when-can-babies-have-water',
  },
  oshaTrench: {
    by: 'Occupational Safety and Health Administration (OSHA)',
    title: 'Trenching and excavation safety',
    url: 'https://www.osha.gov/sites/default/files/publications/trench_excavation_fs.pdf',
  },
  illinoisBeans: {
    by: 'University of Illinois Extension',
    title: 'Kidney beans and slow cookers',
    url: 'https://extension.illinois.edu/blogs/live-well-eat-well/2024-02-29-kidney-beans-and-slow-cookers',
  },
  usdaJerky: {
    by: 'US Department of Agriculture (USDA)',
    title: 'Jerky and food safety',
    url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/meat-fish/jerky',
  },
  fdaRawMilk: {
    by: 'US Food and Drug Administration (FDA)',
    title: 'The dangers of raw milk',
    url: 'https://www.fda.gov/food/buy-store-serve-safe-food/dangers-raw-milk-unpasteurized-milk-can-pose-serious-health-risk',
  },
  medEye: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Eye emergencies',
    url: 'https://medlineplus.gov/ency/article/000054.htm',
  },
  nhsAsthma: {
    by: 'National Health Service (NHS), UK',
    title: 'Asthma attack',
    url: 'https://www.nhs.uk/conditions/asthma/asthma-attack',
  },
  sjaAsthma: {
    by: 'St John Ambulance, UK',
    title: 'Asthma attack',
    url: 'https://www.sja.org.uk/first-aid-advice/asthma-attack/',
  },
  ahaFirstAid2024: {
    by: 'American Heart Association and American Red Cross',
    title: '2024 first aid guidelines',
    url: 'https://cpr.heart.org/en/resuscitation-science/2024-first-aid-guidelines',
  },
  cdcLowSugar: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Treatment of low blood sugar',
    url: 'https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html',
  },
  nhsLowSugar: {
    by: 'National Health Service (NHS), UK',
    title: 'Low blood sugar',
    url: 'https://www.nhs.uk/conditions/low-blood-sugar-hypoglycaemia/',
  },
  medCarbonMonoxide: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Carbon monoxide poisoning',
    url: 'https://medlineplus.gov/ency/article/002804.htm',
  },
  mayoCarbonMonoxide: {
    by: 'Mayo Clinic',
    title: 'Carbon monoxide poisoning',
    url: 'https://www.mayoclinic.org/health/carbon-monoxide/DS00648',
  },
  fdaInsulin: {
    by: 'US Food and Drug Administration (FDA)',
    title: 'Insulin storage in an emergency',
    url: 'https://www.fda.gov/drugs/emergency-preparedness-drugs/information-regarding-insulin-storage-and-switching-between-products-emergency',
  },
  cdcInsulin: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Managing insulin in an emergency',
    url: 'https://www.cdc.gov/diabetes/articles/managing-insulin-in-emergency.html',
  },
  medInsulin: {
    by: 'MedlinePlus, US National Library of Medicine',
    title: 'Insulin and syringes: storage and safety',
    url: 'https://medlineplus.gov/ency/patientinstructions/000962.htm',
  },
  lifeForAChild: {
    by: 'Life for a Child',
    title: 'Keeping insulin cool with clay pots',
    url: 'https://lifeforachild.org/2017/02/06/keeping-insulin-cool/',
  },
  phmsaGas: {
    by: 'US Department of Transportation (PHMSA)',
    title: 'Recognizing and responding to pipeline emergencies',
    url: 'https://primis.phmsa.dot.gov/stakeholder-comms/emergencyresponse',
  },
  cpucGas: {
    by: 'California Public Utilities Commission',
    title: 'How to recognize a gas leak',
    url: 'https://webproda.cpuc.ca.gov/regulatory-services/safety/gas-safety-and-reliability-branch/emergency-response',
  },
  socalGasShutOff: {
    by: 'SoCalGas',
    title: 'How to shut off natural gas',
    url: 'https://www.socalgas.com/safety/emergency-information/shut-off-natural-gas',
  },
  propaneSafety: {
    by: 'Propane Education and Research Council',
    title: 'Important propane safety information',
    url: 'https://propane.com/safety/important-propane-safety-information/',
  },
  esfiDowned: {
    by: 'Electrical Safety Foundation (ESFI)',
    title: 'Downed power lines',
    url: 'https://www.esfi.org/downed-power-line-electrical-safety-downed-and-dangerous/',
  },
  oshaDowned: {
    by: 'Occupational Safety and Health Administration (OSHA)',
    title: 'Working safely around downed electrical wires',
    url: 'https://www.osha.gov/sites/default/files/downed_electrical_wires.pdf',
  },
  hydroTrees: {
    by: 'Manitoba Hydro',
    title: 'After a storm: trees and branches on power lines',
    url: 'https://www.hydro.mb.ca/safety/storms/after/',
  },
  gridDowned: {
    by: 'National Grid',
    title: 'Downed power line safety',
    url: 'https://www.nationalgrid.com/us/ma/electric/home/safety-outages/electrical-safety/downed-power-line-safety',
  },
  cdcWells: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'How to disinfect wells after an emergency',
    url: 'https://www.cdc.gov/water-emergency/about/how-to-disinfect-wells-after-an-emergency.html',
  },
  // Big emergencies, babies and pets, storm clean-up (2026-12-14)
  readyRadiation: {
    by: 'Ready.gov (FEMA)',
    title: 'Radiation emergencies',
    url: 'https://www.ready.gov/radiation',
  },
  cdcGetInside: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Radiation emergencies: get inside',
    url: 'https://www.cdc.gov/radiation-emergencies/response/get-inside.html',
  },
  cdcSelfDecon: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'How to self-decontaminate after a radiation emergency',
    url: 'https://www.cdc.gov/radiation-emergencies/prevention/self-decontaminate.html',
  },
  cdcPotassiumIodide: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Potassium iodide (KI)',
    url: 'https://www.cdc.gov/radiation-emergencies/treatment/potassium-iodide.html',
  },
  ahaDrowning: {
    by: 'American Heart Association',
    title: 'CPR with rescue breaths after drowning (2024 guidance)',
    url: 'https://www.heart.org/en/news/2024/11/12/cpr-with-rescue-breaths-vital-to-resuscitation-after-drowning',
  },
  reachThrow: {
    by: 'Palm Beach County Drowning Prevention Coalition',
    title: 'Reach, throw, don’t go',
    url: 'https://discover.pbc.gov/drowningprevention/Pages/Reach-Throw-DontGo.aspx',
  },
  redcrossDrowningSigns: {
    by: 'Canadian Red Cross',
    title: 'What does drowning sound and look like?',
    url: 'https://www.redcross.ca/blog/2019/6/what-does-drowning-sound-and-look-like',
  },
  readyPandemic: {
    by: 'Ready.gov (FEMA)',
    title: 'Pandemic',
    url: 'https://www.ready.gov/pandemic',
  },
  smartravellerUnrest: {
    by: 'Australian Government (Smartraveller)',
    title: 'Demonstrations and civil unrest',
    url: 'https://www.smartraveller.gov.au/before-you-go/safety/demonstrations',
  },
  ucUnrest: {
    by: 'University of California Risk Services',
    title: 'Security advice: civil unrest',
    url: 'https://www.ucop.edu/risk-services-travel/_files/security-advice-civil-unrest.pdf',
  },
  cdcRiotControl: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Riot control agents (tear gas)',
    url: 'https://www.cdc.gov/chemical-emergencies/chemical-fact-sheets/riot-control-agents.html',
  },
  cdcFormulaEmergency: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Prepare and store powdered infant formula in an emergency',
    url: 'https://www.cdc.gov/infant-feeding-emergencies-toolkit/php/powdered-infant-formula.html',
  },
  cdcInfantFeedingEmergency: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Infant feeding in emergencies: special considerations',
    url: 'https://www.cdc.gov/infant-feeding-emergencies-toolkit/php/special-considerations.html',
  },
  cdcSafeSleep: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Helping babies sleep safely',
    url: 'https://www.cdc.gov/sudden-infant-death/sleep-safely/index.html',
  },
  aapPowerOut: {
    by: 'American Academy of Pediatrics (HealthyChildren.org)',
    title: 'Keeping kids warm and safe when the power goes out',
    url: 'https://www.healthychildren.org/English/tips-tools/ask-the-pediatrician/Pages/warm-when-the-power-goes-out.aspx',
  },
  aapColdWeather: {
    by: 'American Academy of Pediatrics (HealthyChildren.org)',
    title: 'Cold weather safety for children',
    url: 'https://www.healthychildren.org/English/safety-prevention/at-play/Pages/Cold-Weather-Safety.aspx',
  },
  cdcPets: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Pet safety in emergencies',
    url: 'https://www.cdc.gov/healthy-pets/emergency-preparedness/',
  },
  readyPets: {
    by: 'Ready.gov (FEMA)',
    title: 'Prepare your pets for disasters',
    url: 'https://www.ready.gov/pets',
  },
  vetEmergency: {
    by: 'Merck Veterinary Manual',
    title: 'Emergency care for dogs and cats',
    url: 'https://www.msdvetmanual.com/special-pet-topics/emergencies/emergency-care-for-dogs-and-cats',
  },
  vetHumanDrugs: {
    by: 'Merck Veterinary Manual',
    title: 'Poisoning from human over-the-counter drugs',
    url: 'https://www.msdvetmanual.com/special-pet-topics/poisoning/poisoning-from-human-over-the-counter-drugs',
  },
  cdcChainsaws: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Chain saw safety',
    url: 'https://www.cdc.gov/disasters/chainsaws.html',
  },
  oshaChainsaws: {
    by: 'Occupational Safety and Health Administration (OSHA)',
    title: 'Hurricane recovery: chain saw safety',
    url: 'https://www.osha.gov/OshDoc/data_Hurricane_Facts/chainsaws.pdf',
  },
  oshaRoofs: {
    by: 'Occupational Safety and Health Administration (OSHA)',
    title: 'Hurricane eTool: roof inspection and tarping',
    url: 'https://www.osha.gov/etools/hurricane/activity-sheets/building/roof-inspection',
  },
  oshaLadders: {
    by: 'South Carolina OSHA',
    title: 'Hurricane recovery: ladders',
    url: 'https://osha.llr.sc.gov/pdfs/emergency/Fact%20Sheet%20Hurricane%20Recovery%20-%20Ladders.pdf',
  },
  doeTarps: {
    by: 'US Department of Energy (Building America)',
    title: 'Flooded homes: installing roof, window and door tarps',
    url: 'https://basc.pnnl.gov/sites/default/files/video-transcripts/Flooded%20Homes_%20Installing%20Roof%2C%20Window%2C%20and%20Door%20Tarps.pdf',
  },
  cdcMold: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Mold clean-up guidelines',
    url: 'https://www.cdc.gov/mold-health/about/clean-up.html',
  },
  cdcCleanup: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Guidelines for cleaning safely after a disaster',
    url: 'https://www.cdc.gov/disasters/cleanup/facts.html',
  },
  cdcDamagedBuildings: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Staying safe around buildings damaged after a disaster',
    url: 'https://www.cdc.gov/natural-disasters/psa-toolkit/staying-safe-around-buildings-damaged-after-a-disaster.html',
  },
  // Camping with no signal
  npsTenEssentials: {
    by: 'National Park Service',
    title: 'The 10 essentials',
    url: 'https://www.nps.gov/articles/10essentials.htm',
  },
  npsTripPlan: {
    by: 'National Park Service',
    title: 'Trip planning guide and trip plan template',
    url: 'https://www.nps.gov/subjects/healthandsafety/trip-planning-guide.htm',
  },
  npsBears: {
    by: 'National Park Service',
    title: 'Staying safe around bears',
    url: 'https://www.nps.gov/subjects/bears/safety.htm',
  },
  npsLions: {
    by: 'National Park Service',
    title: 'Mountain lion safety',
    url: 'https://www.nps.gov/articles/mountain-lion-safety.htm',
  },
  npsStoringFood: {
    by: 'National Park Service',
    title: 'Storing food in bear country',
    url: 'https://www.nps.gov/subjects/bears/storingfood.htm',
  },
  npsFoodHang: {
    by: 'National Park Service',
    title: 'Food storage: hanging a bear bag (Shenandoah National Park)',
    url: 'https://www.nps.gov/shen/planyourvisit/food-storage.htm',
  },
  npsRiverCrossing: {
    by: 'National Park Service',
    title: 'Safe river crossings',
    url: 'https://www.nps.gov/articles/safe-river-crossings.htm',
  },
  npsSwiftWater: {
    by: 'National Park Service',
    title: 'Water safety: if you fall into swift water (Yosemite)',
    url: 'https://www.nps.gov/yose/planyourvisit/watersafety.htm',
  },
  nwsLightningOutdoors: {
    by: 'National Weather Service (NOAA)',
    title: 'Lightning safety outdoors and when camping',
    url: 'https://www.weather.gov/safety/lightning-outdoors',
  },
  cdcLightning: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Lightning safety and first aid',
    url: 'https://www.cdc.gov/lightning/safety/',
  },
  nwsFloodCamping: {
    by: 'National Weather Service (NOAA)',
    title: 'Flood safety when camping and hiking',
    url: 'https://www.weather.gov/rnk/outdoorsflooding',
  },
  fsHazardTrees: {
    by: 'US Forest Service',
    title: 'Hazard trees',
    url: 'https://www.fs.usda.gov/visit/know-before-you-go/hazard-trees',
  },
  lntCamp: {
    by: 'Leave No Trace',
    title: 'Principle 2: travel and camp on durable surfaces',
    url: 'https://lnt.org/why/7-principles/travel-camp-on-durable-surfaces/',
  },
  lntWaste: {
    by: 'Leave No Trace',
    title: 'Principle 3: dispose of waste properly',
    url: 'https://lnt.org/learn/principle-3',
  },
  cdcTickBite: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'What to do after a tick bite',
    url: 'https://www.cdc.gov/ticks/after-a-tick-bite/',
  },
  cdcTickPrevent: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Preventing tick bites',
    url: 'https://www.cdc.gov/ticks/prevention/',
  },
  cdcPoisonPlants: {
    by: 'Centers for Disease Control and Prevention (CDC / NIOSH)',
    title: 'Poisonous plants',
    url: 'https://www.cdc.gov/niosh/outdoor-workers/about/poisonous-plants.html',
  },
  aadBlisters: {
    by: 'American Academy of Dermatology',
    title: 'How to prevent and treat blisters',
    url: 'https://www.aad.org/public/skin-hair-nails/injured-skin/blisters',
  },
  readyCyber: {
    by: 'Ready.gov (FEMA)',
    title: 'Cybersecurity',
    url: 'https://www.ready.gov/cybersecurity',
  },
  readyMoney: {
    by: 'Ready.gov (FEMA)',
    title: 'Financial preparedness',
    url: 'https://www.ready.gov/financial-preparedness',
  },
  canadaDisruption: {
    by: 'Canadian Centre for Cyber Security',
    title: 'Digital disruption checklist',
    url: 'https://www.cyber.gc.ca/en/guidance/digital-disruption-checklist',
  },
  cisaFourWays: {
    by: 'Cybersecurity and Infrastructure Security Agency (CISA)',
    title: '4 easy ways to stay safe online',
    url: 'https://www.cisa.gov/sites/default/files/2024-09/Secure-Our-World-4-Easy-Ways-Stay-Safe-Online-Tip-Sheet.pdf',
  },
  cisaBackups: {
    by: 'Cybersecurity and Infrastructure Security Agency (CISA)',
    title: 'Protecting against ransomware',
    url: 'https://www.cisa.gov/news-events/news/protecting-against-ransomware',
  },
  ftcMoveMoney: {
    by: 'Federal Trade Commission (FTC)',
    title: 'Never move your money to “protect it.” That’s a scam',
    url: 'https://consumer.ftc.gov/consumer-alerts/2024/03/never-move-your-money-protect-it-thats-scam',
  },
  ftcFreeze: {
    by: 'Federal Trade Commission (FTC)',
    title: 'Credit freezes and fraud alerts',
    url: 'https://consumer.ftc.gov/articles/credit-freezes-and-fraud-alerts',
  },
  ftcSimSwap: {
    by: 'Federal Trade Commission (FTC)',
    title: 'SIM swap scams: how to protect yourself',
    url: 'https://consumer.ftc.gov/consumer-alerts/2019/10/sim-swap-scams-how-protect-yourself',
  },
  cfpbOutage: {
    by: 'Consumer Financial Protection Bureau (CFPB)',
    title: 'What if my bank has an outage and I can’t access my account?',
    url: 'https://www.consumerfinance.gov/ask-cfpb/what-happens-if-my-bank-or-credit-union-has-an-outage-and-i-cant-access-my-account-en-2143/',
  },
  cfpbRegE: {
    by: 'Consumer Financial Protection Bureau (CFPB)',
    title: 'Regulation E: what you can lose when money is taken without your OK',
    url: 'https://www.consumerfinance.gov/rules-policy/regulations/1005/6/',
  },
  cfpbMissing: {
    by: 'Consumer Financial Protection Bureau (CFPB)',
    title: 'How do I get my money back after money goes missing from my bank account?',
    url: 'https://www.consumerfinance.gov/ask-cfpb/how-do-i-get-my-money-back-after-i-discover-an-unauthorized-transaction-or-money-missing-from-my-bank-account-en-1017/',
  },
  cfpbWatch: {
    by: 'Consumer Financial Protection Bureau (CFPB)',
    title: 'Watch accounts closely when card data is hacked',
    url: 'https://www.consumerfinance.gov/consumer-tools/bank-accounts/watch-accounts-closely-when-card-data-is-hacked/',
  },
  ftcHacked: {
    by: 'Federal Trade Commission (FTC)',
    title: 'How to recover your hacked email or social media account',
    url: 'https://consumer.ftc.gov/articles/how-recover-your-hacked-email-or-social-media-account',
  },
  ftcScammed: {
    by: 'Federal Trade Commission (FTC)',
    title: 'What to do if you were scammed',
    url: 'https://consumer.ftc.gov/articles/what-do-if-you-were-scammed',
  },
  ftcRecovery: {
    by: 'Federal Trade Commission (FTC)',
    title: 'Refund and recovery scams',
    url: 'https://consumer.ftc.gov/articles/refund-and-recovery-scams',
  },
  fbiTakeover: {
    by: 'FBI Internet Crime Complaint Center (IC3)',
    title: 'Account takeover fraud',
    url: 'https://www.ic3.gov/PSA/2025/PSA251125',
  },
  irsPin: {
    by: 'Internal Revenue Service (IRS)',
    title: 'Get an identity protection PIN',
    url: 'https://www.irs.gov/identity-theft-fraud-scams/get-an-identity-protection-pin',
  },
  swedenCash: {
    by: 'Swedish Civil Defence and Resilience Agency',
    title: 'Payments and cash in times of crisis',
    url: 'https://www.mcf.se/en/advice-for-individuals/home-preparedness--prepping-for-at-least-a-week/payments-and-cash-in-times-of-crisis/',
  },
  techcrunchAi: {
    by: 'TechCrunch',
    title: 'Banks say customers using AI agents are on their own',
    url: 'https://techcrunch.com/2026/11/18/more-banks-says-customers-using-ai-agents-are-on-their-own-even-if-they-get-hacked/',
  },
  fdicCover: {
    by: 'Federal Deposit Insurance Corporation (FDIC)',
    title: 'Understanding deposit insurance',
    url: 'https://www.fdic.gov/resources/deposit-insurance/understanding-deposit-insurance',
  },
  fbiSafeWord: {
    by: 'FBI Internet Crime Complaint Center (IC3)',
    title: 'Criminals use AI to facilitate financial fraud',
    url: 'https://www.ic3.gov/PSA/2024/PSA241203',
  },
  cdcPrescriptions: {
    by: 'Centers for Disease Control and Prevention (CDC)',
    title: 'Prepare your health: prescriptions',
    url: 'https://www.cdc.gov/prepare-your-health/take-action/prescriptions.html',
  },
  fccComms: {
    by: 'Federal Communications Commission (FCC)',
    title: 'FCC and FEMA: tips for communicating in an emergency',
    url: 'https://www.fcc.gov/fcc-fema-emergency-tips',
  },
  memaComms: {
    by: 'Maine Emergency Management Agency',
    title: 'Communicating before, during and after disasters',
    url: 'https://www.maine.gov/mema/maine-prepares/home-preparedness/make-plan/communication',
  },
  appleSos: {
    by: 'Apple',
    title: 'If you see SOS, No Service or Searching on your iPhone',
    url: 'https://support.apple.com/en-us/120000',
  },
  appleMessagesSat: {
    by: 'Apple',
    title: 'About Messages via satellite',
    url: 'https://support.apple.com/en-us/120930',
  },
  appleSatellite: {
    by: 'Apple',
    title: 'Connect to a satellite with your iPhone (Emergency SOS)',
    url: 'https://support.apple.com/en-us/105097',
  },
} satisfies Record<string, Source>;

type Key = keyof typeof S;

/** Sources for each built-in card, most useful first. */
const CARDS: Record<string, Key[]> = {
  // Someone's hurt
  bleeding: ['stopTheBleed', 'clevelandTourniquet', 'redcrossFirstAid', 'medBleeding'],
  cpr: ['ahaCpr', 'ahaGuidelines2025', 'redcrossFirstAid', 'medCpr'],
  choking: ['ahaGuidelines2025', 'redcrossFirstAid', 'medChoking', 'armyFirstAid'],
  burn: ['redcrossFirstAid', 'medBurns', 'whoBasicCare'],
  'broken-bone': ['medFractures', 'armyFirstAid', 'hesperianDoctor'],
  heat: ['cdcHeat', 'nwsHeat', 'medHeat'],
  cold: ['cdcWinter', 'nwsCold', 'medHypothermia'],
  'snake-bite': ['cdcSnakes', 'medBites', 'armyFirstAid'],
  seizure: ['cdcSeizures', 'medSeizures'],
  dehydration: ['medDehydration', 'hesperianDoctor', 'whoBasicCare'],
  wound: ['medWounds', 'cdcRabies', 'hesperianDoctor', 'armyFirstAid'],
  allergy: ['medAnaphylaxis', 'redcrossFirstAid'],
  'head-injury': ['medHeadInjury', 'mayoHead', 'cdcConcussion', 'cdcAfterConcussion'],
  'heart-attack': ['ahaFirstAid2024', 'redcrossHeartAttack', 'medHeartAttack', 'mayoHeartAttack', 'sjaHeartAttack', 'cdcHeartAttack', 'dailymedNitro', 'medAorta', 'harvardAspirin', 'medAspirin', 'medHeartHome', 'cochraneBedRest', 'ahaCpr'],
  stroke: ['cdcStroke', 'redcrossStroke', 'mgbStroke', 'ahaFirstAid2024'],
  poison: ['poisonFirstAid', 'poisonBattery', 'cdcOverdose', 'medPoison', 'mayoPoison'],
  'eye-injury': ['medEye', 'poisonFirstAid', 'mayoPoison'],
  asthma: ['nhsAsthma', 'sjaAsthma', 'ahaFirstAid2024'],
  'low-sugar': ['cdcLowSugar', 'ahaFirstAid2024', 'nhsLowSugar'],
  'co-poison': ['medCarbonMonoxide', 'mayoCarbonMonoxide', 'cdcCarbonMonoxide', 'medPoison'],
  insulin: ['fdaInsulin', 'cdcInsulin', 'medInsulin', 'lifeForAChild'],
  'house-fire': ['readyFire', 'usfaSmoke', 'usfaApartment', 'usfaCookingFire', 'edmontonExtinguisher', 'glosCutOff', 'clevelandSmoke', 'usfaAfterFire', 'mnFireFood'],
  'car-water': ['kidsCarsWater', 'giesbrechtSinking', 'aaaEscapeTools', 'mpiWater', 'readyFloods'],
  cyberattack: ['readyCyber', 'canadaDisruption', 'readyPower', 'cdcWater', 'ftcMoveMoney', 'memaComms'],
  'cyber-ready': ['readyKit', 'readyWater', 'readyMoney', 'cisaFourWays', 'cisaBackups', 'canadaDisruption', 'swedenCash', 'cdcPrescriptions'],
  'no-phones': ['fccComms', 'memaComms', 'appleSos', 'appleSatellite', 'appleMessagesSat', 'ftcSimSwap', 'nwsRadio'],
  'no-cards': ['cfpbOutage', 'cfpbRegE', 'readyMoney', 'canadaDisruption', 'swedenCash', 'ftcMoveMoney', 'cdcPrescriptions'],
  'money-gone': ['cfpbMissing', 'cfpbRegE', 'cfpbWatch', 'fbiTakeover', 'ftcScammed', 'ftcHacked', 'ftcRecovery', 'ftcMoveMoney', 'fdicCover'],
  'lock-accounts': ['cisaFourWays', 'ftcSimSwap', 'ftcHacked', 'ftcFreeze', 'cfpbWatch', 'fbiSafeWord', 'fbiTakeover', 'irsPin', 'techcrunchAi'],
  'paper-backup': ['canadaDisruption', 'readyMoney', 'readyKit'],
  'gas-smell': ['phmsaGas', 'cpucGas', 'socalGasShutOff', 'propaneSafety'],
  'tree-line': ['esfiDowned', 'oshaDowned', 'hydroTrees', 'gridDowned'],
  'well-flood': ['cdcWells'],
  // Staying alive outdoors
  water: ['cdcWater', 'epaWater', 'readyWater'],
  'find-water': ['armySurvival', 'cdcWater', 'epaWater'],
  lost: ['forestLost', 'armySurvival'],
  fire: ['armySurvival', 'readyFire'],
  shelter: ['armySurvival', 'readyShelter'],
  signal: ['armySurvival', 'forestLost'],
  // When the power is out
  power: ['readyPower', 'cdcCarbonMonoxide', 'redcrossPrepare'],
  warm: ['cdcWinter', 'readyWinter', 'cdcCarbonMonoxide'],
  light: ['readyPower', 'readyFire'],
  cook: ['cdcCarbonMonoxide', 'readyFood', 'usdaFoodSafety', 'illinoisBeans'],
  toilet: ['cdcHands', 'hesperianDoctor', 'redcrossPrepare'],
  'food-cold': ['usdaFoodSafety', 'cdcFood', 'readyFood'],
  cool: ['cdcHeat', 'readyHeat', 'nwsHeat'],
  phone: ['readyPower', 'readyKit'],
  'store-water': ['readyWater', 'cdcWater', 'epaWater'],
  // For the long haul
  latrine: ['hesperianDoctor', 'cdcHands', 'armySurvival', 'oshaTrench'],
  ration: ['readyFood', 'usdaFoodSafety', 'armySurvival'],
  sick: ['hesperianDoctor', 'whoBasicCare', 'cdcHands'],
  garden: ['usda', 'fao'],
  birth: ['hesperianMidwives', 'medChildbirth', 'hesperianDoctor'],
  tooth: ['hesperianDentist', 'medTeeth'],
  soap: ['cdcHands', 'hesperianDoctor'],
  'keep-food': ['homeFoodPreservation', 'usdaJerky', 'usdaFoodSafety'],
  firewood: ['armySurvival', 'cdcCarbonMonoxide'],
  watch: ['armySurvival', 'redcrossPrepare'],
  forage: ['armySurvival', 'usda'],
  trap: ['armySurvival', 'usdaFoodSafety'],
  chickens: ['usda', 'fao'],
  mend: ['armySurvival'],
  'find-way': ['armySurvival', 'forestLost'],
  death: ['hesperianDoctor', 'whoBasicCare', 'cdcDisasters', 'cdcWinter', 'oshaTrench'],
  // Rebuild
  germs: ['cdcHands', 'hesperianDoctor'],
  remedies: ['medHerbal', 'hesperianDoctor'],
  goats: ['fdaRawMilk', 'usda', 'fao'],
  meat: ['usdaJerky', 'usdaFoodSafety', 'homeFoodPreservation'],
  well: ['cdcWater', 'epaWater', 'hesperianDoctor'],
  staples: ['homeFoodPreservation', 'usda', 'illinoisBeans'],
  // Vehicles and fuel
  'car-no-start': ['aaaJump', 'armyRecovery'],
  'jump-start': ['aaaJump'],
  'flat-tire': ['aaaTire', 'nhtsaTires'],
  overheat: ['geicoOverheat', 'armyRecovery'],
  'car-stuck': ['forestDriver', 'cdcCarbonMonoxide'],
  'car-check': ['nhtsaTires', 'forestDriver'],
  'car-battery': ['aaaJump', 'navyElectricity'],
  fuel: ['albertaFuel', 'readyPower'],
  siphon: ['poisonGasoline', 'armyRecovery', 'albertaFuel'],
  'car-layup': ['nhtsaTires', 'albertaFuel'],
  'bike-flat': ['wikibooksBicycles'],
  'bike-care': ['wikibooksBicycles'],
  // Power, batteries and radio
  'elec-safe': ['esfiLines', 'navyElectricity', 'kuphaldt'],
  generator: ['cpscGenerators', 'cdcCarbonMonoxide', 'readyPower'],
  'battery-test': ['navyElectricity', 'kuphaldt'],
  'car-charge': ['readyPower', 'cdcCarbonMonoxide'],
  'solar-phone': ['kuphaldt', 'readyPower'],
  'solar-12v': ['navyElectricity', 'kuphaldt'],
  inverter: ['kuphaldt', 'cdcCarbonMonoxide'],
  flashlight: ['navyElectricity', 'readyKit'],
  'wire-join': ['navyElectricity', 'kuphaldt'],
  lithium: ['fireBatteries'],
  'radio-listen': ['nwsRadio', 'readyKit'],
  walkie: ['fccFrs'],
  // Big emergencies, babies and pets, storm clean-up
  drowning: [
    'reachThrow',
    'ahaDrowning',
    'redcrossDrowningSigns',
    'redcrossFirstAid',
    'readyFloods',
  ],
  nuclear: ['readyRadiation', 'cdcGetInside', 'cdcPotassiumIodide'],
  'fallout-clean': ['cdcSelfDecon', 'readyRadiation', 'cdcGetInside'],
  pandemic: ['readyPandemic'],
  unrest: ['smartravellerUnrest', 'ucUnrest'],
  'tear-gas': ['cdcRiotControl'],
  'baby-feed': ['cdcFormulaEmergency', 'cdcInfantFeedingEmergency', 'clevelandBabyWater'],
  'baby-care': ['cdcSafeSleep', 'aapColdWeather', 'aapPowerOut'],
  pets: ['cdcPets', 'readyPets'],
  'pet-hurt': ['vetEmergency', 'vetHumanDrugs'],
  chainsaw: ['cdcChainsaws', 'oshaChainsaws', 'oshaRoofs', 'esfiLines'],
  'roof-tarp': ['oshaRoofs', 'oshaLadders', 'doeTarps', 'cdcDamagedBuildings'],
  mold: ['cdcCleanup', 'cdcMold', 'cdcDamagedBuildings'],
  // Camping with no signal
  'camp-start': [
    'npsTenEssentials',
    'npsTripPlan',
    'nwsFloodCamping',
    'nwsLightningOutdoors',
    'appleSatellite',
    'forestLost',
  ],
  'camp-plan': ['npsTripPlan', 'npsTenEssentials'],
  'camp-pack': ['npsTenEssentials'],
  'camp-site': [
    'fsHazardTrees',
    'nwsFloodCamping',
    'lntCamp',
    'nwsLightningOutdoors',
    'npsStoringFood',
  ],
  'camp-animals': ['npsBears', 'npsLions'],
  'camp-food': ['npsStoringFood', 'npsFoodHang', 'npsBears', 'lntWaste'],
  'camp-lightning': ['nwsLightningOutdoors', 'cdcLightning'],
  'camp-stream': ['npsRiverCrossing', 'npsSwiftWater', 'nwsFloodCamping'],
  'camp-sleep': ['armySurvival', 'cdcWinter', 'cdcCarbonMonoxide'],
  'camp-ticks': ['cdcTickBite', 'cdcTickPrevent', 'cdcPoisonPlants'],
  'camp-feet': ['aadBlisters'],
  'camp-toilet': ['lntWaste'],
  'camp-long': ['lntCamp', 'lntWaste', 'cdcHands', 'cdcWater', 'fsHazardTrees', 'armySurvival'],
  // What's happening?
  'situation:hurt': ['redcrossFirstAid', 'medFirstAid', 'whoBasicCare'],
  'situation:power': ['readyPower', 'cdcCarbonMonoxide', 'usdaFoodSafety'],
  'situation:water': ['cdcWater', 'epaWater', 'readyWater'],
  'situation:storm': ['cdcDisasters', 'readyShelter', 'redcrossPrepare'],
  'situation:temp': ['cdcHeat', 'cdcWinter', 'nwsHeat', 'nwsCold'],
  'situation:leave': ['readyEvacuation', 'readyKit', 'redcrossPrepare'],
  // Disasters
  'hazard:hurricane': ['readyHurricanes', 'cdcDisasters', 'redcrossPrepare'],
  'hazard:tornado': ['readyTornadoes', 'cdcDisasters', 'redcrossPrepare'],
  'hazard:earthquake': ['readyEarthquakes', 'cdcDisasters', 'redcrossPrepare'],
  'hazard:wildfire': ['readyWildfires', 'cdcDisasters', 'redcrossPrepare'],
  'hazard:flood': ['readyFloods', 'cdcDisasters', 'redcrossPrepare'],
  'hazard:winter': ['readyWinter', 'cdcWinter', 'nwsCold'],
  'hazard:heat': ['readyHeat', 'cdcHeat', 'nwsHeat'],
};

/** Farming, craft and community skills that have no closer match. */
const SKILLS: Key[] = ['usda', 'fao', 'armySurvival'];

/**
 * The sources behind one card. Use the card's id, or 'situation:<id>' and
 * 'hazard:<id>' for the other built-in pages. Never empty.
 */
export function sourcesFor(id: string): Source[] {
  return (CARDS[id] ?? SKILLS).map((k) => S[k]);
}

/** Every source the built-in cards use, grouped by publisher, for More > Sources. */
export function allCardSources(): { by: string; items: Source[] }[] {
  const groups = new Map<string, Source[]>();
  for (const src of Object.values(S) as Source[]) {
    const list = groups.get(src.by) ?? [];
    if (!list.some((x) => x.title === src.title)) list.push(src);
    groups.set(src.by, list);
  }
  return [...groups.entries()]
    .map(([by, items]) => ({ by, items }))
    .sort((a, b) => a.by.localeCompare(b.by));
}
