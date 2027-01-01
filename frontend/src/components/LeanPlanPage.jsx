import { Fragment, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Target, Flame, CalendarDays, Utensils, Pizza, Drumstick, Coffee, Moon,
  Footprints, Dumbbell, TrendingDown, Brain, Scale, ExternalLink, CheckCircle2,
  XCircle, Beef, Droplet, Fish, FishSymbol, Sandwich, Info, Candy, Salad, Hamburger, CookingPot,
  ArrowRight, ArrowDown, ZoomIn, Circle, Youtube, Pill, UtensilsCrossed, LayoutList,
} from 'lucide-react';

const SOURCE_URL = 'https://www.youtube.com/watch?v=oc2E7TfpJ18';
const EXERCISE_IMG = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

// Approximate values (±10%). Brands and countries vary; scan the real packet.
const FOOD = {
  coffee:   { name: '3-in-1 coffee sachet',                  kcal: 70,  p: 1,  c: 12, f: 2 },
  biscuit:  { name: 'Chocolate digestive',                   kcal: 85,  p: 1,  c: 11, f: 4 },
  bar:      { name: 'Protein bar (15 g protein)',            kcal: 150, p: 15, c: 13, f: 5 },
  // Charal-type label: 125 kcal, 20 g protein, 5 g fat per 100 g (raw weight).
  steak:    { name: 'Steak haché 5% MG (100 g)',             kcal: 125, p: 20, c: 0,  f: 5 },
  // Heinz label: 571 kcal per 100 g (60% fat), so 1 tbsp = 15 g.
  sriracha: { name: 'Heinz Mayo Sriracha, 1 tbsp (15 g)',    kcal: 85,  p: 0,  c: 1,  f: 9 },
  nuggets:  { name: '4 Chicken McNuggets',                    kcal: 170, p: 9,  c: 10, f: 10 },
  allumettes: { name: 'McCain allumettes au four (250 g)',   kcal: 343, p: 7.5, c: 55, f: 10 },
  allumettesHalf: { name: 'McCain allumettes au four (125 g)', kcal: 172, p: 3.75, c: 27.5, f: 5 },
  // 2 cans thon au naturel (~200 g drained) + 70 g dry pasta + 30 g Bénédicta légère (373 kcal/100 g) + 50 g corn.
  tunaPasta:{ name: 'Tuna pasta salad (2 cans of tuna, light mayo)', kcal: 630, p: 62, c: 60, f: 15 },
  // Cyril's own logged values from the Food Scanner.
  famille:  { name: 'Famille sandwich',                      kcal: 850, p: 49, c: 73, f: 39 },
  guardian: { name: 'Mr. Guardian salad',                    kcal: 410, p: 14, c: 40, f: 21 },
  dcheese:  { name: "McDonald's Double Cheese",              kcal: 450, p: 26, c: 33, f: 23 },
  fries:    { name: "McDonald's small fries",                kcal: 230, p: 3,  c: 29, f: 11 },
  tartare:  { name: 'Sauce tartare, 1 portion',              kcal: 80,  p: 0,  c: 2,  f: 8 },
  tender:   { name: 'KFC Tender (crispy strip)',             kcal: 125, p: 12, c: 7,  f: 6 },
  // Sunday sandwich. Baguette tradition ~275 kcal / 8.5 g P per 100 g. Half rôtisserie chicken, meat + skin
  // ~300 g (USDA figures): ~715 kcal, 82 g P, 41 g F. Aioli / toum ~100 kcal a tbsp (mostly oil).
  baguette: { name: 'Baguette tradition (250 g)',            kcal: 690, p: 22, c: 142, f: 4 },
  halfChicken: { name: 'Demi poulet rôti, meat + skin (~300 g)', kcal: 715, p: 82, c: 0, f: 41 },
  aioli:    { name: 'Aioli or toum, 2 tbsp',                 kcal: 200, p: 0,  c: 1,  f: 22 },
  // Domino's pepperoni medium, classic crust: ~272 kcal / 11 g P per 100 g (FatSecret); a whole medium is ~550 g.
  pizza:    { name: 'Pepperoni pizza, the whole medium (~550 g)', kcal: 1500, p: 60, c: 185, f: 55 },
  chips:    { name: 'Chips, small bag (~27 g)',              kcal: 145, p: 2,  c: 14, f: 9 },
  magnum:   { name: 'Mini Magnum',                           kcal: 160, p: 2,  c: 15, f: 10 },
  zero:     { name: 'Coke Zero',                             kcal: 0,   p: 0,  c: 0,  f: 0 },
  // Occasions (restaurant / home-cooked portions, rougher estimates)
  taouk:    { name: 'Shish taouk, 200 g',                    kcal: 320, p: 52, c: 4,  f: 11 },
  tabbouleh:{ name: 'Tabbouleh, 1 bowl',                     kcal: 180, p: 3,  c: 15, f: 12 },
  fattoush: { name: 'Fattoush, 1 bowl',                      kcal: 160, p: 3,  c: 18, f: 9 },
  hummus:   { name: 'Hummus, 3 tbsp',                        kcal: 180, p: 6,  c: 14, f: 11 },
  libBread: { name: 'Lebanese bread, half a loaf',           kcal: 110, p: 4,  c: 22, f: 1 },
  baklava1: { name: 'Baklava, 1 piece',                      kcal: 120, p: 2,  c: 15, f: 6 },
  caesar:   { name: 'Chicken Caesar salad (brasserie)',      kcal: 750, p: 45, c: 30, f: 50 },
  // ~48 kcal a piece (Planet Sushi-type California saumon cheese).
  sushi18:  { name: '18 California saumon cheese',           kcal: 870, p: 30, c: 112, f: 34 },
  soySweet: { name: 'Sauce soja sucrée, 1 tbsp',             kcal: 40,  p: 0,  c: 9,  f: 0 },
  // Japonais à volonté (Paris buffet), rough estimates for a realistic "eat what I want" night.
  // Bœuf-fromage skewer (~50 g) ~130 kcal. Buffet tempura de crevette ~50 kcal a piece (bigger than the 16-25 kcal in food databases).
  buffetProtein: { name: '6 tempura de crevettes + 2 yakitori bœuf-fromage + 6 salmon sashimi', kcal: 740, p: 50, c: 30, f: 46 },
  buffetSushi:   { name: '~10 sushi and maki',                  kcal: 450, p: 17, c: 71, f: 12 },
  buffetFried:   { name: 'Fried chicken (karaage / poulet frit, ~6 pieces)', kcal: 360, p: 22, c: 18, f: 22 },
  buffetDessert: { name: '2 scoops of ice cream + 1 donut',     kcal: 500, p: 6,  c: 62, f: 25 },
  // Supplements: ~0 kcal, listed so they show up in every day.
  vitD:     { name: 'Vitamin D (1 filament)',                kcal: 0,   p: 0,  c: 0,  f: 0 },
  vitC:     { name: 'Vitamin C à croquer',                   kcal: 0,   p: 0,  c: 0,  f: 0 },
  vitB:     { name: 'Vitamins B9 (acide folique) + B12, weekly', kcal: 0, p: 0, c: 0, f: 0 },
  xmasStart:{ name: 'Starters: smoked salmon + a few mezze', kcal: 300, p: 14, c: 20, f: 18 },
  turkey:   { name: 'Turkey, white meat 200 g',              kcal: 300, p: 58, c: 0,  f: 7 },
  hashweh:  { name: 'Hashweh rice, 150 g',                   kcal: 330, p: 11, c: 40, f: 14 },
  roastVeg: { name: 'Roast potatoes & vegetables, 150 g',    kcal: 180, p: 3,  c: 25, f: 8 },
  buche:    { name: 'Bûche de Noël, 1 slice',                kcal: 350, p: 4,  c: 40, f: 19 },
  wine:     { name: 'Wine or champagne, 2 glasses',          kcal: 200, p: 0,  c: 6,  f: 0 },
  chocs:    { name: '2 chocolates',                          kcal: 100, p: 1,  c: 10, f: 6 },
  eggs:     { name: '3 scrambled eggs + 50 g smoked salmon', kcal: 350, p: 30, c: 2,  f: 25 },
  toast:    { name: 'Sourdough toast + half an avocado',     kcal: 265, p: 6,  c: 35, f: 11 },
  pancake:  { name: '1 pancake + maple syrup',               kcal: 200, p: 4,  c: 32, f: 6 },
  oj:       { name: 'Fresh orange juice (25 cl)',            kcal: 110, p: 2,  c: 26, f: 0 },
};

const TARGETS = {
  // Maintenance 2,000 (Cyril's TDEE) minus 500 = ~1,500 weekly average.
  training: { kcal: 1650, p: 115 },
  rest:     { kcal: 1400, p: 115 },
  // Carter's rule for Matt's nights out: prioritise protein, don't chase the exact number.
  event:    { kcal: 1650, p: 105 },
  // Maintenance: one day there can't undo a week of deficit.
  christmas:{ kcal: 2000, p: 105 },
  // Weekend (whole pizza Saturday, baguette poulet rôti Sunday): the days sit around maintenance,
  // Monday to Friday make the deficit.
  weekend:  { kcal: 2000, p: 115 },
  // Japonais à volonté: a budget for the day, not a goal. ~1,100 over a gym day, once a week max.
  buffet:   { kcal: 2800, p: 115 },
};

// [time, label, [[foodKey, qty], ...], optional alternative order]
const DAYS = {
  wed: {
    tab: 'Wednesday', type: 'training', title: 'Gym 7:00 + McDo lunch',
    meals: [
      ['7:00', 'Gym: Full body (45 min)', []],
      ['7:50', 'Coffee #1 + vitamins + post-workout', [['coffee', 1], ['vitD', 1], ['vitC', 1], ['biscuit', 1], ['bar', 2]]],
      ['12:30', 'Lunch: the McDo order', [['dcheese', 1], ['nuggets', 1], ['zero', 1]],
        [['dcheese', 1], ['fries', 1], ['tartare', 1], ['zero', 1]]],
      ['13:30', 'Coffee #2', [['coffee', 1]]],
      ['20:00', 'Dinner: steaks + allumettes', [['steak', 2], ['allumettesHalf', 1], ['sriracha', 1]]],
    ],
    note: 'Took the fries instead of the nuggets at lunch? Then skip the allumettes tonight: the day stays at ~1,620.',
  },
  sat: {
    tab: 'Saturday', type: 'weekend', title: 'Gym 9:00 + pizza night (the whole pizza)',
    meals: [
      ['7:30', 'Coffee #1 + vitamins (the 3-in-1 sugar is your pre-workout)', [['coffee', 1], ['vitD', 1], ['vitC', 1]]],
      ['9:00', 'Gym: Lower body + abs (45 min)', []],
      ['10:30', 'Post-workout', [['bar', 1]]],
      ['13:30', 'Lunch: protein only, the pizza is tonight', [['steak', 2]]],
      ['14:30', 'Coffee #2', [['coffee', 1]]],
      ['20:30', 'Pizza night: the whole medium', [['pizza', 1], ['zero', 1]]],
    ],
    note: 'A whole medium pepperoni is ~1,500 kcal, so the rest of the day stays lean: no digestive, 1 bar after the gym, 2 steaks at lunch (the tuna pasta waits for a rest day). The day lands at ~2,040, right on your 2,000 maintenance: it doesn\'t put on fat. Same idea on Sunday with the sandwich: the deficit comes from Monday to Friday.',
  },
  sun: {
    tab: 'Sunday', type: 'weekend', title: 'Gym 10:00 + baguette poulet rôti + Sunday night treat',
    meals: [
      ['7:30', 'Coffee #1 + vitamins, + B9 & B12 today', [['coffee', 1], ['vitD', 1], ['vitC', 1], ['vitB', 1]]],
      ['10:00', 'Gym: Upper body (45 min)', []],
      ['11:30', 'Post-workout', [['bar', 1]]],
      ['14:00', 'Coffee #2 (no lunch today: tonight\'s sandwich is two meals)', [['coffee', 1]]],
      ['19:30', 'Dinner: baguette poulet rôti', [['baguette', 1], ['halfChicken', 1], ['aioli', 1], ['zero', 1]]],
      ['21:30', 'Sunday night treat', [['chips', 1], ['magnum', 1]]],
    ],
    note: 'A whole baguette tradition with a demi poulet rôti and aioli or toum is ~1,600 kcal and ~104 g of protein on its own, as big as the pizza. So the rest of the day stays light: no digestive, 1 bar after the gym, no lunch. With the chips and the Magnum the day lands at ~2,200, a bit above your 2,000 maintenance. Lighter options: 1 tbsp of sauce (-100), the treat on another night (-305), or half the baguette (-345).',
  },
  famille: {
    tab: 'Famille day', type: 'rest', title: 'Work day · Famille lunch (e.g. Mon & Thu)',
    meals: [
      ['7:30', 'Coffee #1 + vitamins (no biscuit today, the sandwich is big)', [['coffee', 1], ['vitD', 1], ['vitC', 1]]],
      ['12:30', 'Lunch at work: Famille', [['famille', 1]]],
      ['13:30', 'Coffee #2', [['coffee', 1]]],
      ['20:00', 'Dinner: steaks, no allumettes tonight (the sandwich had the carbs)', [['steak', 3]]],
    ],
  },
  guardian: {
    tab: 'Mr. Guardian day', type: 'rest', title: 'Work day · Mr. Guardian lunch (e.g. Tue & Fri)',
    meals: [
      ['7:30', 'Coffee #1 + vitamins', [['coffee', 1], ['vitD', 1], ['vitC', 1]]],
      ['12:30', 'Lunch at work: Mr. Guardian', [['guardian', 1]]],
      ['13:30', 'Coffee #2', [['coffee', 1]]],
      ['16:30', 'Snack: the salad was light on protein', [['bar', 1]]],
      ['20:00', 'Dinner: the big one, steaks + allumettes', [['steak', 4], ['allumettesHalf', 1], ['sriracha', 1]]],
    ],
  },
  restHome: {
    tab: 'Rest day', type: 'rest', title: 'Day off at home (no work, no gym)',
    meals: [
      ['7:30', 'Coffee #1 + vitamins', [['coffee', 1], ['vitD', 1], ['vitC', 1]]],
      ['13:00', 'Lunch: your tuna pasta salad', [['tunaPasta', 1]]],
      ['14:00', 'Coffee #2', [['coffee', 1]]],
      ['16:30', 'Snack', [['bar', 1]]],
      ['20:00', 'Dinner: steaks + allumettes', [['steak', 2], ['allumettesHalf', 1], ['sriracha', 1]]],
    ],
  },
  lebanese: {
    group: 'event', tab: 'Lebanese family dinner', type: 'event', title: 'Family dinner · mezze & grills',
    meals: [
      ['7:30', 'Coffee #1 + vitamins', [['coffee', 1], ['vitD', 1], ['vitC', 1], ['biscuit', 1]]],
      ['12:30', 'Lunch: protein only, save room for tonight', [['steak', 3]]],
      ['13:30', 'Coffee #2', [['coffee', 1]]],
      ['20:30', 'Family dinner: your plate', [['taouk', 1], ['tabbouleh', 1], ['fattoush', 1], ['hummus', 1], ['libBread', 1], ['baklava1', 1]]],
    ],
    note: 'Fill your plate in this order: grill and salads first, mezze second, bread last.',
    guide: {
      pick: ['Shish taouk or lahm meshwi: grilled = protein', 'Tabbouleh and fattoush: half your plate', 'Hummus: 3 tbsp, not the whole bowl'],
      easy: ['Toum: 1 tbsp ≈ 100 kcal', 'Bread: half a loaf, use it to scoop', 'Kafta: tasty, but about twice the fat of taouk'],
      skip: ['Fried bites (rakakat, kebbeh, sambousek): 100-150 kcal each, they add up fast', 'Knefeh: ~450 kcal a slice. Take 1 baklava (~120) instead'],
    },
  },
  corporate: {
    group: 'event', tab: 'Corporate lunch', type: 'rest', title: 'Work lunch at a brasserie',
    meals: [
      ['7:30', 'Coffee #1 + vitamins', [['coffee', 1], ['vitD', 1], ['vitC', 1]]],
      ['12:30', 'Corporate lunch: your chicken Caesar salad', [['caesar', 1], ['zero', 1]]],
      ['13:30', 'Coffee #2', [['coffee', 1]]],
      ['16:30', 'Snack', [['bar', 1]]],
      ['20:00', 'Dinner: steaks, no allumettes tonight (the croutons were your carbs)', [['steak', 3]]],
    ],
    note: 'It replaces your Famille or Mr. Guardian lunch, so it\'s a normal work day: same 1,400 target. Ask for the dressing on the side and use about half: that alone saves ~150 kcal.',
    guide: {
      pick: ['Chicken Caesar salad: your order', 'Dressing on the side, use about half', 'Water, sparkling water or Coke Zero'],
      easy: ['Bread basket: 1 piece (~80 kcal)', 'A coffee after the meal'],
      skip: ['Burger-frites or croque + fries: 1,000+ kcal', 'Dessert or café gourmand: +300-400 kcal', 'Wine at lunch: ~100 kcal a glass'],
    },
  },
  sushi: {
    group: 'event', tab: 'Sushi night', type: 'event', title: 'Cheat meal · Friday, Saturday or Sunday night',
    meals: [
      ['7:30', 'Coffee #1 + vitamins (your pre-workout)', [['coffee', 1], ['vitD', 1], ['vitC', 1], ['biscuit', 1]]],
      ['9:00', 'Gym (45 min)', []],
      ['10:30', 'Post-workout', [['bar', 2]]],
      ['13:30', 'Lunch: lean and protein-only, the rice comes tonight', [['steak', 2]]],
      ['14:30', 'Coffee #2', [['coffee', 1]]],
      ['20:30', 'Sushi night', [['sushi18', 1], ['soySweet', 1], ['zero', 1]]],
    ],
    note: 'Pick the night that suits you: Friday, Saturday or Sunday. It replaces that night\'s dinner (pizza on Saturday, the baguette poulet rôti on Sunday, steaks + allumettes on Friday). Keep lunch light and protein-first like here, and the week stays on track.',
    guide: {
      pick: ['18 California saumon cheese: your order', 'Sauce soja sucrée: a little, dip the corner, don\'t soak the rice', 'Coke Zero, water or green tea'],
      easy: ['Miso soup: ~40 kcal', 'Edamame, a small bowl: ~120 kcal, adds protein'],
      skip: ['Tempura, fried or "crispy" rolls: about twice the calories', 'A 2nd tray, or mochi for dessert'],
    },
  },
  buffet: {
    group: 'event', tab: 'Japonais à volonté', type: 'buffet', title: 'Big cheat meal · all-you-can-eat buffet (Fri, Sat or Sun night)',
    meals: [
      ['7:30', 'Coffee #1 + vitamins (your pre-workout)', [['coffee', 1], ['vitD', 1], ['vitC', 1], ['biscuit', 1]]],
      ['9:00', 'Gym (45 min)', []],
      ['10:30', 'Post-workout', [['bar', 2]]],
      ['13:30', 'Lunch: lean and protein-only', [['steak', 2]]],
      ['14:30', 'Coffee #2', [['coffee', 1]]],
      ['20:00', 'Plate 1: protein first', [['buffetProtein', 1], ['zero', 1]]],
      ['20:20', 'Plate 2: sushi & maki', [['buffetSushi', 1]]],
      ['20:40', 'Plate 3: fried chicken', [['buffetFried', 1]]],
      ['21:00', 'Dessert: whatever you want', [['buffetDessert', 1]]],
    ],
    note: 'Your big cheat meal, so the day is built around it: lean lunch, a protein plate first, then whatever you want. The day lands around 2,800, about 1,100 more than a normal gym day. It replaces the pizza or the poulet rôti night, so that week averages ~1,750, still under your 2,000 maintenance: you keep losing, just slower (~0.2 kg instead of ~0.3). Once a week at most, on a Friday, Saturday or Sunday night: it replaces that night\'s dinner.',
    guide: {
      pick: ['Plate 1 = protein first: tempura de crevettes, 2 yakitori bœuf-fromage (the beef-and-cheese brochettes), a few salmon sashimi', 'Eat plate 1 first and slowly: it fills you up before the rice and the fried chicken', 'Then anything you want: sushi, maki, fried chicken, ice cream, donuts', 'Water, Coke Zero or green tea'],
      easy: ['Bœuf-fromage: ~130 kcal a skewer, so 2 or 3, not 6', 'Tempura: ~50 kcal a piece, mostly batter, so 6 rather than a full plate', 'Sweet sauces (teriyaki, sweet soy): a little', 'Fried chicken: 1 plate (~6 pieces) rather than 3'],
      skip: ['Skipping plate 1 to "save room"', 'Regular soda or beer: the buffet is already ~2,000 kcal', 'A "detox" or skipped meals the next day: back to the normal plan at breakfast'],
    },
  },
  christmas: {
    group: 'event', tab: 'Christmas', type: 'christmas', title: 'Christmas dinner · a maintenance day',
    meals: [
      ['7:30', 'Coffee #1 + vitamins', [['coffee', 1], ['vitD', 1], ['vitC', 1]]],
      ['13:00', 'Lunch: protein only', [['steak', 3]]],
      ['14:00', 'Coffee #2', [['coffee', 1]]],
      ['20:30', 'Christmas dinner', [['xmasStart', 1], ['turkey', 1], ['hashweh', 1], ['buche', 1], ['wine', 1]]],
    ],
    note: 'Christmas is a maintenance day (2,000, your maintenance), not a deficit day. One day at maintenance can\'t undo a week. Back to the normal plan the next morning, no "detox".',
    guide: {
      pick: ['Turkey: as much white meat as you like', 'Hashweh rice: one normal portion', 'Bûche: one slice, enjoy it'],
      easy: ['Starters: a few bites, not a meal', 'Wine or champagne: 2 glasses', 'Roast potatoes: have them OR the hashweh, not both'],
      skip: ['A second full plate of everything', 'Grazing on the leftover chocolates all night'],
    },
  },
  brunch: {
    group: 'event', tab: 'Brunch', type: 'event', title: 'Weekend brunch, after the gym',
    meals: [
      ['7:30', 'Coffee #1 + vitamins (your pre-workout)', [['coffee', 1], ['vitD', 1], ['vitC', 1], ['biscuit', 1]]],
      ['9:00', 'Gym (45 min)', []],
      ['11:30', 'Brunch', [['eggs', 1], ['toast', 1], ['pancake', 1]]],
      ['13:00', 'Coffee #2', [['coffee', 1]]],
      ['16:30', 'Snack', [['bar', 1]]],
      ['20:00', 'Dinner: steaks + allumettes', [['steak', 2], ['allumettesHalf', 1], ['sriracha', 1]]],
    ],
    note: 'Brunch replaces breakfast and lunch. Have it after the gym and it doubles as your post-workout meal. If it lands on a Saturday, pizza night moves to another evening that week.',
    guide: {
      pick: ['Eggs any way + smoked salmon or ham', 'Sourdough toast with avocado', '1 pancake for the sweet side'],
      easy: ['Fresh juice: ~110 kcal. Have it instead of the pancake', 'Bacon: 2 strips ≈ 90 kcal'],
      skip: ['Pancake stacks with Nutella: 800+ kcal', 'The bottomless pastry basket'],
    },
  },
};

const WEEK = [
  { d: 'Mon', type: 'rest', extra: 'Famille', plan: 'famille' },
  { d: 'Tue', type: 'rest', extra: 'Mr. Guardian', plan: 'guardian' },
  { d: 'Wed', type: 'training', gym: '7:00', what: 'Full body', extra: 'McDo lunch', plan: 'wed' },
  { d: 'Thu', type: 'rest', extra: 'Famille', plan: 'famille' },
  { d: 'Fri', type: 'rest', extra: 'Mr. Guardian', plan: 'guardian' },
  { d: 'Sat', type: 'training', gym: '9:00', what: 'Lower + abs', extra: 'Pizza night', plan: 'sat' },
  { d: 'Sun', type: 'training', gym: '10:00', what: 'Upper', extra: 'Poulet rôti night', plan: 'sun', weeklyVit: true },
];

const FAVOURITES = [
  {
    icon: Sandwich, name: 'Famille sandwich', when: 'Work lunch, about 2 days a week',
    order: 'Your usual Famille sandwich',
    numbers: '850 kcal · 49 g protein (your logged numbers)',
    skip: 'Allumettes at dinner that day. The sandwich is 850 kcal on its own, so dinner is just 3 steaks hachés.',
  },
  {
    icon: Salad, name: 'Mr. Guardian salad', when: 'Work lunch, the other work days',
    order: 'Your usual Mr. Guardian salad',
    numbers: '410 kcal · 14 g protein (your logged numbers)',
    skip: 'Treating it as a protein meal: it isn\'t (14 g). That\'s why dinner that day is the big one, 4 steaks hachés + 125 g allumettes, with a bar at 16:30.',
  },
  {
    // Estimate: honey mustard chicken ~190, red rice ~140, BBQ tortilla chips ~100, chipotle caesar ~100
    // (The Salad Project UK listing: 101 kcal), parmesan ~60, greens + tomatoes + cucumber ~55.
    icon: Salad, name: 'Slop bowl (The Salad Project)', when: 'Work lunch, in place of Famille or Mr. Guardian',
    order: 'Your custom bowl: kale, red rice, romaine, cherry tomatoes, cucumber, BBQ tortilla chips, parmesan, honey mustard chicken, chipotle caesar dressing',
    numbers: '≈ 650 kcal · 40 g protein (estimate, the dressing is ~100 of it)',
    skip: 'Extra chips or a 2nd dressing (~100 kcal each). Dinner that day: on a Guardian day, no 16:30 bar and 3 steaks; on a Famille day, the 125 g allumettes + sriracha come back. Both land ~1,420.',
  },
  {
    icon: Hamburger, name: "McDonald's", when: 'Lunch on a gym day (Wednesday)',
    order: 'Double Cheese + small fries & 1 sauce tartare, OR Double Cheese + 4 Chicken McNuggets. Coke Zero either way',
    numbers: 'Fries ≈ 760 kcal · 29 g P  |  Nuggets ≈ 620 kcal · 35 g P',
    skip: 'Medium/large fries, a 2nd sauce, McFlurry, regular soda: +200 to 400 kcal you won\'t even notice eating.',
  },
  {
    icon: Pizza, name: 'Pepperoni pizza', when: 'Saturday night, after training',
    order: 'The whole medium pepperoni, classic crust, Coke Zero. Lunch that day is 2 steaks, no tuna pasta',
    numbers: '≈ 1,500 kcal · 60 g protein · the day ≈ 2,040 (maintenance)',
    skip: 'A large instead of a medium, cheesy crust, garlic bread, dips. Pepperoni beats 4 fromages: similar calories, a bit more protein.',
  },
  {
    icon: Sandwich, name: 'Baguette poulet rôti (your Sunday night)', when: 'Sunday dinner, with the chips + Magnum after',
    order: 'A baguette tradition from the boulangerie + un demi poulet rôti from the rôtisserie, pulled into the baguette with aioli from the supermarket or toum (Lebanese garlic sauce)',
    numbers: '≈ 1,600 kcal · 104 g protein · the day ≈ 2,200',
    skip: 'The rôtisserie potatoes cooked in the chicken fat (+~400 kcal), and more than 2 tbsp of sauce (~100 kcal each).',
  },
  {
    icon: Drumstick, name: 'KFC / Wingstop', when: 'Now and then, instead of the Sunday sandwich',
    order: 'Tenders, never bone-in wings. KFC: 6 Tenders. Wingstop: 6 tenders + 1 dip',
    numbers: 'KFC 6 Tenders ≈ 750 kcal · 72 g protein · Wingstop 6 ≈ 840 kcal + the dip',
    skip: 'Buckets, large fries, 2+ dips. Tenders give the most protein per calorie of any fried chicken.',
  },
  {
    icon: Candy, name: 'Protein bars', when: 'After the gym, and as your snacks',
    order: '15 g protein for ~150 kcal. 1-2 right after training, 1-2 as snacks',
    numbers: '2-3 a day ≈ 30-45 g protein',
    skip: 'Bars under 12 g protein or over 220 kcal: that\'s a chocolate bar with a gym label.',
  },
  {
    icon: Beef, name: 'Steak haché 5% MG', when: 'Your default dinner at home',
    order: '2 or 3 steaks of 100 g. Oven at 200°C on baking paper, 10-12 min (about 15 from frozen), flip halfway. No oil needed',
    numbers: '1 steak ≈ 125 kcal · 20 g P  |  3 steaks ≈ 375 kcal · 60 g P',
    skip: '15% or 20% MG steaks: about 215-250 kcal per 100 g instead of 125. Check for "5%" on the pack. Steaks of 125-130 g count as ~160 kcal each.',
  },
  {
    icon: Droplet, name: 'Heinz Mayo Sriracha', when: 'Your dip for the allumettes',
    order: '1 tablespoon (15 g) next to the allumettes. Measure it with a spoon, don\'t squeeze it straight onto the plate',
    numbers: '1 tbsp ≈ 85 kcal · 9 g fat',
    skip: 'Free-pouring: it\'s a real mayo (60% fat), so 3 squeezes can be 250 kcal, more than 2 steaks.',
  },
  {
    icon: CookingPot, name: 'McCain allumettes au four', when: 'At dinner, not lunch',
    order: '125 g (half your usual 250 g) in the oven, no extra oil, with 1 tbsp of Mayo Sriracha to dip. Same oven as the steaks, so dinner cooks in one go',
    numbers: '125 g ≈ 172 kcal  |  250 g ≈ 343 kcal',
    skip: 'Allumettes on a Famille day, or after McDo fries at lunch: you\'ve already had your carbs (or fries) that day.',
  },
  {
    icon: Fish, name: 'Tuna pasta salad (your recipe, high-protein)', when: 'Your lunch at home on days off (weekends are built around the pizza and the poulet rôti instead)',
    order: '70 g raw pasta (before cooking), 2 cans of thon au naturel (drained), 2 tbsp mayonnaise allégée, 50 g sweetcorn, pepper and a squeeze of lemon. Cook the pasta, rinse it cold, mix everything. Make 2 portions at once: it keeps 2 days in the fridge. No scale? Measure the pasta raw, before cooking (70 g raw becomes ~170 g cooked): a 500 g packet is 7 portions of ~70 g, or a normal water glass (200 ml, not a wine glass) filled right to the top with raw penne or fusilli. Not a mug: that\'s ~100 g',
    numbers: '≈ 630 kcal · 62 g protein',
    skip: 'Regular mayo (2 tbsp ≈ 210 kcal vs ~110 allégée) and tuna in oil (+150 kcal a can). The usual 1 can with 150 g of pasta: half the protein, more calories.',
  },
  {
    icon: FishSymbol, name: 'Sushi night (cheat meal)', when: 'Friday, Saturday or Sunday night',
    order: '18 California saumon cheese + a little sauce soja sucrée. Coke Zero or green tea',
    numbers: '≈ 910 kcal · 30 g protein',
    skip: 'Tempura and crispy rolls, a 2nd tray, and soaking every piece in the sweet soy (it\'s mostly sugar).',
  },
  {
    icon: UtensilsCrossed, name: 'Japonais à volonté (big cheat meal)', when: 'Once a week max: Friday, Saturday or Sunday night',
    order: 'Plate 1 protein first (tempura de crevettes, 2 yakitori bœuf-fromage, a few salmon sashimi). Then whatever you want: sushi, maki, fried chicken, ice cream, donuts',
    numbers: 'Buffet ≈ 2,000 kcal · the whole day ≈ 2,800',
    skip: 'Skipping plate 1, regular soda or beer, and "making up for it" the next day. The plan already counts it.',
  },
  {
    icon: Coffee, name: '3-in-1 coffee, twice a day', when: '7:30 and early afternoon, after lunch',
    order: 'Coffee #1 at 7:30 with your vitamins (+1 digestive on Wednesday and occasions, it doubles as your pre-workout; none on pizza and poulet rôti weekends). Coffee #2 after lunch, no biscuit',
    numbers: '70 kcal a sachet · 2 a day = 140 kcal (+85 per digestive)',
    skip: 'A 3rd sachet, or biscuits with coffee #2: that\'s how 140 kcal turns into 400. Take out what the day says, put the pack away.',
  },
];

const PROGRAM = [
  {
    day: 'Wednesday 7:00', name: 'Full body', exercises: [
      ['Dumbbell Goblet Squat', '3 × 8-12', 'Goblet_Squat'],
      ['Incline Dumbbell Press', '3 × 8-12', 'Incline_Dumbbell_Press'],
      ['Lat Pulldown', '3 × 8-12', 'Wide-Grip_Lat_Pulldown'],
      ['Seated Leg Curl', '2 × 10-15', 'Seated_Leg_Curl'],
      ['Cable Lateral Raise', '2 × 12-15', 'Cable_Seated_Lateral_Raise'],
      ['Cable Crunch', '2 × 10-15', 'Cable_Crunch'],
    ],
  },
  {
    day: 'Saturday 9:00', name: 'Lower body + abs', exercises: [
      ['Leg Press', '3 × 8-12', 'Leg_Press'],
      ['Seated Leg Curl', '3 × 10-12', 'Seated_Leg_Curl'],
      ['Leg Extension', '2 × 12-15', 'Leg_Extensions'],
      ['Standing Calf Raise', '3 × 12-15', 'Standing_Calf_Raises'],
      ['Cable Crunch', '3 × 10-15', 'Cable_Crunch'],
    ],
  },
  {
    day: 'Sunday 10:00', name: 'Upper body', exercises: [
      ['Machine Chest Press', '3 × 8-12', 'Leverage_Chest_Press'],
      ['Seated Cable Row', '3 × 8-12', 'Seated_Cable_Rows'],
      ['Machine Shoulder Press', '2 × 8-12', 'Machine_Shoulder_Military_Press'],
      ['Cable Lateral Raise', '2 × 12-15', 'Cable_Seated_Lateral_Raise'],
      ['Tricep Rope Pushdown', '2 × 10-15', 'Triceps_Pushdown_-_Rope_Attachment'],
      ['Dumbbell Bicep Curl', '2 × 10-15', 'Dumbbell_Bicep_Curl'],
    ],
  },
];

const MINDSET = [
  ['Structure beats willpower', 'Willpower runs out by Sunday night. A plan that already includes the pizza doesn\'t.'],
  ['Nothing is banned', 'Every food you love has a slot. Banning it is how cravings win.'],
  ['The weekend is where your favourites live', 'Not where you "fall off". That\'s exactly what went wrong for Matt before.'],
  ['You\'re not a robot', 'Chicken and rice 7 days a week works for about 10 days.'],
  ['Get stronger, not more tired', 'Few hard sets, more weight over time. Volume doesn\'t build muscle in a deficit, recovery does.'],
  ['One bad meal is one bad meal', 'Never "start again Monday". The next meal is normal.'],
];

function foodList(items) {
  return items.map(([key, qty]) => `${qty > 1 ? `${qty} × ` : ''}${FOOD[key].name}`).join(' + ');
}

function totals(meals) {
  const t = meals.reduce((acc, [, , items]) => {
    for (const [key, qty] of items) {
      const food = FOOD[key];
      acc.kcal += food.kcal * qty;
      acc.p += food.p * qty;
      acc.c += food.c * qty;
      acc.f += food.f * qty;
    }
    return acc;
  }, { kcal: 0, p: 0, c: 0, f: 0 });
  return { kcal: Math.round(t.kcal), p: Math.round(t.p), c: Math.round(t.c), f: Math.round(t.f) };
}

function SectionTitle({ step, icon: Icon, title, sub }) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="w-10 h-10 rounded-2xl bg-gray-900 text-amber-400 flex items-center justify-center flex-shrink-0">
        <Icon size={18} />
      </div>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Step {step}</p>
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight">{title}</h2>
        {sub && <p className="text-sm text-gray-500 mt-1">{sub}</p>}
      </div>
    </div>
  );
}

function Card({ children, className = '', id }) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.35 }}
      className={`bg-white border border-gray-100 rounded-2xl p-5 sm:p-7 shadow-sm scroll-mt-32 ${className}`}
    >
      {children}
    </motion.section>
  );
}

// Page sections, in order. Used by the sticky menu and the plan map.
const NAV = [
  ['matt', 'Matt vs you'],
  ['numbers', 'Numbers'],
  ['week', 'Week'],
  ['days', 'Days & occasions'],
  ['favourites', 'Favourites'],
  ['vitamins', 'Vitamins'],
  ['sunday', 'Sunday night'],
  ['cardio', 'Cardio'],
  ['training', 'Training'],
  ['checkin', 'Check-in'],
  ['goal', 'Goal'],
  ['rules', 'Rules'],
];

function scrollToSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  // If something above still moves during the scroll (a late image), re-aim once it stops.
  let done = false;
  const reAim = () => {
    if (done) return;
    done = true;
    window.removeEventListener('scrollend', reAim);
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    if (Math.abs(el.getBoundingClientRect().top - margin) > 12) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  window.addEventListener('scrollend', reAim);
  setTimeout(reAim, 1500);
}

// Highlights the section currently on screen.
function useActiveSection() {
  const [active, setActive] = useState(null);
  useEffect(() => {
    const els = NAV.map(([id]) => document.getElementById(id)).filter(Boolean);
    const obs = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (hit) setActive(hit.target.id);
    }, { rootMargin: '-130px 0px -55% 0px' });
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);
  return active;
}

function SectionNav({ active }) {
  const barRef = useRef(null);
  useEffect(() => {
    const bar = barRef.current;
    const btn = bar?.querySelector(`[data-nav="${active}"]`);
    // Instant on purpose: a smooth scroll here would cancel the page's smooth jump in Chrome.
    if (bar && btn) bar.scrollLeft = btn.offsetLeft - bar.clientWidth / 2 + btn.clientWidth / 2;
  }, [active]);
  return (
    <div className="sticky top-14 md:top-[52px] z-30 -mx-4 px-4 md:mx-0 md:px-0 py-2 bg-gray-50/90 backdrop-blur-md">
      <div ref={barRef} className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {NAV.map(([id, label]) => (
          <button key={id} type="button" data-nav={id} onClick={() => scrollToSection(id)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors ${
              active === id ? 'bg-gray-900 text-white' : 'bg-white text-gray-500 border border-gray-200 hover:text-gray-900'}`}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function PlanMap({ onOpenDay }) {
  const groups = [
    ['Start here', [['matt', 'Matt vs you'], ['numbers', 'Your numbers'], ['week', 'Your week']]],
    ['Food', [['favourites', 'Favourites'], ['vitamins', 'Vitamins'], ['sunday', 'Sunday night']]],
    ['Training & tracking', [['cardio', 'Cardio'], ['training', 'Training'], ['checkin', 'Weekly check-in'], ['goal', 'Goal'], ['rules', 'Rules']]],
  ];
  const dayGroups = [
    ['Your days', 'week'],
    ['Occasions & cheat meals', 'event'],
  ];
  const chip = 'px-3 py-1.5 rounded-full text-xs font-bold transition-colors';
  return (
    <Card>
      <div className="flex items-center gap-2 mb-4">
        <LayoutList size={16} className="text-amber-500" />
        <p className="font-bold text-gray-900">Plan map</p>
        <p className="text-[11px] text-gray-400">Tap to jump</p>
      </div>
      <div className="space-y-4">
        {dayGroups.map(([label, group]) => (
          <div key={group}>
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">{label}</p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(DAYS).filter(([, d]) => (d.group || 'week') === group).map(([key, d]) => (
                <button key={key} type="button" onClick={() => onOpenDay(key)}
                  className={`${chip} ${group === 'event' ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-gray-900 text-white hover:bg-gray-700'}`}>
                  {d.tab}
                </button>
              ))}
            </div>
          </div>
        ))}
        {groups.map(([label, items]) => (
          <div key={label}>
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">{label}</p>
            <div className="flex flex-wrap gap-1.5">
              {items.map(([id, text]) => (
                <button key={id} type="button" onClick={() => scrollToSection(id)}
                  className={`${chip} bg-gray-50 text-gray-600 hover:bg-gray-100`}>
                  {text}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// Exercise picture: start and end position stacked, cross-fading on a shared
// tick so the whole program "plays" like a GIF and the machine is recognisable.
function ExerciseThumb({ folder, name, frame }) {
  const hide = (e) => { e.currentTarget.style.visibility = 'hidden'; };
  return (
    <div className="relative w-24 h-16 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
      <img src={`${EXERCISE_IMG}/${folder}/0.jpg`} alt={name} loading="lazy" onError={hide}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${frame ? 'opacity-0' : 'opacity-100'}`} />
      <img src={`${EXERCISE_IMG}/${folder}/1.jpg`} alt="" aria-hidden="true" loading="lazy" onError={hide}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${frame ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  );
}

function TrainingProgram() {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setFrame((f) => 1 - f), 1100);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="grid md:grid-cols-3 gap-3 mb-5">
      {PROGRAM.map((s) => (
        <div key={s.day} className="border border-gray-100 rounded-xl p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">{s.day}</p>
          <p className="font-bold text-gray-900 mb-3">{s.name}</p>
          <ul className="space-y-2.5">
            {s.exercises.map(([name, sets, folder]) => (
              <li key={name} className="flex items-center gap-3">
                <ExerciseThumb folder={folder} name={name} frame={frame} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800 leading-tight">{name}</p>
                  <p className="text-xs font-bold text-gray-500 tabular-nums mt-0.5">{sets}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function MacroRow({ t, target }) {
  const cells = [
    ['kcal', t.kcal, target?.kcal, 'text-gray-900'],
    ['Protein', `${t.p} g`, target && `${target.p} g`, 'text-emerald-600'],
    ['Carbs', `${t.c} g`, null, 'text-amber-600'],
    ['Fat', `${t.f} g`, null, 'text-purple-600'],
  ];
  return (
    <div className="grid grid-cols-4 gap-2">
      {cells.map(([label, val, tgt, color]) => (
        <div key={label} className="bg-gray-50 rounded-xl px-2 py-2.5 text-center">
          <p className={`text-base sm:text-lg font-bold tabular-nums ${color}`}>{typeof val === 'number' ? val.toLocaleString() : val}</p>
          <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">{label}</p>
          {tgt && <p className="text-[10px] text-gray-400 tabular-nums mt-0.5">target {typeof tgt === 'number' ? tgt.toLocaleString() : tgt}</p>}
        </div>
      ))}
    </div>
  );
}

// ── Visual building blocks ────────────────────────────────────────────────
const TONES = {
  plain: 'bg-gray-50 text-gray-900',
  amber: 'bg-amber-500 text-white',
  green: 'bg-emerald-50 text-emerald-900',
  dark: 'bg-gray-900 text-white',
};

// Boxes joined by arrows (or "+" / "=" when a step sets `sep`).
function Flow({ steps }) {
  return (
    <div className="flex items-center gap-1.5">
      {steps.map((s, i) => (
        <Fragment key={s.label + s.value}>
          {i > 0 && (s.sep
            ? <span className="text-amber-500 font-bold text-lg flex-shrink-0">{s.sep}</span>
            : <ArrowRight size={18} strokeWidth={2.5} className="text-amber-500 flex-shrink-0" />)}
          <div className={`flex-1 min-w-0 rounded-xl px-1.5 py-2.5 text-center ${TONES[s.tone || 'plain']}`}>
            <p className="text-[9px] font-bold uppercase tracking-wider opacity-70 leading-tight">{s.label}</p>
            <p className="text-sm sm:text-base font-bold tabular-nums leading-tight mt-0.5">{s.value}</p>
            {s.sub && <p className="text-[9px] sm:text-[10px] opacity-70 leading-tight mt-0.5">{s.sub}</p>}
          </div>
        </Fragment>
      ))}
    </div>
  );
}

function MiniTimeline({ items }) {
  return (
    <ol className="relative border-l-2 border-amber-200 ml-1.5 space-y-2.5">
      {items.map(([time, text, accent]) => (
        <li key={time + text} className="pl-4 relative">
          <span className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full ${accent ? 'bg-amber-500' : 'bg-white border-2 border-amber-300'}`} />
          <p className="text-xs leading-snug">
            <span className="font-bold tabular-nums text-gray-900">{time}</span>{' '}
            <span className={accent ? 'font-semibold text-gray-900' : 'text-gray-600'}>{text}</span>
          </p>
        </li>
      ))}
    </ol>
  );
}

function Ticks({ items }) {
  const icon = { yes: [CheckCircle2, 'text-emerald-500'], maybe: [Circle, 'text-gray-400'], no: [XCircle, 'text-rose-400'] };
  return (
    <ul className="space-y-2">
      {items.map(([kind, text]) => {
        const [Icon, color] = icon[kind];
        return (
          <li key={text} className="flex gap-2 text-sm text-gray-700">
            <Icon size={16} className={`${color} flex-shrink-0 mt-0.5`} />{text}
          </li>
        );
      })}
    </ul>
  );
}

const Note = ({ children }) => <p className="text-xs text-gray-500 mt-3 leading-relaxed">{children}</p>;

// Matt's screenshot (left) → arrow → your version (right).
const COMPARE = [
  {
    topic: 'The starting point', img: '/plan/matt-problem.jpg',
    matt: 'Strict all week, fell off every weekend, thought he lacked discipline.',
    you: (
      <>
        <p className="font-bold text-gray-900 mb-3">Your weekend is already in the plan</p>
        <div className="flex flex-wrap gap-1.5">
          {['Wed · McDo', 'Sat · pepperoni pizza', 'Sun · chips + ice cream'].map((t) => (
            <span key={t} className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">{t}</span>
          ))}
        </div>
        <Note>Nothing to "fall off" from, so you don't need discipline on Sunday night. You need a plan, and it's below.</Note>
      </>
    ),
  },
  {
    topic: 'The numbers', img: '/plan/matt-numbers.jpg',
    matt: 'Maintenance ~3,000, minus 500 = 2,500 kcal, 170 g protein.',
    you: (
      <>
        <Flow steps={[
          { label: 'Your TDEE', value: '2,000', sub: 'maintenance' },
          { label: 'Minus', value: '500', sub: 'like Matt' },
          { label: 'You eat', value: '~1,500', sub: 'a normal day', tone: 'amber' },
        ]} />
        <Note>Exactly Matt's method: maintenance minus 500. Your pizza Saturday and poulet rôti Sunday sit around maintenance, so the week averages ~1,650. Your protein is 115 g vs his 170 g because you're ~17 kg lighter and eat 1,000 kcal less.</Note>
      </>
    ),
  },
  {
    topic: 'The day', img: '/plan/matt-training-day.jpg',
    matt: 'Fast until noon, pre-workout carbs (rice cakes + honey + banana), train 5:30 pm.',
    you: (
      <>
        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2.5">Your Saturday</p>
        <MiniTimeline items={[
          ['7:30', '3-in-1 coffee = your pre-workout sugar', true],
          ['9:00', 'Gym, 45 min', true],
          ['10:30', '1 protein bar'],
          ['13:30', '2 steaks hachés, protein only'],
          ['20:30', 'Pizza night, the whole medium', true],
        ]} />
        <Note>Matt's rice cakes + honey → your 3-in-1 coffee. Same job: quick sugar before training. Matt ate light all day for his big dinner; you do the same for the pizza.</Note>
      </>
    ),
  },
  {
    topic: 'The big lunch', img: '/plan/matt-eating-out.jpg',
    matt: 'Jersey Mike\'s sub: 950 kcal, 47 g P, 48 g fat. Rule: go lean the rest of the day.',
    you: (
      <>
        <Flow steps={[
          { label: 'Matt · sub', value: '950', sub: '47 P · 48 F', tone: 'plain' },
          { label: 'You · Famille', value: '850', sub: '49 P · 39 F', tone: 'amber', sep: '≈' },
        ]} />
        <div className="flex justify-center my-2"><ArrowDown size={18} strokeWidth={2.5} className="text-amber-500" /></div>
        <div className="rounded-xl bg-gray-900 text-white px-3 py-2.5 text-center text-sm font-bold">
          Same rule: dinner is 3 steaks hachés, no allumettes
        </div>
      </>
    ),
  },
  {
    topic: 'The weak spot', img: '/plan/matt-drinking.jpg',
    matt: 'Drinking game plan: ~600-700 kcal set aside for a night out.',
    you: (
      <>
        <p className="font-bold text-gray-900 mb-3">Your Sunday night game plan</p>
        <Flow steps={[
          { label: 'Chips', value: '145', sub: 'small bag' },
          { label: 'Magnum', value: '160', sub: 'mini', sep: '+' },
          { label: 'Treat', value: '~300', sub: 'already counted', tone: 'amber', sep: '=' },
        ]} />
        <Note>Matt planned his drinks. You plan your chips and ice cream. Same idea: decide before, not in front of the fridge.</Note>
      </>
    ),
  },
  {
    topic: 'Cardio', img: '/plan/matt-cardio.jpg',
    matt: '10k steps a day + 4 × 20 min zone 2. No running, no HIIT.',
    you: (
      <Ticks items={[
        ['yes', '10k steps a day: you already do it'],
        ['maybe', 'Optional: 20 min incline walk after the gym'],
        ['no', 'No running or HIIT: it just makes you hungrier'],
      ]} />
    ),
  },
  {
    topic: 'Training', img: '/plan/matt-workout.jpg',
    matt: '~48 min, 1-2 sets × 6-8 reps, +2.5 lb when he hits 8, 3 min rest.',
    you: (
      <>
        <Flow steps={[
          { label: 'Sessions', value: '3 × 45\'', sub: 'Wed · Sat · Sun', tone: 'dark' },
          { label: 'Sets', value: '2-3', sub: '8-12 reps', sep: '·' },
          { label: 'Top of range', value: '+1-2 kg', sub: 'then repeat', tone: 'amber' },
        ]} />
        <Note>Same low-volume idea as Matt. Log every session in Exercise → Gym so you can see each lift go up.</Note>
      </>
    ),
  },
];

// Real pixel sizes, so the lazy screenshots reserve their space and jumps land right.
const IMG_SIZE = {
  '/plan/matt-problem.jpg': [1000, 522],
  '/plan/matt-numbers.jpg': [640, 760],
  '/plan/matt-training-day.jpg': [880, 460],
  '/plan/matt-eating-out.jpg': [934, 330],
  '/plan/matt-drinking.jpg': [940, 480],
  '/plan/matt-cardio.jpg': [740, 430],
  '/plan/matt-workout.jpg': [1000, 360],
};

function MattVsYou({ onZoom }) {
  return (
    <Card id="matt">
      <div className="flex items-start gap-3 mb-6">
        <div className="w-10 h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center flex-shrink-0">
          <Youtube size={18} />
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-red-600">From the video</p>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight">Matt's plan → your plan</h2>
          <p className="text-sm text-gray-500 mt-1">The real screenshots from Carter's video, side by side with your version. Tap a screenshot to zoom.</p>
        </div>
      </div>
      <div className="space-y-8">
        {COMPARE.map((row, i) => (
          <div key={row.topic}>
            <p className="text-xs font-bold text-gray-900 mb-2.5">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-900 text-white text-[10px] mr-1.5">{i + 1}</span>
              {row.topic}
            </p>
            <div className="grid md:grid-cols-[1fr_auto_1fr] gap-2 md:gap-3 items-center">
              <figure className="bg-gray-50 rounded-xl p-2.5">
                <span className="inline-block text-[9px] font-bold uppercase tracking-wider bg-gray-200 text-gray-600 rounded-full px-2 py-0.5 mb-2">Matt</span>
                <button type="button" onClick={() => onZoom(row.img)} className="relative block w-full group">
                  <img src={row.img} alt={`Matt: ${row.topic}`} loading="lazy"
                    width={IMG_SIZE[row.img]?.[0]} height={IMG_SIZE[row.img]?.[1]}
                    className="w-full h-auto rounded-lg border border-gray-200 bg-white" />
                  <span className="absolute bottom-1.5 right-1.5 bg-black/60 text-white rounded-full p-1 opacity-80 group-hover:opacity-100">
                    <ZoomIn size={13} />
                  </span>
                </button>
                <figcaption className="text-[11px] text-gray-500 mt-2 leading-snug">{row.matt}</figcaption>
              </figure>
              <div className="flex justify-center">
                <span className="w-9 h-9 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-md">
                  <ArrowDown size={18} strokeWidth={2.5} className="md:hidden" />
                  <ArrowRight size={18} strokeWidth={2.5} className="hidden md:block" />
                </span>
              </div>
              <div className="border-2 border-amber-200 rounded-xl p-3.5 bg-white">
                <span className="inline-block text-[9px] font-bold uppercase tracking-wider bg-amber-500 text-white rounded-full px-2 py-0.5 mb-2.5">You</span>
                {row.you}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Lightbox({ src, onClose }) {
  useEffect(() => {
    if (!src) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [src, onClose]);
  return (
    <AnimatePresence>
      {src && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
          className="fixed inset-0 z-[70] bg-black/90 flex flex-col items-center justify-center p-3">
          <img src={src} alt="Screenshot from the video" className="max-w-full max-h-[80vh] rounded-lg bg-white" />
          <p className="text-gray-400 text-xs mt-3">Tap anywhere to close</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function LeanPlanPage() {
  const [dayTab, setDayTab] = useState('wed');
  const [zoom, setZoom] = useState(null);
  const activeSection = useActiveSection();
  const day = DAYS[dayTab];
  const dayTotals = totals(day.meals);
  // Select a day, then scroll once the new day has rendered (scrolling in the
  // same tick as the re-render gets cut short).
  const [jump, setJump] = useState(0);
  const openDay = (key) => { setDayTab(key); setJump((n) => n + 1); };
  // Keep the selected day's pill visible in its (horizontally scrolling) row.
  useEffect(() => {
    const btn = document.querySelector(`[data-day="${dayTab}"]`);
    const row = btn?.parentElement;
    if (row) row.scrollLeft += btn.getBoundingClientRect().left - row.getBoundingClientRect().left - 16;
  }, [dayTab]);
  useEffect(() => {
    if (!jump) return undefined;
    const id = requestAnimationFrame(() => scrollToSection('days'));
    return () => cancelAnimationFrame(id);
  }, [jump]);

  return (
    <motion.div
      key="plan"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-6 pb-20"
    >
      {/* Hero */}
      <div className="bg-gray-950 text-white rounded-2xl p-6 sm:p-9 overflow-hidden relative">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400 mb-3">Your lean plan · ~19 weeks</p>
        <h1 className="text-3xl sm:text-5xl font-bold leading-tight tracking-tight">
          Lean, without giving up <span className="italic font-normal text-gray-400">the food you love.</span>
        </h1>
        <p className="text-sm sm:text-base text-gray-400 mt-4 max-w-2xl leading-relaxed">
          The exact method Carter Stockman used to get his client Matt lean in 90 days, rebuilt around you:
          177 cm, 69 kg, 3 gym days, 10k steps, and your Famille sandwich, McDo, pizza and Sunday-night ice cream still on the menu.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-6">
          {[
            ['Now', '69 kg'],
            ['Goal', '62-64 kg · 12%'],
            ['Pace', '~0.3 kg / week'],
            ['Timeline', '~19 weeks'],
          ].map(([k, v]) => (
            <div key={k} className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5">
              <p className="text-[9px] font-bold uppercase tracking-wider text-gray-500">{k}</p>
              <p className="text-sm sm:text-base font-bold mt-0.5">{v}</p>
            </div>
          ))}
        </div>
        <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 mt-5 text-[11px] font-semibold text-gray-400 hover:text-white transition-colors">
          Original video: "How My Client Got LEAN in 90 Days" <ExternalLink size={11} />
        </a>
      </div>

      <SectionNav active={activeSection} />
      <PlanMap onOpenDay={openDay} />

      <MattVsYou onZoom={setZoom} />

      {/* 1. Numbers */}
      <Card id="numbers">
        <SectionTitle step={1} icon={Flame} title="Your numbers"
          sub="Matt: maintenance 3,000, minus 500. A moderate deficit, never a crash diet." />
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-5 flex gap-3">
          <Info size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-amber-900 leading-relaxed">
            <strong>Your maintenance: 2,000 kcal</strong> (your TDEE). Carter's rule, exactly as he did it for Matt:
            <strong> minus 500</strong>, so ~1,500 on a weekday. Your pizza Saturday and poulet rôti Sunday sit around
            maintenance, so the week averages <strong>~1,650 a day</strong>. If the scale drops faster than
            0.8 kg a week, it means you burn more than 2,000, and Step 9 adds food back.
          </p>
        </div>
        <div className="mb-5">
          <Flow steps={[
            { label: 'You burn', value: '2,000', sub: 'your TDEE' },
            { label: 'You eat', value: '~1,650', sub: 'weekly average', tone: 'amber' },
            { label: 'You lose', value: '~0.3 kg', sub: 'per week', tone: 'green' },
          ]} />
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            ['Wednesday', 'Gym + McDo', TARGETS.training],
            ['Weekend', 'Gym + pizza / poulet rôti night', TARGETS.weekend],
            ['Work days', 'Mon · Tue · Thu · Fri', TARGETS.rest],
          ].map(([label, days, t]) => (
            <div key={label} className="border border-gray-100 rounded-xl p-4">
              <div className="mb-3">
                <p className="font-bold text-gray-900">{label}</p>
                <p className="text-[11px] text-gray-400 font-semibold">{days}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-gray-50 rounded-xl py-3 text-center">
                  <p className="text-2xl font-bold text-gray-900 tabular-nums">{t.kcal.toLocaleString()}</p>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">kcal</p>
                </div>
                <div className="bg-emerald-50 rounded-xl py-3 text-center">
                  <p className="text-2xl font-bold text-emerald-600 tabular-nums">{t.p} g</p>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-700/60">Protein</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        <ul className="mt-5 space-y-2 text-sm text-gray-600">
          <li><strong className="text-gray-900">Only 2 numbers to hit: calories and protein.</strong> Carbs and fat land wherever your food puts them. Just keep fat above ~45 g for your hormones.</li>
          <li><strong className="text-gray-900">Protein ~115 g every day</strong> (about 1.7 g per kg): enough to keep your muscle while the fat comes off. Steak haché (20 g per steak) and your protein bars carry it.</li>
          <li><strong className="text-gray-900">More food on gym days</strong>: it fuels the session, like Matt's pre-workout carbs.</li>
          <li>Weekly average ≈ <strong className="text-gray-900">1,650 kcal/day</strong>, the pizza and the poulet rôti included.</li>
        </ul>
      </Card>

      {/* 2. Week */}
      <Card id="week">
        <SectionTitle step={2} icon={CalendarDays} title="Your week" sub="Your 3 gym slots carry the higher calories, and your favourite meals. Tap a day to open its meals." />
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {WEEK.map((w) => {
            const gym = w.type === 'training';
            return (
              <button key={w.d} type="button" onClick={() => openDay(w.plan)}
                className={`rounded-xl p-2 sm:p-3 text-center transition-transform active:scale-95 hover:ring-2 hover:ring-amber-300 ${gym ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-700'}`}>
                <p className={`text-[10px] font-bold uppercase tracking-wider ${gym ? 'text-amber-400' : 'text-gray-400'}`}>{w.d}</p>
                {gym ? (
                  <>
                    <Dumbbell size={14} className="mx-auto my-1.5 text-amber-400" />
                    <p className="text-[10px] sm:text-xs font-bold leading-tight">{w.gym}</p>
                    <p className="text-[9px] sm:text-[10px] text-gray-400 leading-tight mt-0.5 hidden sm:block">{w.what}</p>
                    <p className="text-[9px] sm:text-[10px] text-amber-300 leading-tight mt-1 hidden sm:block">{w.extra}</p>
                  </>
                ) : (
                  <>
                    <Footprints size={14} className="mx-auto my-1.5 text-gray-400" />
                    <p className="text-[10px] sm:text-xs font-semibold leading-tight">Rest</p>
                    <p className="text-[9px] sm:text-[10px] text-gray-400 leading-tight mt-1 hidden sm:block">{w.extra}</p>
                  </>
                )}
                <p className={`text-[9px] sm:text-[10px] tabular-nums mt-1 ${gym ? 'text-gray-400' : 'text-gray-400'}`}>
                  {(gym ? TARGETS.training : TARGETS.rest).kcal.toLocaleString()}
                </p>
                {w.weeklyVit && <Pill size={11} className="mx-auto mt-1 text-emerald-400" aria-label="B9 + B12 today" />}
              </button>
            );
          })}
        </div>
        <div className="mt-4 bg-emerald-50 rounded-xl p-3 flex gap-2.5 items-start">
          <Pill size={16} className="text-emerald-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-900 leading-relaxed">
            <strong>Every morning</strong> with coffee #1: vitamin D + vitamin C.
            <strong> Sunday</strong>: + B9 and B12. <strong>Every day</strong>: 2 coffees, 7:30 and after lunch.
          </p>
        </div>
        <p className="text-[11px] text-gray-400 mt-3">
          Cheat nights (sushi or japonais à volonté) go on a Friday, Saturday or Sunday night, in place of that night's dinner.
          They're in the occasions, step 3.
        </p>
      </Card>

      {/* 3. Sample days */}
      <Card id="days">
        <SectionTitle step={3} icon={Utensils} title="A day of eating"
          sub="Matt's plan had a set daily structure, plus game plans for eating out. Here are yours, with totals that actually add up." />
        <div className="space-y-3 mb-4">
          {[['week', 'Your week'], ['event', 'Occasions']].map(([group, label]) => (
            <div key={group}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">{label}</p>
              <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {Object.entries(DAYS).filter(([, d]) => (d.group || 'week') === group).map(([key, d]) => (
                  <button key={key} data-day={key} onClick={() => setDayTab(key)}
                    className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-bold transition-all ${
                      dayTab === key
                        ? (group === 'event' ? 'bg-amber-500 text-white shadow-md' : 'bg-gray-900 text-white shadow-md')
                        : (group === 'event' ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-gray-50 text-gray-500 hover:bg-gray-100')}`}>
                    {d.tab}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="text-sm font-bold text-gray-900 mb-3">{day.title}</p>
        {day.note && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3 flex gap-2.5">
            <Info size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-900 leading-relaxed">{day.note}</p>
          </div>
        )}
        <ol className="space-y-2 mb-4">
          {day.meals.map(([time, label, items, alt]) => {
            const t = totals([[time, label, items]]);
            const a = alt && totals([[time, label, alt]]);
            const isGym = items.length === 0;
            return (
              <li key={time + label} className={`flex gap-3 rounded-xl p-3 ${isGym ? 'bg-gray-900 text-white' : 'bg-gray-50'}`}>
                <span className={`w-11 flex-shrink-0 text-xs font-bold tabular-nums ${isGym ? 'text-amber-400' : 'text-gray-400'}`}>{time}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className={`text-sm font-bold ${isGym ? 'text-white' : 'text-gray-900'}`}>{label}</p>
                    {!isGym && (
                      <p className="text-[11px] tabular-nums text-gray-500 whitespace-nowrap">
                        {t.kcal} kcal · <span className="text-emerald-600 font-semibold">{t.p} g P</span>
                      </p>
                    )}
                  </div>
                  {!isGym && (
                    <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{foodList(items)}</p>
                  )}
                  {a && (
                    <p className="text-xs text-gray-500 mt-1.5 pt-1.5 border-t border-dashed border-gray-200 leading-relaxed">
                      <span className="font-bold text-amber-600">or </span>{foodList(alt)}
                      <span className="tabular-nums whitespace-nowrap"> · {a.kcal} kcal · <span className="text-emerald-600 font-semibold">{a.p} g P</span></span>
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <MacroRow t={dayTotals} target={TARGETS[day.type]} />
        {day.guide && (
          <div className="mt-4 border border-gray-100 rounded-xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3">What to pick</p>
            <Ticks items={[
              ...day.guide.pick.map((t) => ['yes', t]),
              ...day.guide.easy.map((t) => ['maybe', t]),
              ...day.guide.skip.map((t) => ['no', t]),
            ]} />
            <p className="text-[11px] text-gray-400 mt-3">
              ✓ go for it · ○ go easy · ✗ skip. On occasions, ~105 g protein is enough: Carter's rule for Matt's nights out was "prioritise protein, don't stress the exact number".
            </p>
          </div>
        )}
      </Card>

      {/* 4. Favourites */}
      <Card id="favourites">
        <SectionTitle step={4} icon={Pizza} title="Your favourites, structured"
          sub="Matt kept Jersey Mike's, BBQ and burgers. The trick was knowing exactly what to order." />
        <div className="grid sm:grid-cols-2 gap-3">
          {FAVOURITES.map((fav) => {
            const Icon = fav.icon;
            return (
              <div key={fav.name} className="border border-gray-100 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Icon size={16} className="text-amber-500" />
                  <p className="font-bold text-gray-900">{fav.name}</p>
                </div>
                <p className="text-[11px] font-semibold text-amber-600 mb-2">{fav.when}</p>
                <p className="text-sm text-gray-700 flex gap-1.5 mb-1.5">
                  <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0 mt-0.5" />{fav.order}
                </p>
                <p className="text-xs font-bold text-gray-900 tabular-nums mb-2 ml-5">{fav.numbers}</p>
                <p className="text-xs text-gray-500 flex gap-1.5">
                  <XCircle size={14} className="text-rose-400 flex-shrink-0 mt-0.5" />{fav.skip}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 5. Vitamins */}
      <Card id="vitamins">
        <SectionTitle step={5} icon={Pill} title="Vitamins"
          sub="About 0 kcal, so they don't touch your numbers. They're written into every day in step 3 so you don't forget." />
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="border border-gray-100 rounded-xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 mb-2">Every morning · with coffee #1</p>
            <ul className="space-y-1.5 text-sm text-gray-700">
              <li className="flex gap-2"><Pill size={14} className="text-emerald-500 flex-shrink-0 mt-0.5" /><span><strong className="text-gray-900">Vitamin D</strong>: 1 filament</span></li>
              <li className="flex gap-2"><Pill size={14} className="text-emerald-500 flex-shrink-0 mt-0.5" /><span><strong className="text-gray-900">Vitamin C</strong>: 1 à croquer</span></li>
            </ul>
          </div>
          <div className="border border-gray-100 rounded-xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 mb-2">Once a week · Sunday morning</p>
            <ul className="space-y-1.5 text-sm text-gray-700">
              <li className="flex gap-2"><Pill size={14} className="text-emerald-500 flex-shrink-0 mt-0.5" /><span><strong className="text-gray-900">B9</strong> (acide folique)</span></li>
              <li className="flex gap-2"><Pill size={14} className="text-emerald-500 flex-shrink-0 mt-0.5" /><span><strong className="text-gray-900">B12</strong></span></li>
            </ul>
          </div>
        </div>
        <ul className="mt-4 space-y-2 text-sm text-gray-600">
          <li>Vitamin D absorbs better with a bit of food (it's fat-soluble), so take it with the digestive when you have one. On the other days, with the coffee is fine: taking it every day matters more.</li>
          <li>Sunday is your B9 + B12 day: a fixed day is how you don't forget. Missed it? Take it on Monday, don't double up.</li>
          <li>Stick to the dose on the box, or what your doctor or pharmacist told you.</li>
        </ul>
      </Card>

      {/* 6. Sunday night */}
      <Card id="sunday" className="border-indigo-100">
        <SectionTitle step={6} icon={Moon} title="Sunday night game plan"
          sub="Matt had a drinking game plan for nights out, because that's where he used to fall off. Yours is Sunday night." />
        <ol className="space-y-2.5 text-sm text-gray-700">
          {[
            ['It\'s planned, not a cheat.', '1 small bag of chips + 1 mini Magnum ≈ 300 kcal, already counted in your Sunday.'],
            ['Buy single-serve packs only.', 'The family bag is how 300 kcal turns into 900.'],
            ['Bowl, sofa, no bag in your lap.', 'Pour it, put the rest away, then sit down.'],
            ['Protein first.', 'By the treat you\'ve had ~125 g of protein (the half chicken does most of it), so you\'re not starving for it.'],
            ['Sushi or buffet instead?', 'Swap the poulet rôti and the treat for sushi night or a japonais à volonté. Both are in the occasions (step 3).'],
            ['If it goes over, nothing happens.', 'No guilt, no "Monday reset". Monday is a normal rest day.'],
          ].map(([k, v], i) => (
            <li key={k} className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
              <span><strong className="text-gray-900">{k}</strong> {v}</span>
            </li>
          ))}
        </ol>
      </Card>

      {/* 7. Cardio */}
      <Card id="cardio">
        <SectionTitle step={7} icon={Footprints} title="Cardio: almost none" sub="Matt did 10k steps and an optional 20-minute incline walk. No running, no HIIT." />
        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <div className="bg-emerald-50 rounded-xl p-4">
            <p className="font-bold text-emerald-900">10k steps, every day</p>
            <p className="text-emerald-800/80 text-xs mt-1">You already do it. ≈ 350-400 kcal a day, zero extra hunger.</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="font-bold text-gray-900">Optional: 20 min zone 2</p>
            <p className="text-gray-500 text-xs mt-1">Incline treadmill after lifting, at a pace where you can still talk.</p>
          </div>
          <div className="bg-rose-50 rounded-xl p-4">
            <p className="font-bold text-rose-900">Skip hard cardio</p>
            <p className="text-rose-800/80 text-xs mt-1">It burns more, then makes you hungrier and you eat it back.</p>
          </div>
        </div>
      </Card>

      {/* 8. Training */}
      <Card id="training">
        <SectionTitle step={8} icon={Dumbbell} title="Training: 3 × 45 min, low volume"
          sub="Matt got stronger on every lift in a deficit by doing less, not more." />
        <TrainingProgram />
        <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700 space-y-2">
          <p><strong className="text-gray-900">How to progress.</strong> Pick a weight where you reach the bottom of the rep range with 1-2 reps left.
            Add reps each session. When every set hits the top of the range, add the smallest step (+1 to 2 kg, or the next dumbbell).</p>
          <p><strong className="text-gray-900">Log every session</strong> in Exercise → Gym → Working Weight. If most lifts go up, you're keeping your muscle.</p>
          <p><strong className="text-gray-900">Abs:</strong> the cable crunches make them thicker, but only the diet makes them visible.</p>
        </div>
      </Card>

      {/* 9. Check-ins */}
      <Card id="checkin">
        <SectionTitle step={9} icon={TrendingDown} title="Weekly check-in" sub="This is what corrects the calorie guess from Step 1." />
        <ul className="space-y-2 text-sm text-gray-700 mb-4">
          <li><strong className="text-gray-900">Weigh every morning</strong>, after the toilet, before food. Only the 7-day average counts.</li>
          <li><strong className="text-gray-900">Every Sunday</strong>: waist at the belly button, and photos every 2 weeks (same light, same time).</li>
        </ul>
        <div className="grid sm:grid-cols-3 gap-2 text-sm">
          <div className="bg-emerald-50 rounded-xl p-3"><p className="font-bold text-emerald-900">−0.3 to −0.7 kg/week</p><p className="text-xs text-emerald-800/80 mt-1">Perfect. Change nothing.</p></div>
          <div className="bg-amber-50 rounded-xl p-3"><p className="font-bold text-amber-900">Less than −0.2 for 2 weeks</p><p className="text-xs text-amber-800/80 mt-1">Add the optional 20 min zone 2 walks (Step 7) before eating less. Or have the Sunday treat on another night.</p></div>
          <div className="bg-rose-50 rounded-xl p-3"><p className="font-bold text-rose-900">Faster than −0.8 kg/week</p><p className="text-xs text-rose-800/80 mt-1">You burn more than 2,000. Add 150-300 kcal: allumettes back to 250 g, a 2nd bar after training. Losing too fast costs muscle.</p></div>
        </div>
      </Card>

      {/* 10. Reality check */}
      <Card id="goal">
        <SectionTitle step={10} icon={Scale} title="About 62 kg, 12% and jacked" sub="Worth knowing before you start, so you don't chase the wrong number." />
        <div className="space-y-2 text-sm text-gray-700 leading-relaxed">
          <p>62 kg at 12% body fat means about <strong className="text-gray-900">54.5 kg of lean mass</strong>.</p>
          <p>If you're around <strong className="text-gray-900">20% fat now</strong>, you have ~55 kg of lean mass and you'll land at 12% right around
            62-63 kg, as long as you keep your muscle. If you're closer to <strong className="text-gray-900">17-18%</strong>, you'll hit 12% at about 64 kg.
            Stop there: going down to 62 would mean losing muscle.</p>
          <p><strong className="text-gray-900">The real goal is your abs and your waist, not the scale.</strong> Getting lean makes you look bigger.
            The extra size comes after, with a slow lean bulk once you're at 12%.</p>
        </div>
      </Card>

      {/* 11. Mindset */}
      <Card id="rules">
        <SectionTitle step={11} icon={Brain} title="The rules that make it stick" sub="Why Matt could keep going for 90 days instead of 10." />
        <div className="grid sm:grid-cols-2 gap-3">
          {MINDSET.map(([k, v]) => (
            <div key={k} className="flex gap-2.5">
              <Target size={15} className="text-amber-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-gray-700"><strong className="text-gray-900">{k}.</strong> {v}</p>
            </div>
          ))}
        </div>
      </Card>

      <p className="text-center text-[11px] text-gray-400 px-4">
        Calories are approximate (±10%) and vary by country and brand. Scan the real packets with the Food Scanner to log them exactly.
      </p>

      <Lightbox src={zoom} onClose={() => setZoom(null)} />
    </motion.div>
  );
}
