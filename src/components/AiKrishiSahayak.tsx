import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Loader2,
  BookmarkPlus,
  Check,
  AlertCircle,
  ArrowRight,
  Trash2,
  Lightbulb,
} from 'lucide-react';
import { useFarmSync } from '../context/FarmSyncContext';
import { TRANSLATIONS } from '../data/translations';
import type {
  RealtimeSuggestionResult,
  AiAskResult,
  AdvisoryCategory,
  AdvisoryPriority,
} from '../types/farm';

interface AiKrishiSahayakProps {
  externalPrompt?: string;
  externalPromptNonce?: number;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function AiKrishiSahayak({
  externalPrompt,
  externalPromptNonce,
  inputRef,
}: AiKrishiSahayakProps) {
  const {
    profile,
    plots,
    weather,
    mandi,
    conversations,
    saveAiConversation,
    deleteAiConversation,
    addAdvisory,
  } = useFarmSync();

  const t = TRANSLATIONS[profile.language];
  const [query, setQuery] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  // Real-time Gemini input analysis state
  const [liveSuggestions, setLiveSuggestions] = useState<RealtimeSuggestionResult | null>(null);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);

  // Full Gemini answer state
  const [askLoading, setAskLoading] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [latestAnswer, setLatestAnswer] = useState<{
    question: string;
    result: AiAskResult;
  } | null>(null);
  const [savedAdvisoryBanner, setSavedAdvisoryBanner] = useState(false);

  const localInputRef = useRef<HTMLInputElement | null>(null);
  const activeInputRef = inputRef || localInputRef;
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const weatherSummary = weather
    ? `${weather.temperatureC}°C, ${weather.condition}, ${weather.rainChance}% rain chance, humidity ${weather.humidity}%, wind ${weather.windSpeedKmh} km/h, spraying ${weather.sprayingSuitability}`
    : 'Seasonal weather';

  const mandiSummary = mandi
    ? mandi.rates
        .slice(0, 4)
        .map((r) => `${r.commodity} (${r.variety}): ₹${r.modalPrice}/q`)
        .join(', ')
    : 'Paddy ₹3,450/q, Ragi ₹3,150/q';

  // Sync external pre-filled prompt (e.g. from Pest Warning "Action" or Header Quick Ask)
  useEffect(() => {
    if (externalPromptNonce && externalPrompt !== undefined) {
      if (externalPrompt.trim()) {
        setQuery(externalPrompt);
      }
      setTimeout(() => {
        activeInputRef.current?.focus();
      }, 60);
    }
  }, [externalPrompt, externalPromptNonce, activeInputRef]);

  // Real-time debounced Gemini input analyzer
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 4) {
      setLiveSuggestions(null);
      setSuggestError(null);
      setSuggestLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSuggestLoading(true);
      setSuggestError(null);
      try {
        const res = await fetch('/api/ai/suggest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            input: trimmed,
            district: profile.district,
            language: profile.language,
            crops: plots.map((p) => `${p.crop} (${p.variety})`),
            weatherSummary,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Real-time analysis unavailable.');
        }
        setLiveSuggestions(data as RealtimeSuggestionResult);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSuggestError(
            err instanceof Error ? err.message : 'Unable to analyze input right now.'
          );
        }
      } finally {
        setSuggestLoading(false);
      }
    }, 480);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, profile.district, profile.language, plots, weatherSummary]);

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (trimmed.length < 2) return;

    setAskLoading(true);
    setAskError(null);
    setSavedAdvisoryBanner(false);
    setQuery(trimmed);

    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          district: profile.district,
          language: profile.language,
          plots: plots.map((p) => ({
            name: p.name,
            crop: p.crop,
            variety: p.variety,
            stage: p.stage,
            acres: p.acres,
          })),
          weatherSummary,
          mandiSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gemini AI could not complete your request.');
      }

      const result = data as AiAskResult;
      setLatestAnswer({ question: trimmed, result });
      setLiveSuggestions(null);

      await saveAiConversation({
        question: trimmed,
        answerSummary: result.answerSummary,
        actionSteps: result.actionSteps || [],
        cautionNote: result.cautionNote || '',
        language: profile.language,
        district: profile.district,
      });
    } catch (err) {
      setAskError(
        err instanceof Error ? err.message : 'Unable to reach Kisan Saathi AI.'
      );
    } finally {
      setAskLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(query);
  };

  const handleToggleVoice = () => {
    setVoiceNotice(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNotice(
        'Voice recognition is not supported in this browser. Type your question below for real-time Gemini suggestions.'
      );
      activeInputRef.current?.focus();
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang =
      profile.language === 'kn' ? 'kn-IN' : profile.language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setQuery(transcript);
      }
    };
    recognition.onerror = () => {
      setListening(false);
      setVoiceNotice('Microphone capture stopped. You can type your question directly.');
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const handlePinAdvisory = async () => {
    if (!latestAnswer?.result.recommendedAdvisory) return;
    const rec = latestAnswer.result.recommendedAdvisory;
    const validCategories: AdvisoryCategory[] = [
      'weather',
      'pest',
      'market',
      'irrigation',
      'scheme',
    ];
    const validPriorities: AdvisoryPriority[] = ['urgent', 'high', 'normal'];

    await addAdvisory({
      title: rec.title,
      description: rec.description,
      category: validCategories.includes(rec.category as AdvisoryCategory)
        ? (rec.category as AdvisoryCategory)
        : 'pest',
      priority: validPriorities.includes(rec.priority as AdvisoryPriority)
        ? (rec.priority as AdvisoryPriority)
        : 'high',
      crop: rec.crop || 'General',
      status: 'active',
      source: 'gemini-ai',
    });
    setSavedAdvisoryBanner(true);
  };

  return (
    <section
      aria-labelledby="ai-krishi-heading"
      className="bg-[#EEF7F1] border border-[#CFE4D6] rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <h2
          id="ai-krishi-heading"
          className="text-base sm:text-lg font-bold text-[#14532D] font-display"
        >
          {t.aiTitle}
        </h2>
        <span className="text-xs text-[#3C6A4D] font-medium">
          {t.aiSupports}
        </span>
      </div>

      <p className="text-sm text-[#355341] mb-4">{t.aiPromptIntro}</p>

      {/* Voice + Real-Time Input Bar */}
      <form
        onSubmit={handleFormSubmit}
        className="flex items-center gap-2 bg-white border border-[#C8DEC9] focus-within:border-[#14532D] focus-within:ring-2 focus-within:ring-[#14532D]/15 rounded-xl p-1.5 transition-all"
      >
        <button
          type="button"
          onClick={handleToggleVoice}
          aria-label={listening ? 'Stop voice input' : 'Start voice input'}
          aria-pressed={listening}
          className={`w-10 h-10 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
            listening
              ? 'bg-[#B91C1C] text-white'
              : 'bg-[#14532D] text-white hover:bg-[#114224]'
          }`}
        >
          {listening ? (
            <MicOff className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Mic className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        <label htmlFor="ai-krishi-input" className="sr-only">
          Ask Kisan Saathi AI
        </label>
        <input
          id="ai-krishi-input"
          ref={activeInputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.aiPlaceholder}
          className="flex-1 min-w-0 bg-transparent px-2 py-2 text-sm text-[#17211B] placeholder:text-[#6B7D72] focus:outline-none"
        />

        <button
          type="submit"
          disabled={askLoading || query.trim().length < 2}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#14532D] hover:bg-[#114224] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {askLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{t.askAi}</span>
        </button>
      </form>

      {voiceNotice && (
        <p className="mt-2 text-xs text-[#4A5E52]">{voiceNotice}</p>
      )}

      {/* Real-Time Gemini Input Analysis & Suggestions Panel */}
      {(suggestLoading || liveSuggestions || suggestError) && (
        <div
          aria-live="polite"
          className="mt-3 bg-white border border-[#D4E6DA] rounded-xl p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
              <Lightbulb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.realtimeSuggestionsTitle}</span>
            </div>
            {liveSuggestions && !suggestLoading && (
              <div className="text-xs text-[#4A6354] flex items-center gap-1.5">
                <span>{liveSuggestions.detectedIntent}</span>
                <span aria-hidden="true">·</span>
                <span>{liveSuggestions.detectedCrop}</span>
              </div>
            )}
          </div>

          {suggestLoading && (
            <div className="flex items-center gap-2 text-xs text-[#4A6354] py-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#14532D]" />
              <span>{t.analyzingInput}</span>
            </div>
          )}

          {suggestError && !suggestLoading && (
            <div className="flex items-start gap-2 text-xs text-[#B91C1C]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{suggestError}</span>
            </div>
          )}

          {liveSuggestions && !suggestLoading && (
            <div className="space-y-3">
              <p className="text-sm text-[#1E2E24] leading-relaxed">
                {liveSuggestions.instantInsight}
              </p>

              {liveSuggestions.suggestions?.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  {liveSuggestions.suggestions.map((sug, idx) => (
                    <button
                      key={`${sug}-${idx}`}
                      type="button"
                      onClick={() => submitQuestion(sug)}
                      className="group w-full text-left px-3 py-2 rounded-lg bg-[#F6FAF7] hover:bg-[#E7F4EC] border border-[#DCECE1] text-xs sm:text-sm font-medium text-[#184329] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span>{sug}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-[#14532D] opacity-60 group-hover:opacity-100 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Popular Quick Prompts */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#436150] mr-1">
          {t.popularPrompts}
        </span>
        {t.quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => submitQuestion(prompt)}
            className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#E3F1E8] border border-[#CBE0D2] text-xs font-medium text-[#1A432B] transition-colors cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Full Gemini Error State */}
      {askError && (
        <div
          role="alert"
          className="mt-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-[#991B1B]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{askError}</span>
        </div>
      )}

      {/* Full Structured Gemini Response */}
      {latestAnswer && (
        <div className="mt-4 bg-white border border-[#CFE4D6] rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#EEF2EC] pb-3">
            <div>
              <p className="text-xs text-[#556B5E] font-medium">Your question</p>
              <p className="text-sm font-semibold text-[#17211B]">
                {latestAnswer.question}
              </p>
            </div>
            {latestAnswer.result.recommendedAdvisory && (
              <button
                type="button"
                onClick={handlePinAdvisory}
                disabled={savedAdvisoryBanner}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#14532D]/25 text-[#14532D] hover:bg-[#ECF5EF] disabled:opacity-70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {savedAdvisoryBanner ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Saved to Advisories
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    Save to Advisories
                  </>
                )}
              </button>
            )}
          </div>

          <p className="text-sm text-[#1E2E24] leading-relaxed">
            {latestAnswer.result.answerSummary}
          </p>

          {latestAnswer.result.actionSteps?.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-[#14532D] mb-2">
                Recommended Action Steps
              </h3>
              <ol className="space-y-1.5 list-decimal list-inside text-sm text-[#2A3B31]">
                {latestAnswer.result.actionSteps.map((step, i) => (
                  <li key={i} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {latestAnswer.result.cautionNote && (
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3.5 py-2.5 text-xs text-[#854D0E] leading-relaxed">
              <span className="font-semibold">Field Caution: </span>
              {latestAnswer.result.cautionNote}
            </div>
          )}

          {latestAnswer.result.suggestedFollowUps?.length > 0 && (
            <div className="pt-2 border-t border-[#EEF2EC]">
              <p className="text-xs font-medium text-[#556B5E] mb-2">
                Suggested Follow-Up Questions
              </p>
              <div className="flex flex-wrap gap-2">
                {latestAnswer.result.suggestedFollowUps.map((f, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => submitQuestion(f)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F5F9F6] hover:bg-[#E7F3EC] border border-[#D4E6DA] text-xs font-medium text-[#184329] transition-colors cursor-pointer"
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Synced Recent History Preview */}
      {conversations.length > 0 && (
        <div className="mt-4 pt-3 border-t border-[#D2E5D7]">
          <p className="text-xs font-semibold text-[#355341] mb-2">
            Recent Synced Consultations ({conversations.length})
          </p>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {conversations.slice(0, 4).map((entry) => (
              <div
                key={entry.id}
                className="bg-white/85 border border-[#D6E6DC] rounded-lg px-3 py-2 flex items-start justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() =>
                    setLatestAnswer({
                      question: entry.question,
                      result: {
                        answerSummary: entry.answerSummary,
                        actionSteps: entry.actionSteps || [],
                        cautionNote: entry.cautionNote || '',
                        suggestedFollowUps: [],
                      },
                    })
                  }
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <p className="text-xs font-semibold text-[#17211B] truncate">
                    {entry.question}
                  </p>
                  <p className="text-xs text-[#526559] line-clamp-1 mt-0.5">
                    {entry.answerSummary}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => deleteAiConversation(entry.id)}
                  aria-label={`Delete consultation "${entry.question}"`}
                  className="text-[#78887D] hover:text-[#B91C1C] p-1 rounded cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
