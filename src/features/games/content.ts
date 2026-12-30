/** Original word banks and passages for the learning games. In every `Choice` the first option is the right one. */
export type Level = "easy" | "hard";

export interface Question {
  prompt: string;
  /** Large text or picture shown above the options. */
  big?: string;
  /** options[0] is the correct answer; they are shuffled when a round is built. */
  options: string[];
  /** Text a "Hear it" button reads out. */
  say?: string;
  /** Word shown briefly, then hidden (sight words). */
  flash?: string;
  passage?: string;
}

export interface TilePuzzle {
  prompt: string;
  big?: string;
  tiles: string[];
  /** "" for letters, " " for words. */
  joiner: "" | " ";
}

/* ---------- Phonics: fill the missing sound. [word with gap, picture, right, wrong, wrong] ---------- */
type Phonic = [string, string, string, string, string];

export const PHONICS: Record<Level, Phonic[]> = {
  easy: [
    ["_og", "🐶", "d", "b", "p"], ["_at", "🐱", "c", "m", "s"], ["_un", "☀️", "s", "f", "n"], ["_ish", "🐟", "f", "v", "t"],
    ["_ed", "🛏️", "b", "d", "g"], ["_ig", "🐷", "p", "q", "b"], ["_en", "🖊️", "p", "n", "m"], ["_up", "☕", "c", "g", "j"],
    ["_at", "🎩", "h", "k", "l"], ["_us", "🚌", "b", "p", "d"], ["_ox", "🦊", "f", "s", "w"], ["_eg", "🦵", "l", "r", "t"],
    ["_an", "🚐", "v", "f", "w"], ["_et", "🥅", "n", "m", "r"], ["_ap", "🗺️", "m", "n", "w"], ["_eb", "🕸️", "w", "v", "y"],
    ["_ug", "🐛", "b", "h", "z"], ["_ey", "🔑", "k", "t", "g"], ["_ar", "🚗", "c", "j", "t"], ["_oat", "🐐", "g", "k", "d"],
  ],
  hard: [
    ["__ip", "🚢", "sh", "ch", "th"], ["__air", "🪑", "ch", "sh", "th"], ["__ree", "3️⃣", "th", "sh", "wh"], ["__ale", "🐳", "wh", "th", "sh"],
    ["__one", "📱", "ph", "th", "ch"], ["du__", "🦆", "ck", "ch", "sh"], ["ki__", "👑", "ng", "nk", "ck"], ["r__n", "🌧️", "ai", "oa", "ee"],
    ["b__t", "⛵", "oa", "ai", "oo"], ["tr__", "🌳", "ee", "oa", "ai"], ["m__n", "🌙", "oo", "ee", "oa"], ["c__n", "🪙", "oi", "ai", "ou"],
    ["cl__d", "☁️", "ou", "oi", "ee"], ["st__", "⭐", "ar", "or", "er"], ["c__n", "🌽", "or", "ar", "ir"], ["b__d", "🐦", "ir", "ar", "or"],
    ["__og", "🐸", "fr", "fl", "gr"], ["__ock", "🕰️", "cl", "cr", "bl"], ["__ain", "🚆", "tr", "dr", "br"], ["__um", "🥁", "dr", "tr", "gr"],
    ["sn__l", "🐌", "ai", "ee", "ou"], ["__oon", "🥄", "sp", "st", "sk"],
  ],
};

/* ---------- Sight words: [word, look-alike, look-alike] ---------- */
export const SIGHT_WORDS: Record<Level, [string, string, string][]> = {
  easy: [
    ["the", "he", "then"], ["and", "an", "ant"], ["you", "yes", "your"], ["was", "saw", "has"], ["said", "sad", "sail"],
    ["are", "ear", "art"], ["for", "from", "fur"], ["she", "see", "the"], ["with", "wish", "will"], ["they", "them", "then"],
    ["have", "has", "hive"], ["this", "that", "his"], ["what", "that", "hat"], ["come", "came", "some"], ["like", "lake", "bike"],
    ["look", "book", "lock"], ["here", "her", "hare"], ["went", "want", "wet"], ["play", "pay", "plan"], ["little", "litter", "title"],
  ],
  hard: [
    ["because", "became", "beside"], ["friend", "fried", "fiend"], ["could", "cloud", "cold"], ["would", "world", "wood"],
    ["people", "purple", "pebble"], ["through", "though", "trough"], ["thought", "through", "though"], ["enough", "cough", "rough"],
    ["where", "were", "wear"], ["their", "there", "three"], ["which", "witch", "while"], ["every", "very", "ever"],
    ["again", "against", "gain"], ["right", "night", "rigid"], ["always", "also", "away"], ["before", "beside", "befell"],
    ["quite", "quiet", "quit"], ["does", "dose", "goes"], ["laugh", "large", "laundry"], ["island", "inland", "insist"],
    ["answer", "anchor", "another"], ["beautiful", "bountiful", "dutiful"],
  ],
};

/* ---------- Spelling: [word, picture, clue] ---------- */
export const SPELLING: Record<Level, [string, string, string][]> = {
  easy: [
    ["cat", "🐱", "It says meow"], ["dog", "🐶", "It says woof"], ["sun", "☀️", "It shines in the day"], ["hat", "🎩", "You wear it on your head"],
    ["bus", "🚌", "A big ride to school"], ["pig", "🐷", "A pink farm animal"], ["bed", "🛏️", "You sleep on it"], ["cup", "☕", "You drink from it"],
    ["egg", "🥚", "A hen lays it"], ["fish", "🐟", "It swims"], ["frog", "🐸", "It hops and croaks"], ["milk", "🥛", "A white drink"],
    ["book", "📘", "You read it"], ["tree", "🌳", "It has leaves and a trunk"], ["star", "⭐", "It twinkles at night"], ["duck", "🦆", "It says quack"],
    ["ball", "⚽", "You kick or throw it"], ["cake", "🎂", "A sweet birthday treat"], ["moon", "🌙", "You see it at night"], ["ship", "🚢", "A very big boat"],
  ],
  hard: [
    ["garden", "🌷", "A place where flowers grow"], ["rabbit", "🐰", "A hopping animal with long ears"], ["pencil", "✏️", "You write with it"],
    ["window", "🪟", "Glass you look out of"], ["school", "🏫", "Where you go to learn"], ["rocket", "🚀", "It flies into space"],
    ["monkey", "🐵", "It climbs and loves bananas"], ["island", "🏝️", "Land with water all around"], ["bridge", "🌉", "It takes you over a river"],
    ["castle", "🏰", "A king or queen may live here"], ["guitar", "🎸", "An instrument with strings"], ["planet", "🪐", "Earth is one"],
    ["butterfly", "🦋", "It was once a caterpillar"], ["elephant", "🐘", "A huge animal with a trunk"], ["umbrella", "☂️", "It keeps the rain off"],
    ["mountain", "⛰️", "Much taller than a hill"], ["library", "📚", "A place to borrow books"], ["giraffe", "🦒", "An animal with a very long neck"],
    ["dolphin", "🐬", "A clever sea mammal"], ["kitchen", "🍳", "The room where food is cooked"],
  ],
};

/* ---------- Vocabulary: easy = opposites, hard = same meaning. [word, right, wrong, wrong] ---------- */
type Words4 = [string, string, string, string];

export const VOCABULARY: Record<Level, Words4[]> = {
  easy: [
    ["big", "small", "tall", "round"], ["hot", "cold", "warm", "red"], ["up", "down", "on", "top"], ["happy", "sad", "glad", "funny"],
    ["fast", "slow", "quick", "far"], ["day", "night", "noon", "sun"], ["open", "shut", "wide", "door"], ["full", "empty", "heavy", "more"],
    ["old", "new", "slow", "grey"], ["wet", "dry", "rainy", "cool"], ["long", "short", "thin", "far"], ["clean", "dirty", "shiny", "soap"],
    ["in", "out", "at", "by"], ["hard", "soft", "strong", "flat"], ["loud", "quiet", "noisy", "big"], ["first", "last", "one", "next"],
    ["push", "pull", "press", "kick"], ["light", "heavy", "bright", "small"], ["early", "late", "soon", "morning"], ["high", "low", "tall", "above"],
  ],
  hard: [
    ["enormous", "huge", "tiny", "narrow"], ["begin", "start", "finish", "pause"], ["brave", "courageous", "fearful", "careless"],
    ["quick", "rapid", "gentle", "late"], ["silent", "quiet", "noisy", "sticky"], ["angry", "furious", "cheerful", "sleepy"],
    ["shout", "yell", "whisper", "listen"], ["clever", "intelligent", "clumsy", "lucky"], ["difficult", "tough", "simple", "boring"],
    ["strange", "odd", "normal", "famous"], ["tired", "weary", "lively", "hungry"], ["look", "gaze", "hum", "grab"],
    ["gift", "present", "ribbon", "wrapper"], ["journey", "trip", "map", "suitcase"], ["repair", "mend", "break", "paint"],
    ["gather", "collect", "scatter", "count"], ["ancient", "very old", "very new", "very tall"], ["damp", "slightly wet", "very hot", "completely dry"],
    ["purchase", "buy", "sell", "borrow"], ["assist", "help", "annoy", "follow"], ["rarely", "seldom", "often", "always"],
  ],
};

/* ---------- Grammar: [sentence with a gap, right, wrong, wrong] ---------- */
export const GRAMMAR: Record<Level, Words4[]> = {
  easy: [
    ["I see ___ apple.", "an", "a", "am"], ["She has ___ kite.", "a", "an", "are"], ["The dogs ___ running.", "are", "is", "am"],
    ["The baby ___ sleeping.", "is", "are", "am"], ["I ___ six years old.", "am", "is", "are"], ["One box, two ___.", "boxes", "boxs", "box"],
    ["One child, three ___.", "children", "childs", "childes"], ["One foot, two ___.", "feet", "foots", "feets"],
    ["Ravi is a boy. ___ can swim.", "He", "She", "They"], ["Meena is a girl. ___ likes to draw.", "She", "He", "It"],
    ["The ball is red. ___ is new.", "It", "He", "They"], ["Birds ___ in the sky.", "fly", "flies", "flying"],
    ["The sun ___ in the east.", "rises", "rise", "rising"], ["We ___ to school every day.", "go", "goes", "going"],
    ["Look! The cat is ___ the box.", "in", "of", "at"], ["This is ___ umbrella.", "an", "a", "some"],
    ["My friends ___ here.", "are", "is", "am"], ["He ___ a blue bag.", "has", "have", "having"],
    ["They ___ two pets.", "have", "has", "having"], ["One mouse, two ___.", "mice", "mouses", "mices"],
  ],
  hard: [
    ["Yesterday we ___ to the zoo.", "went", "go", "goed"], ["She ___ her homework last night.", "did", "done", "does"],
    ["I have ___ my lunch.", "eaten", "ate", "eat"], ["Tomorrow it ___ rain.", "will", "did", "was"],
    ["The team played ___ than before.", "better", "gooder", "best"], ["This is the ___ mountain in the range.", "tallest", "taller", "most tall"],
    ["He ran ___ to catch the bus.", "quickly", "quick", "quickest"], ["The book belongs to Sara. It is ___.", "hers", "her", "she"],
    ["Amit and ___ are partners.", "I", "me", "my"], ["The teacher gave the prize to ___.", "me", "I", "my"],
    ["Each of the boys ___ a cap.", "has", "have", "are having"], ["There ___ many stars tonight.", "are", "is", "was"],
    ["I wanted to play, ___ it was raining.", "but", "or", "so"], ["Wear a coat ___ it is cold.", "because", "but", "or"],
    ["The ___ tail is long. (one dog)", "dog's", "dogs", "dogs'"], ["The dogs wagged ___ tails.", "their", "there", "they're"],
    ["___ going to be late.", "You're", "Your", "Yore"], ["She has lived here ___ 2020.", "since", "for", "from"],
    ["By noon, they had ___ the wall.", "painted", "paint", "painting"], ["The bird ___ away before I could see it.", "flew", "flown", "flied"],
  ],
};

/* ---------- Sentence building: words in the only natural order ---------- */
export const SENTENCES: Record<Level, string[]> = {
  easy: [
    "I like red apples.", "The cat is sleeping.", "We can jump high.", "My bag is blue.", "The sun is hot.", "She has a kite.",
    "Birds can fly.", "He drinks cold milk.", "The frog sat on a log.", "I love my family.", "The baby is happy.", "Fish swim in water.",
    "This is my book.", "We play in the park.", "The dog can run fast.", "I see a big tree.",
  ],
  hard: [
    "The curious puppy chased its own tail.", "My grandmother tells wonderful bedtime stories.", "We planted tiny seeds in the garden.",
    "Why is the sky so blue?", "The children built a castle out of sand.", "Please close the door behind you.",
    "A rainbow appeared after the heavy rain.", "Our class visited the science museum.", "The clever crow dropped pebbles into the jug.",
    "Can you help me carry these boxes?", "The farmer wakes up before the rooster crows.", "Reading books makes your mind stronger.",
    "The little boat floated down the river.", "She was too excited to fall asleep.", "Elephants use their trunks to drink water.",
    "What a beautiful painting you have made!",
  ],
};

/* ---------- Reading comprehension ---------- */
export interface Passage {
  text: string;
  /** [question, right, wrong, wrong] */
  questions: Words4[];
}

export const PASSAGES: Record<Level, Passage[]> = {
  easy: [
    { text: "Tia has a red ball. She kicks it in the park.", questions: [["What colour is the ball?", "Red", "Blue", "Green"], ["Where does Tia kick it?", "In the park", "In the house", "At the shop"]] },
    { text: "Sam has a pet fish. The fish is orange. It lives in a round bowl.", questions: [["What pet does Sam have?", "A fish", "A cat", "A bird"], ["Where does the pet live?", "In a bowl", "In a nest", "In a kennel"]] },
    { text: "It is raining. Ana takes her yellow umbrella to school.", questions: [["What is the weather like?", "Rainy", "Sunny", "Snowy"], ["What does Ana take?", "An umbrella", "A kite", "A hat"]] },
    { text: "Dad bakes a cake. Neel adds the eggs. Then they wait for it to bake.", questions: [["What are they making?", "A cake", "A soup", "A salad"], ["What does Neel add?", "Eggs", "Nuts", "Rice"]] },
    { text: "The hen sits on her nest. She has three eggs. Soon the chicks will hatch.", questions: [["How many eggs are there?", "Three", "Two", "Five"], ["What will come out of the eggs?", "Chicks", "Frogs", "Ducks"]] },
    { text: "Mira plants a seed. She waters it every morning. One day a green leaf pops up.", questions: [["When does Mira water the seed?", "Every morning", "Every night", "Once a year"], ["What pops up?", "A leaf", "A worm", "A stone"]] },
    { text: "Jai's kite is shaped like a star. The wind lifts it high above the trees.", questions: [["What shape is the kite?", "A star", "A fish", "A square"], ["What lifts the kite?", "The wind", "A bird", "The rain"]] },
    { text: "Bruno the dog hides a bone under the bed. Later he cannot find his other toy, a sock.", questions: [["Where is the bone?", "Under the bed", "In the garden", "On the chair"], ["What kind of animal is Bruno?", "A dog", "A bear", "A rabbit"]] },
    { text: "At night, the owl wakes up. It has big eyes to see in the dark.", questions: [["When does the owl wake up?", "At night", "At noon", "In the morning"], ["Why does it have big eyes?", "To see in the dark", "To swim", "To sing"]] },
    { text: "Lila and Omar share an apple. Lila cuts it into two equal halves.", questions: [["What do they share?", "An apple", "A banana", "A sandwich"], ["How many pieces are there?", "Two", "Four", "Ten"]] },
  ],
  hard: [
    { text: "Every Saturday, Farah helps at the small library on her street. She stacks returned books by colour-coded labels. Her favourite job is reading aloud to the younger children.", questions: [["How does Farah sort the books?", "By colour-coded labels", "By size", "By the author's age"], ["Which job does she enjoy most?", "Reading aloud", "Sweeping", "Stacking chairs"]] },
    { text: "The old lighthouse had been dark for years. When a storm rolled in, Keeper Joseph climbed the stairs with a lantern so the fishing boats could find the harbour.", questions: [["Why did Joseph climb the stairs?", "To guide the boats", "To fix the roof", "To watch the birds"], ["What was the weather like?", "Stormy", "Still and sunny", "Foggy but calm"]] },
    { text: "Honeybees cannot talk, but they can share directions. A bee that finds flowers performs a waggle dance, and the others learn which way to fly.", questions: [["What does the dance tell other bees?", "Where the flowers are", "That it is bedtime", "How old the bee is"], ["What did the bee find?", "Flowers", "A river", "A new queen"]] },
    { text: "Dev wanted a bicycle, so he began saving coins in a glass jar. After eight months the jar was full. He felt prouder than if someone had simply given him one.", questions: [["How long did Dev save?", "Eight months", "Eight days", "Two years"], ["Why did he feel proud?", "He earned it by saving", "He won a race", "The jar was pretty"]] },
    { text: "The desert is very hot by day but can be surprisingly cold at night. Many small animals rest in burrows until the sun goes down.", questions: [["What happens at night in the desert?", "It can become cold", "It always snows", "It gets hotter"], ["Why might animals stay in burrows by day?", "To escape the heat", "To find the sea", "To catch snow"]] },
    { text: "Nisha's first try at making a paper boat sank at once. Instead of giving up, she folded the corners more tightly. Her third boat crossed the whole tub.", questions: [["What did Nisha change?", "She folded the corners tighter", "She used a stone", "She painted the tub"], ["Which word best describes Nisha?", "Determined", "Lazy", "Frightened"]] },
    { text: "Long ago, sailors had no satellites to guide them. They studied the stars, and the North Star was especially useful because it seems to stay in one place.", questions: [["What did sailors use to find their way?", "The stars", "Satellites", "Street signs"], ["Why was the North Star useful?", "It seems to stay still", "It is warm", "It appears at noon"]] },
    { text: "The school garden was full of weeds until Class Five adopted it. Each group took one bed. By spring there were beans, marigolds and even a few strawberries.", questions: [["Who cleared the garden?", "Class Five", "The gardener's dog", "Nobody"], ["Which of these grew by spring?", "Beans", "Mangoes", "Coconuts"]] },
    { text: "Grandpa Luis repairs clocks. He lays every tiny screw on a white cloth in the order he removes it, so he can put each one back correctly.", questions: [["Why does he keep the screws in order?", "To put them back correctly", "To sell them", "To count his money"], ["What does Grandpa Luis repair?", "Clocks", "Shoes", "Radios"]] },
    { text: "A young tortoise watched the river rise. He did not rush. Slowly, he walked uphill before evening, and by the time the bank flooded he was safe and dry.", questions: [["What danger did the tortoise face?", "A flood", "A fire", "A hunter"], ["How did he stay safe?", "He moved uphill early", "He swam across", "He hid in the river"]] },
  ],
};

/* ---------- Memory match: pairs of [card, partner] ---------- */
export const MEMORY_PAIRS: Record<Level, [string, string][]> = {
  easy: ["🐶", "🐱", "🦁", "🐸", "🐼", "🐙", "🦋", "🍎", "🍌", "🍓", "🚗", "🚀", "⚽", "🎈"].map((e) => [e, e]),
  // Harder: the two cards differ, so the child has to think about what goes together.
  hard: [
    ["A", "a"], ["B", "b"], ["D", "d"], ["G", "g"], ["R", "r"],
    ["3", "●●●"], ["4", "●●●●"], ["5", "●●●●●"], ["6", "●●●●●●"],
    ["🐝", "🍯"], ["🐔", "🥚"], ["🐄", "🥛"], ["🌧️", "☂️"], ["🔒", "🔑"], ["🕷️", "🕸️"], ["🐒", "🍌"],
  ],
};
