import { ToolConfig } from "@/types/tool";

export const translationTools: ToolConfig[] = [
  {
    name: "Text Translator",
    slug: "text-translator",
    category: "Translation Tools",
    categorySlug: "translation",
    description: "Translate text between 20+ languages online for free",
    longDescription: "Translate any text between Hindi, English, Tamil, Telugu, Bengali, and 20+ other languages instantly. Type or paste your text, pick the source and target language, and get a clean translation you can copy in one click. No signup, no login, and no complicated settings. This is handy for quick messages, study notes, travel phrases, or understanding text in another language.",
    instructions: [
      "Enter or paste the text you want to translate",
      "Select the source and target language",
      "Click Translate to get the result",
    ],
    processingType: "browser",
    seoTitle: "Free Text Translator â€“ Hindi to English & 20+ Languages | ToolPilot",
    seoDescription: "Translate text between Hindi, English, and 20+ languages online for free. Useful for Hindi to English, English to Hindi, and quick multilingual drafts. No signup.",
    keywords: ["translate text online", "english to hindi translator", "hindi to english translator", "free language translator", "online translator"],
    icon: "Languages",
    faqs: [
      { question: "Is the translator free to use?", answer: "Yes. You can translate text for free with no signup or login." },
      { question: "Which languages are supported?", answer: "It supports 20+ popular languages including Hindi, English, Tamil, Telugu, Bengali, Marathi, Gujarati, Urdu, Spanish, French, German, Arabic, Chinese, and more." },
      { question: "Can I translate long paragraphs?", answer: "Yes. You can paste a full paragraph or a short document section and translate it in one go." },
      { question: "Is my text stored anywhere?", answer: "Your text is used only to produce the translation and is not stored by us. Avoid pasting sensitive personal information." },
      { question: "Why might a translation look imperfect?", answer: "Automatic translation is best for general meaning. For official, legal, or medical text, always review the output with a fluent speaker." },
    ],
    relatedTools: ["word-counter", "ai-paraphraser", "text-to-speech"],
  },
  {
    name: "Transliteration (Hindi)",
    slug: "transliteration",
    category: "Translation Tools",
    categorySlug: "translation",
    description: "Convert Roman English Hindi to Devanagari script",
    longDescription: "Type Hindi using English (Roman) letters and convert it instantly to the Devanagari script used in Hindi. For example, type \"namaste dosto\" and get \"à¤¨à¤®à¤¸à¥à¤¤à¥‡ à¤¦à¥‹à¤¸à¥à¤¤à¥‹à¤‚\". This is useful when you are comfortable typing Hindi in English letters but need proper Devanagari for documents, messages, or social media. Everything runs in your browser â€” no upload, fully private.",
    instructions: [
      "Type Hindi using English letters (e.g. namaste)",
      "Click Convert",
      "Copy the Devanagari output",
    ],
    processingType: "browser",
    seoTitle: "Hindi Transliteration - Convert Roman Hindi to Devanagari | ToolPilot",
    seoDescription: "Convert Roman English Hindi to Devanagari script online for free. Type Hindi in English letters and get Devanagari output instantly.",
    keywords: ["hindi transliteration", "roman to devanagari", "english to hindi typing", "hindi transliteration tool", "type hindi in english"],
    icon: "Type",
    faqs: [
      { question: "What is transliteration?", answer: "Transliteration converts the sound of one script into another. Here we convert Hindi typed in Roman (English) letters into the Devanagari script, so \"namaste\" becomes \"à¤¨à¤®à¤¸à¥à¤¤à¥‡\"." },
      { question: "Is this different from translation?", answer: "Yes. Transliteration keeps the same Hindi words but changes the script. It does not translate meaning â€” it only changes how the Hindi word is written." },
      { question: "Is my text uploaded anywhere?", answer: "No. Transliteration runs fully in your browser, so your text never leaves your device." },
      { question: "How do I type sounds like 'kh' or 'sh'?", answer: "Use common letter combinations for aspirated sounds: kha â†’ à¤–, cha â†’ à¤›, sha â†’ à¤¶. The tool handles common Hindi sound combinations." },
    ],
    relatedTools: ["text-translator", "word-counter", "ai-paraphraser"],
  },
];

