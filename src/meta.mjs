// Tout ce qui n'est pas une fiche : tiers, catégories, stats, presets.

export const SITE = {
  name: "Buff",
  base: "https://olympio171.github.io/buff/",
  updated: "décembre 2026",
};

// choir : nom du rang dans la descente du ciel à la chute. word : sous-titre sur l'accueil.
export const TIERS = {
  S: { choir: "Séraphins", word: "Indispensable, au plus près de la lumière", name: "Indispensable", long: "Effet majeur avec des preuves solides, ou rapport effet/prix imbattable." },
  A: { choir: "Chérubins", word: "Très efficace, bien prouvé", name: "Très efficace", long: "Effet net et bien prouvé, ou énorme dans une situation précise (badge « Si… »)." },
  B: { choir: "Archanges", word: "Utile, effet réel mais modeste", name: "Utile", long: "Effet réel mais modeste, ou qui dépend de ton contexte." },
  C: { choir: "Anges", word: "Faible ou encore incertain", name: "Faible ou incertain", long: "Petits effets, petites études, ou pas encore prouvé chez l'humain." },
  D: { choir: "Les déchus", word: "Inutile", name: "Inutile", long: "Pas d'effet démontré, souvent du marketing, parfois risqué." },
  X: { choir: "Le fruit défendu", word: "À part", name: "Cas à part", long: "Médicaments, produits illégaux ou risqués : la question n'est pas « est-ce que ça marche » mais « dans quel cadre médical »." },
};
export const TORDER = "SABCDX";
export const tl = t => (t === "X" ? "Spé" : t);

export const CATS = {
  som: "Sommeil", mvt: "Mouvement", nut: "Nutrition", sup: "Compléments", rec: "Récup & stress",
  cog: "Cerveau & mental", app: "Apparence", sex: "Sexe & hormones", hyg: "Santé & prévention",
  mes: "Mesure & suivi", env: "Environnement", gad: "Gadgets & modes", med: "Médical & risqué",
};

export const EV = ["", "Très faibles", "Faibles", "Modérées", "Fortes"];
export const FL = { rx: "Sur ordonnance", risk: "Risqué ou illégal" };

// Ordre des buffs dans chaque fiche : [FOR, END, CER, MEN, ENE, LON]
export const STATS = [
  { k: "FOR", name: "Force", d: "Muscle, force, os : ce que tu peux soulever et porter." },
  { k: "END", name: "Endurance", d: "Cœur, souffle, VO2max : combien de temps tu tiens." },
  { k: "CER", name: "Cerveau", d: "Concentration, mémoire, vitesse d'apprentissage." },
  { k: "MEN", name: "Mental", d: "Humeur, stress, résistance quand ça va mal." },
  { k: "ENE", name: "Énergie", d: "Vitalité au quotidien, réveil, pas de coup de barre." },
  { k: "LON", name: "Longévité", d: "Risque de maladie et années de vie en bonne santé." },
];
export const CLASSES = {
  FOR: "Colosse", END: "Marathonien", CER: "Stratège", MEN: "Moine", ENE: "Pile électrique", LON: "Immortel",
};

const base = ["sleep", "regular", "room", "morning", "cafcut", "alcohol", "smoke", "safety", "strength", "cardio", "steps", "protein", "food", "water", "social", "hearing"];
const petit = [...base, "creatine", "vitd", "soda", "fiber", "sunscreen", "teeth", "dentiste", "psyllium"];
export const PRESETS = [
  { id: "recrue", n: "Recrue", d: "Les fondations gratuites. Rien à acheter, tout à faire.", ids: base },
  { id: "debrouillard", n: "Débrouillard", d: "La base, plus les rares compléments et soins qui valent leur prix.", ids: petit },
  { id: "optimiseur", n: "Optimiseur", d: "Le build complet d'une personne sérieuse, prévention comprise.", ids: [...petit, "waist", "whey", "omega3", "magnesium", "fish", "hiit", "blood", "lpa", "bp", "vaccines", "vih", "grains", "viande", "breath", "anki", "socialmedia", "handwash"] },
  { id: "athlete", n: "Athlète", d: "Force et endurance au maximum, ergogènes prouvés inclus.", ids: ["sleep", "regular", "room", "alcohol", "strength", "cardio", "hiit", "mobility", "protein", "food", "water", "electro", "carbs", "creatine", "caffeine", "whey", "betaala", "beet", "vitd", "sauna"] },
  { id: "stratege", n: "Stratège", d: "Concentration, mémoire et calme : pour les études, le travail ou le jeu.", ids: ["sleep", "regular", "morning", "cafcut", "evening", "cardio", "steps", "breaks", "creatine", "theanine", "anki", "deepwork", "socialmedia", "air", "social", "breath", "hearing", "eyes"] },
];
export const DEFAULT_PRESET = 1;
