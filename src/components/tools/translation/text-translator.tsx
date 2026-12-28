'use client';

import { useState } from 'react';
import { Languages, Copy, ArrowDownUp, Loader2, ArrowLeftRight, Check } from 'lucide-react';
import { MAX_TRANSLATE_CHARS, SUPPORTED_LANGUAGES as LANGUAGES } from '@/lib/translate';

export function TextTranslatorTool() {
  const [text, setText] = useState('');
  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('hi');
  const [translated, setTranslated] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleSwap = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setText(translated);
    setTranslated(text);
    setError('');
  };

  const changeLanguage = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    // A translation belongs to the pair it was produced for; showing it under
    // a different target would mislabel the result.
    setTranslated('');
    setError('');
  };

  const handleTranslate = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError('');
    setTranslated('');

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, sourceLang, targetLang }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Translation failed.');
        return;
      }
      setTranslated(data.translatedText);
    } catch {
      setError('Failed to reach the translation service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(translated);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard not available
    }
  };

  const sourceLabel = LANGUAGES.find((l) => l.code === sourceLang)?.name || sourceLang;
  const targetLabel = LANGUAGES.find((l) => l.code === targetLang)?.name || targetLang;
  const sameLanguage = sourceLang === targetLang;

  return (
    <div className="card">
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Languages className="h-5 w-5 text-blue-500" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Text Translator
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sourceLang}
            onChange={(e) => changeLanguage(setSourceLang)(e.target.value)}
            className="input flex-1"
            aria-label="Source language"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.name}</option>
            ))}
          </select>
          <button
            onClick={handleSwap}
            title="Swap languages"
            className="rounded-lg border border-gray-300 p-2.5 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
            aria-label="Swap languages"
          >
            <ArrowLeftRight className="h-4 w-4 text-gray-600 dark:text-gray-400" />
          </button>
          <select
            value={targetLang}
            onChange={(e) => changeLanguage(setTargetLang)(e.target.value)}
            className="input flex-1"
            aria-label="Target language"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.name}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {sourceLabel}
              </label>
              <span className="text-xs text-gray-400">{text.length} / {MAX_TRANSLATE_CHARS}</span>
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              maxLength={MAX_TRANSLATE_CHARS}
              placeholder="Enter text to translate..."
              className="w-full rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {targetLabel}
              </label>
              {translated && (
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-green-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              )}
            </div>
            <textarea
              value={translated}
              readOnly
              rows={5}
              placeholder="Translation will appear here..."
              className="w-full rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            />
          </div>
        </div>

        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

        {sameLanguage && !error && (
          <p className="text-sm text-amber-600 dark:text-amber-400">
            Choose two different languages — the source and target are both {sourceLabel}.
          </p>
        )}

        <button
          onClick={handleTranslate}
          disabled={loading || !text.trim() || sameLanguage}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Translating...
            </>
          ) : (
            <>
              <ArrowDownUp className="h-4 w-4" />
              Translate
            </>
          )}
        </button>

        <div className="rounded-lg bg-blue-50 p-4 text-xs text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
          <strong>Privacy note:</strong> Translation supports up to {MAX_TRANSLATE_CHARS} characters per
          request across {LANGUAGES.length} languages. Your text is sent to ToolPilot&apos;s server and
          forwarded to Google Translate; MyMemory may be used as a fallback. ToolPilot does not
          intentionally store translation text, but external providers have their own data-handling
          policies. Do not submit confidential or sensitive information. Machine translation can miss
          nuance, so review important text before relying on it. See our{" "}
          <a href="/privacy" className="underline">Privacy Policy</a>.
        </div>
      </div>
    </div>
  );
}
