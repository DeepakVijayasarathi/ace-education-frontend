export interface Language {
  code: string;
  /** Name in its own script, as shown in the picker. */
  name: string;
  english: string;
  dir?: "rtl";
  /** No translations yet (empty dictionary), so it is not offered in the picker. */
  untranslated?: true;
}

/** English plus the 22 languages of the Eighth Schedule of India's Constitution. */
export const LANGUAGES: Language[] = [
  { code: "en", name: "English", english: "English" },
  { code: "as", name: "অসমীয়া", english: "Assamese" },
  { code: "bn", name: "বাংলা", english: "Bengali" },
  { code: "brx", name: "बर’", english: "Bodo", untranslated: true },
  { code: "doi", name: "डोगरी", english: "Dogri" },
  { code: "gu", name: "ગુજરાતી", english: "Gujarati" },
  { code: "hi", name: "हिन्दी", english: "Hindi" },
  { code: "kn", name: "ಕನ್ನಡ", english: "Kannada" },
  { code: "ks", name: "کٲشُر", english: "Kashmiri", dir: "rtl", untranslated: true },
  { code: "kok", name: "कोंकणी", english: "Konkani" },
  { code: "mai", name: "मैथिली", english: "Maithili" },
  { code: "ml", name: "മലയാളം", english: "Malayalam" },
  { code: "mni", name: "ꯃꯩꯇꯩꯂꯣꯟ", english: "Manipuri", untranslated: true },
  { code: "mr", name: "मराठी", english: "Marathi" },
  { code: "ne", name: "नेपाली", english: "Nepali" },
  { code: "or", name: "ଓଡ଼ିଆ", english: "Odia" },
  { code: "pa", name: "ਪੰਜਾਬੀ", english: "Punjabi" },
  { code: "sa", name: "संस्कृतम्", english: "Sanskrit" },
  { code: "sat", name: "ᱥᱟᱱᱛᱟᱲᱤ", english: "Santali", untranslated: true },
  { code: "sd", name: "سنڌي", english: "Sindhi", dir: "rtl" },
  { code: "ta", name: "தமிழ்", english: "Tamil" },
  { code: "te", name: "తెలుగు", english: "Telugu" },
  { code: "ur", name: "اردو", english: "Urdu", dir: "rtl" },
];

/** The languages a person can choose. A saved choice outside this list means English. */
export const PICKER_LANGUAGES = LANGUAGES.filter((l) => !l.untranslated);
