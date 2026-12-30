/** Who and what is out there. The models are free ones (CC0) from mint.gg, made light for the browser. */
export const PEOPLE = {
  india: ['indian', 'sari', 'anu', 'arjun', 'indian', 'sari', 'noor', 'kai', 'grandma', 'doctor', 'post'],
  west: ['hello', 'ceo', 'mia', 'kai', 'dad', 'mom', 'grandpa', 'grandma', 'teena', 'teeno', 'boy', 'girl', 'leo', 'zoe', 'lena', 'max', 'painter', 'chef', 'mail'],
  east: ['kai', 'mia', 'gamer', 'rain', 'hello', 'ceo', 'teena', 'teacher', 'boy', 'ada', 'doctor', 'waiter'],
  gulf: ['omar', 'noor', 'omar', 'noor', 'hello', 'pilot', 'ceo', 'indian', 'leo', 'mia'],
  world: ['hello', 'ceo', 'mia', 'kai', 'dad', 'mom', 'grandpa', 'grandma', 'indian', 'sari', 'leo', 'zoe', 'ada', 'omar', 'noor', 'anu', 'arjun', 'teena', 'teeno', 'boy', 'girl', 'kid', 'chef', 'doctor', 'waiter', 'teacher', 'gamer', 'cop', 'post', 'mail', 'painter', 'rain', 'pilot', 'fixer', 'lena', 'max'],
} as const;
export type Crowd = keyof typeof PEOPLE;
export const ROBOTS = ['cute-companion-robot', 'cute-pink-robot', 'cute-robot-character', 'chibi-robot-character', 'child-humanoid-robot', 'robot-mascot-character', 'reception-greeter-robot', 'sidewalk-delivery-robot'];
export const PETS = ['dog', 'puppy', 'pug', 'kitten', 'kitty', 'dog', 'puppy', 'robot-dog', 'pig', 'goat', 'turtle', 'raccoon'];
/** Who lives in the open: in the hills around the dam, and in the parks of each part of the world. */
export const HILLS = ['deer', 'bear', 'wolf', 'fox', 'raccoon', 'owl', 'deer', 'squirrel', 'alpaca', 'goat', 'elephant', 'giraffe', 'zebra', 'lion', 'rhino', 'hippo', 'leopard', 'gorilla', 'american-bison', 'cartoon-moose', 'cheetah', 'cartoon-horse', 'woolly-sheep', 'ostrich', 'cartoon-polar-bear', 'brown-lop-rabbit'];
/** One of each for the four yards of a zoo. */
export const ZOO = [['lion', 'elephant', 'giraffe', 'pink-flamingo'], ['panda', 'cartoon-polar-bear', 'zebra', 'penguin'], ['tiger', 'rhino', 'orangutan', 'ostrich'], ['leopard', 'hippo', 'kangaroo', 'cartoon-lemur'], ['cheetah', 'gorilla', 'camel', 'crocodile'], ['bear', 'american-bison', 'koala', 'white-swan']];
/** Birds that sit and walk about: in parks, on squares, at the water. */
export const BIRDS: Record<Crowd, string[]> = {
  india: ['green-parrot', 'peacock', 'common-kingfisher', 'great-hornbill', 'city-pigeon'], west: ['city-pigeon', 'robin', 'farm-duck', 'white-swan', 'seagull', 'grey-heron'], east: ['pet-cockatoo', 'farm-duck', 'grey-heron', 'white-stork', 'city-pigeon'], gulf: ['pink-flamingo', 'perched-bald-eagle', 'city-pigeon'], world: ['city-pigeon', 'scarlet-macaw', 'toucan', 'pink-flamingo', 'white-swan', 'brown-pelican', 'farm-duck'],
};
export const WILD: Record<Crowd, string[]> = {
  india: ['peacock', 'elephant', 'cow', 'monkey', 'tiger', 'goat'], west: ['squirrel', 'fox', 'deer', 'owl', 'raccoon', 'hamster'], east: ['panda', 'red-panda', 'monkey', 'deer', 'turtle', 'kitty'], gulf: ['camel', 'goat', 'camel', 'kitten'], world: ['squirrel', 'deer', 'fox', 'owl', 'penguin', 'koala', 'kangaroo', 'raccoon'],
};
/** Children are smaller. */
export const SIZE: Record<string, number> = { baby: 0.62, boy: 0.82, girl: 0.82, kid: 0.78, ada: 0.8, anu: 0.8, arjun: 0.8, rain: 0.74, teena: 0.94, teeno: 0.95, grandma: 0.94 };

/** How long a vehicle is, how often it comes by, how fast it likes to go. */
export interface Ride { long: number; often: number; pace: number; rider?: string[] }
const car = (long: number, often: number, pace = 5.4): Ride => ({ long, often, pace });
export const RIDES: Record<string, Ride> = {
  'c-taxi': car(1.7, 20), 'red-sports-car': car(1.84, 4, 7), supercar: car(1.84, 2, 7.4), 'yellow-sports-car': car(1.84, 2, 7), 'white-sports-car': car(1.84, 2, 7), 'electric-hypercar': car(1.9, 2, 7.6), 'grand-tourer-coupe': car(1.9, 2, 6.4), 'luxury-coupe': car(1.93, 3), 'red-convertible-car': car(1.8, 3), 'luxury-convertible': car(1.93, 2), 'pink-convertible-car': car(1.93, 2), 'muscle-car-convertible': car(1.93, 2),
  'white-luxury-suv': car(1.93, 4), 'black-suv': car(1.93, 4), 'blue-electric-suv': car(1.84, 4), 'red-hot-hatchback': car(1.66, 4), 'teal-compact-hatchback': car(1.66, 4), 'cream-hatchback-car': car(1.66, 3), 'navy-blue-luxury-sedan': car(2.02, 4), 'white-electric-car': car(1.93, 4), 'white-stretch-limousine': car(2.94, 1, 4.6), 'electric-pickup-truck': car(2.1, 3), 'c-blue-car': car(1.66, 2), 'c-camper-van': car(1.84, 2, 4.6),
  'semi-truck-with-trailer': car(3.86, 1, 4), 'white-box-truck': car(2.58, 2, 4.4), 'cement-mixer-truck': car(2.67, 1, 4), 'backhoe-loader': car(2.4, 0.6, 3), 'dump-truck': car(2.58, 1, 3.8), 'c-garbage-truck': car(2.4, 1.6, 3), 'street-sweeper-truck': car(1.75, 0.8, 2.4), 'roll-off-dumpster-truck': car(2.6, 0.6, 3.8), 'red-fire-truck': car(3, 0.6, 7), 'plumber-work-van': car(1.95, 1.2), 'food-truck': car(2.4, 1, 4), 'c-delivery-van': car(1.84, 2.4), 'c-ambulance': car(1.93, 1, 7.6), 'c-police-car': car(1.75, 2, 6.6),
  'red-double-decker-bus': car(2.76, 1, 4.4), 'indian-state-transport-bus': car(2.76, 0, 4.6), 'c-school-bus': car(2.58, 1.2, 4.2), 'c-city-bus': car(2.58, 2.6, 4.4), 'modern-light-rail-tram': car(5, 0.5, 4), 'istanbul-nostalgic-tram': car(2.8, 0.4, 3.6), 'c-auto-rickshaw': car(1.38, 0.4, 4.6),
  'black-and-white-police-car': car(1.9, 0, 6.6), 'european-police-car': car(1.75, 0, 6.6), 'indian-police-car': car(1.9, 0, 6), 'japanese-style-police-car': car(1.9, 0, 6.4), 'police-suv': car(1.93, 0, 6.4), 'police-motorcycle': { long: 1.15, often: 0, pace: 7, rider: ['cop'] }, 'military-utility-4x4': car(2, 0.5, 5), 'military-cargo-truck': car(2.7, 0.5, 4.4), 'container-truck': car(3.9, 1.6, 4),
  'delivery-rider-on-scooter': car(1, 2, 5.6), 'motorcycle-taxi-with-rider': car(1.1, 1, 6), 'cyclist-riding-road-bike': car(1, 1.6, 3.8), 'woman-riding-a-bicycle': car(1, 1.6, 2.8),
  'red-sport-bike-motorcycle': { long: 1.1, often: 1.4, pace: 8, rider: ['racer'] }, 'blue-sport-bike-motorcycle': { long: 1.1, often: 1.4, pace: 8, rider: ['racer'] }, 'adventure-touring-motorcycle': { long: 1.2, often: 1.2, pace: 6.4, rider: ['cross'] }, 'black-cruiser-motorcycle': { long: 1.2, often: 1.2, pace: 5.6, rider: ['dad', 'leo'] }, 'chopper-motorcycle': { long: 1.25, often: 0.8, pace: 5.6, rider: ['max', 'dad'] }, 'scrambler-motorcycle': { long: 1.1, often: 0.8, pace: 6, rider: ['kai', 'mia'] }, 'orange-dirt-bike': { long: 1.1, often: 0.6, pace: 6.4, rider: ['cross'] }, 'mint-green-retro-scooter': { long: 0.95, often: 1.4, pace: 5, rider: ['mia', 'zoe', 'lena'] },
};
/** What there is more of in a part of the world. */
const MORE: Record<Crowd, Record<string, number>> = {
  india: { 'c-auto-rickshaw': 16, 'indian-state-transport-bus': 5, 'mint-green-retro-scooter': 6, 'motorcycle-taxi-with-rider': 5, 'c-taxi': 5 },
  gulf: { 'white-luxury-suv': 10, 'electric-hypercar': 6, supercar: 6, 'red-sports-car': 6, 'white-stretch-limousine': 3, 'c-taxi': 7 },
  east: { 'modern-light-rail-tram': 2, 'white-electric-car': 8, 'delivery-rider-on-scooter': 7, 'cyclist-riding-road-bike': 4, 'c-taxi': 8 },
  west: { 'red-double-decker-bus': 4, 'istanbul-nostalgic-tram': 2, 'woman-riding-a-bicycle': 6, 'cyclist-riding-road-bike': 5, 'c-taxi': 7 },
  world: {},
};
const names = Object.keys(RIDES);
export function rideOf(crowd: Crowd, luck: number) {
  const often = names.map((name) => MORE[crowd][name] ?? RIDES[name].often);
  let left = luck * often.reduce((a, b) => a + b, 0);
  return names.find((_, n) => (left -= often[n]) <= 0) ?? 'c-taxi';
}
/** What stands in the owner's garage. */
export const GARAGE: [string, string][] = [
  ['red-sports-car', 'Red sports car'], ['supercar', 'Orange supercar'], ['electric-hypercar', 'Electric hypercar'], ['yellow-sports-car', 'Yellow sports car'], ['white-sports-car', 'White sports car'], ['grand-tourer-coupe', 'Grand tourer'], ['luxury-coupe', 'Luxury coupe'], ['luxury-convertible', 'Open-top, cream'], ['red-convertible-car', 'Open-top, red'], ['muscle-car-convertible', 'Muscle car'], ['black-suv', 'Black SUV'], ['white-luxury-suv', 'White SUV'], ['navy-blue-luxury-sedan', 'Luxury sedan'], ['red-hot-hatchback', 'Hot hatch'], ['electric-pickup-truck', 'Electric pickup'], ['red-sport-bike-motorcycle', 'Sport bike'], ['adventure-touring-motorcycle', 'Adventure bike'], ['black-cruiser-motorcycle', 'Cruiser'],
];
/** The far shapes: many kinds share one, nobody can tell from there. */
const FAR_PEOPLE = ['hello', 'mia', 'kai', 'sari', 'mom', 'leo'];
const FAR_RIDES = ['c-taxi', 'black-suv', 'white-luxury-suv', 'red-hot-hatchback', 'teal-compact-hatchback', 'white-sports-car', 'red-sports-car', 'c-city-bus', 'c-school-bus'];
const known = new Map<string, string>();
export function farOf(name: string) {
  let far = known.get(name);
  if (far) return far;
  const ride = RIDES[name];
  if (ride && !/military|police|container/.test(name)) far = FAR_RIDES.includes(name) ? name : ride.long < 1.3 ? 'red-sport-bike-motorcycle' : /truck|loader/.test(name) ? 'white-box-truck' : /bus|tram|van/.test(name) ? (name.length % 2 ? 'c-city-bus' : 'c-school-bus') : FAR_RIDES[1 + (name.length % 6)];
  else far = FAR_PEOPLE.includes(name) ? name : (PEOPLE.world as readonly string[]).includes(name) ? FAR_PEOPLE[name.length % FAR_PEOPLE.length] : '';
  known.set(name, (far = `${far || name}.f`));
  return far;
}

/** Houses of prayer, from everywhere and next to each other. */
export const HOLY: Record<string, [string, string]> = {
  'meenakshi-temple-madurai': ['Meenakshi temple', 'Hindu'], 'south-indian-hindu-temple': ['South Indian temple', 'Hindu'], 'tirupati-balaji-temple': ['Tirupati Balaji temple', 'Hindu'], 'jagannath-temple-puri': ['Jagannath temple', 'Hindu'], 'golden-temple': ['Golden Temple', 'Sikh'], 'sikh-gurdwara': ['Gurdwara', 'Sikh'], 'jain-marble-temple': ['Marble temple', 'Jain'], 'badshahi-mosque': ['Badshahi mosque', 'Muslim'], 'blue-mosque': ['Blue mosque', 'Muslim'], 'domed-stone-mosque': ['Stone mosque', 'Muslim'], 'modern-minimalist-mosque': ['White mosque', 'Muslim'], 'notre-dame-cathedral': ['Notre-Dame', 'Christian'], 'gothic-stone-cathedral': ['Cathedral', 'Christian'], 'white-wooden-chapel': ['Chapel', 'Christian'], 'baroque-church': ['Baroque church', 'Christian'], 'saint-basils-cathedral': ["Saint Basil's", 'Christian'], 'historic-synagogue': ['Synagogue', 'Jewish'], 'thai-temple': ['Thai temple', 'Buddhist'], 'wat-arun-temple': ['Wat Arun', 'Buddhist'], 'shwedagon-pagoda': ['Shwedagon pagoda', 'Buddhist'], 'japanese-buddhist-temple': ['Japanese temple', 'Buddhist'], 'shinto-shrine': ['Shinto shrine', 'Shinto'], 'chinese-buddhist-temple': ['Chinese temple', 'Buddhist'], 'big-wild-goose-pagoda': ['Goose pagoda', 'Buddhist'], 'sanchi-stupa': ['Great stupa', 'Buddhist'], 'temple-of-heaven': ['Temple of Heaven', 'Taoist'], 'nepali-pagoda-temple': ['Nepali pagoda', 'Hindu'],
};
/** What each city has besides its landmarks and houses. */
export const EXTRA: Record<string, string[]> = {
  newyork: ['white-wooden-chapel', 'historic-synagogue', 'department-store', 'modern-shopping-mall', 'grand-central-terminal', 'hospital-building'],
  hyderabad: ['south-indian-hindu-temple', 'badshahi-mosque', 'sikh-gurdwara', 'baroque-church', 'indian-railway-station', 'shopping-mall-building', 'cricket-stadium', 'hospital-building', 'modern-school-building', 'petrol-pump-station'],
  india: ['tirumala', 'hawa-mahal', 'gateway-of-india', 'mysore-palace', 'hampi-stone-chariot', 'qutub-minar', 'meenakshi-temple-madurai', 'golden-temple', 'jagannath-temple-puri', 'tirupati-balaji-temple', 'jain-marble-temple', 'sanchi-stupa', 'domed-stone-mosque', 'gothic-stone-cathedral', 'indian-railway-station', 'cricket-stadium', 'bus-station', 'strip-mall'],
  london: ['gothic-stone-cathedral', 'modern-minimalist-mosque', 'south-indian-hindu-temple', 'brick-train-station', 'football-stadium', 'department-store'], amsterdam: ['white-wooden-chapel', 'historic-synagogue', 'brick-train-station', 'corner-cafe-building', 'supermarket-building'],
  sanfrancisco: ['chinese-buddhist-temple', 'baroque-church', 'bus-station', 'strip-mall', 'pizza-restaurant-building'], berlin: ['baroque-church', 'historic-synagogue', 'grand-central-terminal', 'football-stadium', 'shopping-mall-building'], barcelona: ['gothic-stone-cathedral', 'football-stadium', 'ice-cream-shop', 'brick-train-station', 'modern-shopping-mall'],
  toronto: ['sikh-gurdwara', 'white-wooden-chapel', 'nepali-pagoda-temple', 'bus-station', 'modern-shopping-mall', 'hospital-building'], tokyo: ['snowy-mountain-peak', 'shinto-shrine', 'japanese-buddhist-temple', 'modern-shopping-mall', 'grand-central-terminal', 'department-store'], singapore: ['south-indian-hindu-temple', 'modern-minimalist-mosque', 'chinese-buddhist-temple', 'thai-temple', 'modern-shopping-mall', 'bus-station'],
  hongkong: ['chinese-buddhist-temple', 'temple-of-heaven', 'shopping-mall-building', 'department-store'], sydney: ['desert-sandstone-rock', 'gothic-stone-cathedral', 'cricket-stadium', 'ice-cream-shop', 'supermarket-building', 'shwedagon-pagoda'], dubai: ['modern-minimalist-mosque', 'blue-mosque', 'domed-stone-mosque', 'south-indian-hindu-temple', 'modern-shopping-mall', 'shopping-mall-building', 'petrol-pump-station'],
  shanghai: ['big-wild-goose-pagoda', 'temple-of-heaven', 'modern-shopping-mall', 'grand-central-terminal'], seoul: ['japanese-buddhist-temple', 'white-wooden-chapel', 'department-store', 'bus-station'], shenzhen: ['chinese-buddhist-temple', 'modern-shopping-mall', 'shopping-mall-building', 'modern-school-building'],
  wonders: ['petra-treasury-facade', 'machu-picchu-ruins', 'chichen-itza-pyramid', 'taj-mahal-with-gardens', 'roman-colosseum', 'stonehenge-stone-circle', 'angkor-wat-temple', 'moai', 'notre-dame-cathedral', 'saint-basils-cathedral', 'wat-arun-temple', 'shwedagon-pagoda', 'blue-mosque', 'thai-temple', 'nepali-pagoda-temple', 'brick-train-station'],
};
/** Behind a gate and a hedge: the quiet streets with the large houses. */
export const VILLAS = ['luxury-mansion', 'modern-minimalist-villa', 'modern-two-story-house', 'classic-villa-house', 'cliffside-modern-house', 'modern-glass-house', 'indian-haveli-mansion', 'kerala-style-house'];
/** What stands in a park, next to the trees. */
export const FUN = ['ferris-wheel', 'carousel', 'childrens-playground-set', 'white-wooden-gazebo', 'stone-garden-fountain', 'rocky-waterfall'];
/** The high streets: every part of the world has its own kitchen, and a few of the others. */
export const SHOPS: Record<Crowd, string[]> = {
  india: ['roadside-dhaba-restaurant', 'indian-kirana-grocery-shop', 'chinese-restaurant', 'pharmacy-store-building', 'pizza-restaurant-building', 'barber-shop-building', 'modern-coffee-shop', 'brick-bakery-shop'],
  west: ['english-pub', 'brick-bakery-shop', 'pizza-restaurant-building', 'modern-coffee-shop', 'bookstore-storefront', 'flower-shop-storefront', 'seafood-shack-restaurant', 'corner-grocery-store', 'roadside-dhaba-restaurant', 'donut-shop'],
  east: ['japanese-ramen-shop', 'chinese-restaurant', 'convenience-store-building', 'modern-coffee-shop', 'fast-food-restaurant', 'bookstore-storefront', 'seafood-shack-restaurant', 'pharmacy-store-building'],
  gulf: ['restaurant-building', 'modern-coffee-shop', 'roadside-dhaba-restaurant', 'convenience-store-building', 'pharmacy-store-building', 'chinese-restaurant', 'donut-shop', 'barber-shop-building'],
  world: ['pizza-restaurant-building', 'chinese-restaurant', 'japanese-ramen-shop', 'roadside-dhaba-restaurant', 'fast-food-restaurant', 'donut-shop', 'brick-bakery-shop', 'corner-grocery-store', 'flower-shop-storefront', 'english-pub', 'modern-coffee-shop', 'seafood-shack-restaurant'],
};
export const CARTS: Record<Crowd, string[]> = { india: ['indian-street-food-cart', 'indian-tea-stall'], gulf: ['indian-tea-stall', 'street-food-kiosk'], west: ['street-food-cart', 'street-food-kiosk'], east: ['street-food-kiosk', 'street-food-cart'], world: ['street-food-cart', 'indian-street-food-cart', 'street-food-kiosk'] };
/** Once in every city. */
export const EVERYWHERE = ['shops', 'hotel-building', 'civic', 'site', 'shops', 'modern-gas-station', 'trades', 'movie-theater-building', 'zoo', 'police', 'shops', 'forest', 'base'];
/** Four on one block, each with the size it has to have there. */
export const CIVIC: [string, number][] = [['neoclassical-bank-building', 0.49], ['courthouse-building', 0.56], ['police-station-building', 0.49], ['brick-fire-station', 0.62]];
export const TRADES: [string, number][] = [['public-library-building', 0.56], ['laundromat-building', 0.95], ['car-wash-building', 0.6], ['car-mechanic-workshop', 0.92]];
export const SITES = ['skyscraper-under-construction', 'building-under-construction', 'low-poly-construction-site'];
/** Those who keep the city going. */
export const WORKERS = ['garbage-collector-worker', 'street-sweeper-worker', 'low-poly-construction-worker', 'electrician-character', 'cartoon-mechanic-character', 'cartoon-plumber-character', 'gardener-character', 'low-poly-firefighter', 'builder', 'fixer', 'post', 'mail'];
/** What it says over the door. */
export const SIGNS: Record<string, string> = {
  'neoclassical-bank-building': 'Bank', 'courthouse-building': 'Post office', 'police-station-building': 'Police', 'brick-fire-station': 'Fire station', 'public-library-building': 'Library', 'laundromat-building': 'Laundry', 'car-wash-building': 'Car wash', 'car-mechanic-workshop': 'Garage', 'hotel-building': 'Hotel', 'modern-gas-station': 'Fuel', 'petrol-pump-station': 'Fuel', 'movie-theater-building': 'Cinema',
  'brick-bakery-shop': 'Bakery', 'chinese-restaurant': 'Chinese kitchen', 'english-pub': 'Pub', 'fast-food-restaurant': 'Burgers', 'japanese-ramen-shop': 'Ramen', 'pizza-restaurant-building': 'Pizza', 'restaurant-building': 'Grill house', 'roadside-dhaba-restaurant': 'Indian dhaba', 'seafood-shack-restaurant': 'Seafood', 'corner-grocery-store': 'Deli', 'indian-kirana-grocery-shop': 'Kirana store', 'flower-shop-storefront': 'Flowers', 'bookstore-storefront': 'Books', 'donut-shop': 'Donuts', 'modern-coffee-shop': 'Coffee', 'pharmacy-store-building': 'Pharmacy', 'convenience-store-building': 'Corner shop', 'barber-shop-building': 'Barber', 'ice-cream-shop': 'Ice cream', 'corner-cafe-building': 'Café',
  'department-store': 'Department store', 'modern-shopping-mall': 'Shopping mall', 'shopping-mall-building': 'Shopping mall', 'strip-mall': 'Shops', 'supermarket-building': 'Supermarket', 'grand-central-terminal': 'Grand station', 'indian-railway-station': 'Railway station', 'brick-train-station': 'Train station', 'bus-station': 'Bus station', 'hospital-building': 'Hospital', 'modern-school-building': 'School', 'rocket-launch-pad': 'Space centre', 'astronomical-observatory-dome': 'Observatory', 'cricket-stadium': 'Cricket ground', 'football-stadium': 'Football ground',
  'military-base-diorama': 'Army base', 'military-checkpoint': 'Gate of your base',
  'skyscraper-under-construction': 'Building site', 'building-under-construction': 'Building site', 'low-poly-construction-site': 'Building site',
  'petra-treasury-facade': 'Petra', 'machu-picchu-ruins': 'Machu Picchu', 'chichen-itza-pyramid': 'Chichén Itzá', 'taj-mahal-with-gardens': 'Taj Mahal', 'roman-colosseum': 'Colosseum', 'stonehenge-stone-circle': 'Stonehenge', 'angkor-wat-temple': 'Angkor Wat', 'moai-stone-statue': 'Easter Island',
  'hawa-mahal': 'Hawa Mahal', 'gateway-of-india': 'Gateway of India', 'mysore-palace': 'Mysore Palace', 'hampi-stone-chariot': 'Hampi chariot', 'qutub-minar': 'Qutub Minar', 'snowy-mountain-peak': 'Mount Fuji', 'desert-sandstone-rock': 'Uluru',
};

/** The owner's hangar. */
export const HANGAR: [string, string][] = [
  ['sightseeing-tour-helicopter', 'Your helicopter'], ['private-business-jet', 'Private jet'], ['double-deck-superjumbo-airliner', 'Double-deck jumbo'], ['commercial-passenger-airliner', 'Big airliner'], ['red-passenger-airliner', 'Red airliner'], ['seaplane-with-floats', 'Seaplane'], ['cartoon-biplane', 'Biplane'], ['white-glider-sailplane', 'Glider'],
];
/** Things that are too small to be worth many corners. */
export const SMALL = new Set(['street-traffic-light', 'orange-traffic-cone', 'road-barricade', 'sandbag-wall-barricade', 'police-motorcycle', 'metal-bus-stop-shelter', 'subway-station-entrance', 'house-main-gate', 'wheeled-trash-bin', 'green-metal-dumpster', 'curbside-collection-mailbox', 'street-food-cart', 'street-food-kiosk', 'indian-street-food-cart', 'indian-tea-stall', 'builder', 'steel-scaffolding-section', 'white-wooden-gazebo', 'childrens-playground-set']);

/** The great landscapes, in a row in front of the hills: what, what it is called, where, in which column, how much taller than the model. */
export const NATURE: [string, string, string, number, number][] = [
  ['red-desert-canyon-with-river', 'Grand Canyon', 'Arizona', 25, 0], ['red-desert-mesa', 'Monument Valley', 'Arizona and Utah', 27, 0], ['desert-sand-dunes-landscape', 'Death Valley', 'California', 29, 0], ['natural-stone-arch', 'Delicate Arch', 'Utah', 31, 1.3],
  ['erupting-geyser', 'Yellowstone', 'Wyoming', 35, 1.1], ['volcano-with-lava-streams', 'The volcanoes', 'Hawaii', 37, 0], ['mountain-valley-with-lake', 'The Alps', 'Switzerland', 39, 0], ['winter-mountain-with-snowy-trees', 'Himalaya', 'Nepal and India', 41, 0],
];
/** These two are models. The rest is the ground itself. */
export const STANDS = ['natural-stone-arch', 'erupting-geyser'];

/** Those who keep order: every country has its own uniform, its own cars and its own soldiers. The inspector goes around, looks at everything and calls the workers. */
export interface Order { cops: [string, string]; car: string; soldier: string; inspector: string; chief: string }
const order = (cops: [string, string], car: string, soldier: string, inspector: string, chief: string): Order => ({ cops, car, soldier, inspector, chief });
export const POLICE: Record<string, Order> = {
  newyork: order(['police-officer-character', 'female-police-officer'], 'black-and-white-police-car', 'special-forces-soldier', 'Rosa Bennett', 'Chief Walker'), sanfrancisco: order(['sheriff-in-tan-uniform', 'cop-coast'], 'police-suv', 'female-soldier-in-camouflage', 'Marcus Lee', 'Sheriff Dalton'), toronto: order(['cop-canada', 'cop-canada-f'], 'police-suv', 'soldier-in-snow-camouflage', 'Claire Tremblay', 'Chief Morin'),
  london: order(['british-police-officer', 'cop-britain-f'], 'european-police-car', 'female-soldier-in-camouflage', 'Oliver Finch', 'Inspector Hale'), amsterdam: order(['traffic-police-officer', 'cop-dutch-f'], 'european-police-car', 'soldier-green', 'Sanne de Vries', 'Chief Bakker'), berlin: order(['cop-german', 'cop-german-f'], 'european-police-car', 'soldier-green', 'Jonas Weber', 'Chief Krüger'), barcelona: order(['cop-spain', 'cop-spain-f'], 'european-police-car', 'army-soldier-in-desert-camouflage', 'Lucía Romero', 'Chief Vidal'),
  india: order(['indian-police-officer', 'indian-female-police-officer'], 'indian-police-car', 'indian-army-soldier', 'Vikram Mehta', 'Commissioner Rao'), hyderabad: order(['indian-police-officer', 'indian-female-police-officer'], 'indian-police-car', 'indian-army-soldier', 'Lakshmi Reddy', 'Commissioner Naidu'), dubai: order(['cop-gulf', 'cop-gulf-f'], 'police-suv', 'army-soldier-in-desert-camouflage', 'Khalid Al Amiri', 'Chief Al Falasi'), singapore: order(['policeman-in-light-blue-uniform', 'cop-singapore-f'], 'japanese-style-police-car', 'soldier-green', 'Mei Lin Tan', 'Chief Goh'),
  tokyo: order(['cop-japan', 'anime-police-officer-character'], 'japanese-style-police-car', 'soldier-green', 'Kenji Sato', 'Chief Mori'), seoul: order(['cop-korea', 'cop-korea-f'], 'japanese-style-police-car', 'female-soldier-in-camouflage', 'Jisoo Park', 'Chief Kang'), shanghai: order(['cop-china', 'cop-china-f'], 'japanese-style-police-car', 'soldier-green', 'Wei Zhang', 'Chief Liu'), shenzhen: order(['cop-china', 'cop-china-f'], 'japanese-style-police-car', 'soldier-green', 'Fang Chen', 'Chief Xu'), hongkong: order(['cop-hongkong', 'cop-hongkong-f'], 'european-police-car', 'soldier-green', 'Ka Wai Lam', 'Chief Cheung'),
  sydney: order(['cop-sydney', 'cop-sydney-f'], 'european-police-car', 'army-soldier-in-desert-camouflage', 'Ruby Collins', 'Chief Harris'), wonders: order(['traffic-police-officer', 'female-police-officer'], 'police-suv', 'military-officer-in-dress-uniform', 'Amélie Laurent', 'Chief Conti'),
};
