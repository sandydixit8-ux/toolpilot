import { ToolConfig } from "@/types/tool";

export const translationTools: ToolConfig[] = [
  {
    name: "Text Translator",
    slug: "text-translator",
    category: "Translation Tools",
    categorySlug: "translation",
    description: "Translate text between 20 languages online for free",
    longDescription: "Translate text between Hindi, English, Tamil, Telugu, Bengali, and 15 other languages. Enter your text, select the source and target languages, and copy the result. Translation runs through ToolPilot's server and external translation providers; do not enter confidential or sensitive information. Provider data handling is described in the Privacy Policy.",
    instructions: [
      "Enter or paste the text you want to translate",
      "Select the source and target language",
      "Click Translate to get the result",
    ],
    processingType: "server",
    seoTitle: "Free Text Translator – Hindi to English & 20 Languages | ToolPilot",
    seoDescription: "Translate text between Hindi, English, and 20+ languages online for free. Useful for Hindi to English, English to Hindi, and quick multilingual drafts. No signup.",
    keywords: ["translate text online", "english to hindi translator", "hindi to english translator", "free language translator", "online translator"],
    icon: "Languages",
    faqs: [
      { question: "Is the translator free to use?", answer: "Yes. You can translate text for free with no signup or login." },
      { question: "Which languages are supported?", answer: "It supports 20 languages, including Hindi, English, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati, Marathi, Punjabi, Urdu, Spanish, French, German, Arabic, Chinese (Simplified), Japanese, Russian, Portuguese, and Italian." },
      { question: "Can I translate long paragraphs?", answer: "Yes. You can paste a full paragraph or a short document section and translate it in one go." },
      { question: "Where is my text processed?", answer: "Your text is sent to ToolPilot's server and forwarded to Google Translate; if that provider is unavailable, it may be sent to MyMemory. ToolPilot does not intentionally store translation text. External providers' handling is governed by their own policies, so do not submit confidential or sensitive information." },
      { question: "Why might a translation look imperfect?", answer: "Automatic translation is best for general meaning. For official, legal, or medical text, always review the output with a fluent speaker." },
    ],
    relatedTools: ["word-counter", "ai-paraphraser", "text-to-speech"],
  },
  {
    name: "Transliteration (Hindi)",
    slug: "transliteration",
    category: "Translation Tools",
    categorySlug: "translation",
    description: "Convert Roman Hindi to Devanagari script",
    longDescription: "Type Hindi using English (Roman) letters and convert it to Devanagari. For example, \"namaste dosto\" becomes \"नमस्ते दोस्तों\". This is useful when you are comfortable typing Hindi in English letters but need Devanagari for documents, messages, or social media. The conversion uses an external Google transliteration service; the text you enter is sent to Google. Do not enter confidential or sensitive information. See the Privacy Policy for details.",
    instructions: [
      "Type Hindi using English letters (e.g. namaste)",
      "Click Convert",
      "Copy the Devanagari output",
    ],
    processingType: "server",
    seoTitle: "Hindi Transliteration - Convert Roman Hindi to Devanagari | ToolPilot",
    seoDescription: "Convert Roman English Hindi to Devanagari script online for free. Type Hindi in English letters and get Devanagari output instantly.",
    keywords: ["hindi transliteration", "roman to devanagari", "english to hindi typing", "hindi transliteration tool", "type hindi in english"],
    icon: "Type",
    faqs: [
      { question: "What is transliteration?", answer: "Transliteration converts the sound of one script into another. Here we convert Hindi typed in Roman (English) letters into the Devanagari script, so \"namaste\" becomes \"à¤¨à¤®à¤¸à¥à¤¤à¥‡\"." },
      { question: "Is this different from translation?", answer: "Yes. Transliteration keeps the same Hindi words but changes the script. It does not translate meaning â€” it only changes how the Hindi word is written." },
      { question: "Where is my text processed?", answer: "The text you enter is sent to Google's transliteration service. ToolPilot does not intentionally store it; Google's handling is governed by its own policy. Do not submit confidential or sensitive information." },
      { question: "How do I type sounds like 'kh' or 'sh'?", answer: "Use common letter combinations for aspirated sounds: kha â†’ à¤–, cha â†’ à¤›, sha â†’ à¤¶. The tool handles common Hindi sound combinations." },
    ],
    relatedTools: ["text-translator", "word-counter", "ai-paraphraser"],
  },
];

