import { useCallback, useEffect, useRef, useState } from "react";

interface Language { code: string; name: string; native: string; }
interface HistoryItem { id: string; input: string; output: string; source: string; target: string; timestamp: number; }
interface ApiUsage { count: number; date: string; }

const LANGUAGES: Language[] = [
  { code: "auto", name: "Auto Detect", native: "✨ Auto" },
  { code: "en", name: "English", native: "English" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "es", name: "Spanish", native: "Español" },
  { code: "fr", name: "French", native: "Français" },
  { code: "de", name: "German", native: "Deutsch" },
  { code: "zh", name: "Chinese", native: "中文" },
  { code: "ja", name: "Japanese", native: "日本語" },
  { code: "ru", name: "Russian", native: "Русский" },
  { code: "ar", name: "Arabic", native: "العربية" },
  { code: "pt", name: "Portuguese", native: "Português" },
  { code: "it", name: "Italian", native: "Italiano" },
  { code: "ko", name: "Korean", native: "한국어" },
  { code: "tr", name: "Turkish", native: "Türkçe" },
  { code: "bn", name: "Bengali", native: "বাংলা" },
  { code: "ur", name: "Urdu", native: "اردو" },
  { code: "nl", name: "Dutch", native: "Nederlands" },
  { code: "pl", name: "Polish", native: "Polski" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt" },
  { code: "th", name: "Thai", native: "ไทย" },
  { code: "id", name: "Indonesian", native: "Bahasa" },
  { code: "ta", name: "Tamil", native: "தமிழ்" },
  { code: "te", name: "Telugu", native: "తెలుగు" },
  { code: "mr", name: "Marathi", native: "मराठी" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml", name: "Malayalam", native: "മലയാളം" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
];

const QUICK_PHRASES = ["Hello, how are you?", "Thank you very much", "What is your name?", "I love programming", "Good morning", "Where is the station?", "How much does it cost?", "Nice to meet you"];
const MULTI_LANGS = ["hi", "es", "fr", "de", "zh", "ja", "ar", "ru"];
const MAX_CHARS = 50000;
const DAILY_LIMIT = 5000;

function chunkText(text: string, maxLen = 450): string[] {
  if (text.length <= maxLen) return [text];
  const chunks: string[] = [];
  const sentences = text.split(/(?<=[.!?।।\n])[\s]*/);
  let curr = "";
  for (const s of sentences) {
    if ((curr + " " + s).trim().length > maxLen) {
      if (curr.trim()) chunks.push(curr.trim());
      curr = s;
    } else {
      curr = curr ? curr + " " + s : s;
    }
  }
  if (curr.trim()) chunks.push(curr.trim());
  return chunks.length > 0 ? chunks : [text.slice(0, maxLen)];
}

export default function App() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [source, setSource] = useState("auto");
  const [target, setTarget] = useState("hi");
  const [detected, setDetected] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHist, setShowHist] = useState(false);
  const [listening, setListening] = useState(false);
  const [time, setTime] = useState<number | null>(null);
  const [multi, setMulti] = useState<Record<string, string>>({});
  const [showMulti, setShowMulti] = useState(false);
  const [favorites, setFavorites] = useState<HistoryItem[]>([]);
  const [apiUsage, setApiUsage] = useState<ApiUsage>({ count: 0, date: "" });
  const [showInfo, setShowInfo] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isDark, setIsDark] = useState(true);
  const [autoTranslate, setAutoTranslate] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [speaking, setSpeaking] = useState<"input" | "output" | null>(null);
  const [shareSupported, setShareSupported] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const h = localStorage.getItem("pml-history");
      const f = localStorage.getItem("pml-favorites");
      const u = localStorage.getItem("pml-usage");
      const theme = localStorage.getItem("pml-theme");
      const auto = localStorage.getItem("pml-auto-translate");
      if (h) setHistory(JSON.parse(h));
      if (f) setFavorites(JSON.parse(f));
      if (theme) setIsDark(theme === "dark");
      if (auto) setAutoTranslate(auto === "true");
      if (u) {
        const usage = JSON.parse(u);
        const today = new Date().toDateString();
        if (usage.date === today) setApiUsage(usage);
        else setApiUsage({ count: 0, date: today });
      }
      setShareSupported(!!navigator.share);
    } catch {}
  }, []);

  useEffect(() => { localStorage.setItem("pml-history", JSON.stringify(history.slice(0, 30))); }, [history]);
  useEffect(() => { localStorage.setItem("pml-favorites", JSON.stringify(favorites.slice(0, 20))); }, [favorites]);
  useEffect(() => { localStorage.setItem("pml-theme", isDark ? "dark" : "light"); }, [isDark]);
  useEffect(() => { localStorage.setItem("pml-auto-translate", String(autoTranslate)); }, [autoTranslate]);
  useEffect(() => { 
    const today = new Date().toDateString();
    localStorage.setItem("pml-usage", JSON.stringify({ ...apiUsage, date: today })); 
  }, [apiUsage]);

  const translateChunk = async (text: string, src: string, tgt: string): Promise<string> => {
    const langpair = src === "auto" ? `Autodetect|${tgt}` : `${src}|${tgt}`;
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langpair}`);
    const data = await res.json();
    if (data.responseStatus === 200 && data.responseData?.translatedText) {
      if (src === "auto" && data.responseData.detectedLanguage) {
        setDetected(data.responseData.detectedLanguage.toLowerCase().split("-")[0]);
      }
      return data.responseData.translatedText;
    }
    throw new Error("MyMemory failed");
  };

  const translateGoogle = async (text: string, src: string, tgt: string): Promise<string> => {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${src}&tl=${tgt}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data?.[0]) {
      if (src === "auto" && data[2]) setDetected(data[2].toLowerCase().split("-")[0]);
      return data[0].map((i: any[]) => i[0] || "").join("");
    }
    throw new Error("Google failed");
  };

  const translateText = async (text: string, src: string, tgt: string): Promise<string> => {
    try { return await translateChunk(text, src, tgt); } catch {}
    try { return await translateGoogle(text, src === "auto" ? "auto" : src, tgt); } catch {}
    throw new Error("All translation engines failed. Please try again.");
  };

  const handleTranslate = useCallback(async () => {
    if (!input.trim()) { setError("Please enter text to translate"); return; }
    if (input.length > MAX_CHARS) { setError(`Text too long. Maximum ${MAX_CHARS.toLocaleString()} characters allowed.`); return; }
    if (apiUsage.count > DAILY_LIMIT) { setError("Daily translation limit reached. Please try again tomorrow."); return; }
    
    setLoading(true);
    setError("");
    setDetected("");
    setTime(null);
    setProgress(0);
    const start = performance.now();
    
    try {
      const chunks = chunkText(input);
      const results: string[] = [];
      
      for (let i = 0; i < chunks.length; i++) {
        setProgress(Math.round(((i + 1) / chunks.length) * 100));
        results.push(await translateText(chunks[i], source, target));
        await new Promise(r => setTimeout(r, 100));
      }
      
      const final = results.join(" ").replace(/\s+/g, " ").trim();
      setTime(Math.round(performance.now() - start));
      setOutput(final);
      setApiUsage(prev => ({ ...prev, count: prev.count + chunks.length }));
      
      const item: HistoryItem = { id: Date.now().toString(), input: input.slice(0, 200), output: final.slice(0, 200), source, target, timestamp: Date.now() };
      setHistory(prev => [item, ...prev.filter(h => h.input !== input.slice(0, 200))].slice(0, 30));
      
      if (showMulti) {
        const previews: Record<string, string> = {};
        const shortInput = input.slice(0, 80);
        for (const l of MULTI_LANGS.filter(lang => lang !== target).slice(0, 6)) {
          try { previews[l] = await translateText(shortInput, "auto", l); } catch {}
        }
        setMulti(previews);
      }
    } catch (e: any) {
      setError(e.message || "Translation failed. Please try again.");
    } finally {
      setLoading(false);
      setProgress(0);
    }
  }, [input, source, target, showMulti, apiUsage.count]);

  // Auto-translate debounce
  useEffect(() => {
    if (!autoTranslate || !input.trim() || input.length > 2000) return;
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      handleTranslate();
    }, 1200);
    return () => { if (debounceRef.current) window.clearTimeout(debounceRef.current); };
  }, [input, source, target, autoTranslate, handleTranslate]);

  const handleSwap = useCallback(() => {
    if (source !== "auto" && output) {
      setSource(target);
      setTarget(source);
      setInput(output);
      setOutput(input);
    }
  }, [source, target, input, output]);

  const copyOutput = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadOutput = () => {
    if (!output) return;
    const blob = new Blob([`Source (${getLang(source)}):\n${input}\n\nTranslation (${getLang(target)}):\n${output}`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `translation-${target}-${new Date().toISOString().slice(0,10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 500000) { setError("File too large. Maximum 500KB allowed."); return; }
    const r = new FileReader();
    r.onload = ev => {
      const text = (ev.target?.result as string) || "";
      if (text.length > MAX_CHARS) { 
        setError(`File content too large. Maximum ${MAX_CHARS.toLocaleString()} characters. Your file has ${text.length.toLocaleString()} characters.`); 
        return; 
      }
      setInput(text);
      setError("");
    };
    r.readAsText(f);
    if (fileRef.current) fileRef.current.value = "";
  };

  const clearAll = () => { setInput(""); setOutput(""); setDetected(""); setError(""); setTime(null); setMulti({}); areaRef.current?.focus(); };

  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setError("Voice input not supported in this browser"); return; }
    const rec = new SR();
    recognitionRef.current = rec;
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = source === "auto" ? "en-US" : source;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => { setListening(false); };
    rec.onresult = (ev: any) => setInput(prev => prev + " " + ev.results[0][0].transcript);
    rec.start();
  };

  const addFavorite = () => {
    if (!input || !output) return;
    const item: HistoryItem = { id: Date.now().toString(), input: input.slice(0, 200), output: output.slice(0, 200), source, target, timestamp: Date.now() };
    setFavorites(prev => [item, ...prev.filter(f => f.input !== input.slice(0, 200))].slice(0, 20));
  };

  const speak = (text: string, lang: string, type: "input" | "output") => {
    if (!text || !("speechSynthesis" in window)) { setError("Text-to-speech not supported"); return; }
    window.speechSynthesis.cancel();
    if (speaking === type) { setSpeaking(null); return; }
    const utter = new SpeechSynthesisUtterance(text.slice(0, 300));
    utter.lang = lang === "auto" ? "en-US" : lang;
    utter.rate = 0.95;
    utter.onend = () => setSpeaking(null);
    utter.onerror = () => setSpeaking(null);
    setSpeaking(type);
    window.speechSynthesis.speak(utter);
  };

  const shareTranslation = async () => {
    if (!output || !navigator.share) return;
    try {
      await navigator.share({
        title: "Translation by PrivMITLab",
        text: `${input.slice(0, 100)}...\n\n→ ${output.slice(0, 200)}...`,
        url: window.location.href
      });
    } catch {}
  };

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.length > MAX_CHARS) {
        setError(`Clipboard text too long. Maximum ${MAX_CHARS.toLocaleString()} characters.`);
        return;
      }
      setInput(text);
      setError("");
    } catch {
      setError("Cannot access clipboard. Please paste manually.");
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); handleTranslate(); }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "s") { e.preventDefault(); handleSwap(); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); copyOutput(); }
      if (e.key === "Escape") { setShowHist(false); setShowInfo(false); window.speechSynthesis.cancel(); setSpeaking(null); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleTranslate, handleSwap]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  const getLang = useCallback((c: string) => LANGUAGES.find(l => l.code === c)?.native || c, []);
  const charCount = input.length;
  const charPct = Math.min((charCount / MAX_CHARS) * 100, 100);
  const usagePct = Math.min((apiUsage.count / DAILY_LIMIT) * 100, 100);
  const isNearLimit = usagePct > 80;

  const bgClass = isDark
    ? "bg-[#0a0a0f] text-zinc-100"
    : "bg-[#f8fafc] text-zinc-900";
  const cardBg = isDark
    ? "from-zinc-900/60 to-zinc-900/30 border-white/10"
    : "from-white to-zinc-50 border-zinc-200";
  const headerBg = isDark
    ? "bg-[#0a0a0f]/80 border-white/5"
    : "bg-white/80 border-zinc-200";
  const muted = isDark ? "text-zinc-400" : "text-zinc-600";
  const inputBg = isDark ? "bg-transparent text-zinc-100 placeholder-zinc-600" : "bg-transparent text-zinc-900 placeholder-zinc-400";

  return (
    <div className={`min-h-screen transition-colors duration-500 ${bgClass}`}>
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute -top-40 -right-40 w-96 h-96 rounded-full blur-3xl animate-pulse ${isDark ? "bg-violet-600/10" : "bg-violet-300/20"}`} />
        <div className={`absolute -bottom-40 -left-40 w-96 h-96 rounded-full blur-3xl animate-pulse ${isDark ? "bg-fuchsia-600/10" : "bg-fuchsia-300/20"}`} style={{ animationDelay: "1s" }} />
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-3xl ${isDark ? "bg-violet-900/5" : "bg-violet-200/10"}`} />
      </div>

      {/* Header */}
      <header className={`sticky top-0 z-50 backdrop-blur-xl border-b ${headerBg}`}>
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 group cursor-pointer">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-xl blur-lg opacity-50 group-hover:opacity-75 transition-opacity" />
              <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-lg transform group-hover:scale-105 transition-transform">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0014.07 6H17V4h-7V2H8v2H1v2h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z" fill="white"/></svg>
              </div>
            </div>
            <div>
              <h1 className={`font-bold text-base bg-gradient-to-r ${isDark ? "from-white to-zinc-400" : "from-zinc-900 to-zinc-600"} bg-clip-text text-transparent`}>PrivMITLab</h1>
              <p className={`text-[10px] ${muted} font-medium tracking-wide`}>UNIVERSAL TRANSLATOR</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span></span>
              <span className="text-[11px] text-emerald-400 font-medium">Online</span>
            </div>
            <button onClick={() => setAutoTranslate(v => !v)} className={`hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-medium transition-all hover:scale-105 ${autoTranslate ? "bg-violet-500/20 text-violet-300 border border-violet-500/30" : `${isDark ? "bg-white/5 border-white/10 text-zinc-400" : "bg-zinc-100 border-zinc-200 text-zinc-600"}`}`} title="Auto-translate as you type">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
              {autoTranslate ? "Auto ON" : "Auto OFF"}
            </button>
            <button onClick={() => setIsDark(v => !v)} className={`p-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 ${isDark ? "bg-white/5 border border-white/10 hover:bg-white/10" : "bg-zinc-100 border border-zinc-200 hover:bg-zinc-200"}`} title="Toggle theme">
              {isDark ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-zinc-400"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-zinc-600"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
              )}
            </button>
            <button onClick={() => setShowInfo(!showInfo)} className={`p-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 ${isDark ? "bg-white/5 border border-white/10 hover:bg-white/10" : "bg-zinc-100 border border-zinc-200 hover:bg-zinc-200"}`} title="API Info">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={muted}><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
            </button>
            <button onClick={() => setShowHist(!showHist)} className={`p-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 ${isDark ? "bg-white/5 border border-white/10 hover:bg-white/10" : "bg-zinc-100 border border-zinc-200 hover:bg-zinc-200"}`} title="History">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={muted}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            </button>
            <a href="https://github.com/PrivMITLab" target="_blank" rel="noreferrer" className="hidden md:flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600/20 to-fuchsia-600/20 border border-violet-500/30 hover:border-violet-500/50 text-violet-300 hover:text-violet-200 transition-all hover:scale-105 active:scale-95">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
              <span className="text-[12px] font-medium">@PrivMITLab</span>
            </a>
          </div>
        </div>
      </header>

      {/* Privacy Banner */}
      <div className="relative overflow-hidden border-b border-amber-500/10">
        <div className="absolute inset-0 bg-gradient-to-r from-amber-600/5 via-amber-500/10 to-amber-600/5" />
        <div className="relative max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="text-amber-400 flex-shrink-0"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2"/></svg>
          <p className={`text-[11px] sm:text-[12px] ${isDark ? "text-amber-200/80" : "text-amber-800/80"}`}><span className={`font-semibold ${isDark ? "text-amber-300" : "text-amber-700"}`}>Privacy-first:</span> No tracking • No analytics • No logs • Your text stays private</p>
        </div>
      </div>

      <main className="relative max-w-7xl mx-auto px-4 py-6 space-y-5">
        {/* API Info Panel */}
        {showInfo && (
          <div className={`animate-in slide-in-from-top-2 fade-in duration-300 p-5 rounded-2xl bg-gradient-to-br ${cardBg} backdrop-blur-sm`}>
            <div className="flex items-start justify-between mb-4">
              <h3 className="font-semibold flex items-center gap-2"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-violet-400"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>API Information & Limits</h3>
              <button onClick={() => setShowInfo(false)} className={`p-1 rounded-lg hover:bg-white/10 ${muted} hover:text-white transition`}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`p-4 rounded-xl ${isDark ? "bg-white/5 border-white/10" : "bg-zinc-50 border-zinc-200"} border`}>
                <p className={`text-[11px] ${muted} uppercase tracking-wide mb-1`}>Character Limit</p>
                <p className="text-lg font-semibold">50,000</p>
                <p className={`text-[11px] ${muted} mt-1`}>Per translation</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? "bg-white/5 border-white/10" : "bg-zinc-50 border-zinc-200"} border`}>
                <p className={`text-[11px] ${muted} uppercase tracking-wide mb-1`}>Daily API Calls</p>
                <p className="text-lg font-semibold">~5,000</p>
                <p className={`text-[11px] ${muted} mt-1`}>Free tier</p>
              </div>
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <p className="text-[11px] text-amber-400 uppercase tracking-wide mb-1">Today&apos;s Usage</p>
                <p className="text-lg font-semibold text-amber-300">{apiUsage.count.toLocaleString()}</p>
                <div className="mt-2 h-1.5 bg-black/30 rounded-full overflow-hidden"><div className={`h-full rounded-full transition-all ${isNearLimit ? "bg-rose-500" : "bg-amber-500"}`} style={{ width: `${usagePct}%` }}/></div>
                <p className="text-[10px] text-amber-400/70 mt-1">{usagePct.toFixed(1)}% used</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? "bg-white/5 border-white/10" : "bg-zinc-50 border-zinc-200"} border`}>
                <p className={`text-[11px] ${muted} uppercase tracking-wide mb-1`}>Translation Engines</p>
                <p className="text-[12px] font-medium">MyMemory + Google</p>
                <p className={`text-[11px] ${muted} mt-1`}>Auto-failover</p>
              </div>
            </div>
            {isNearLimit && (
              <div className="mt-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[12px] text-rose-300">
                ⚠️ Approaching daily limit. Some translations may fail when limit is reached.
              </div>
            )}
          </div>
        )}

        {/* History Panel */}
        {showHist && history.length > 0 && (
          <div className={`animate-in slide-in-from-top-2 p-4 rounded-2xl bg-gradient-to-br ${cardBg} backdrop-blur-sm`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className={`font-medium text-[13px] ${isDark ? "text-zinc-300" : "text-zinc-700"} flex items-center gap-2`}>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                Recent Translations
              </h3>
              <button onClick={() => setHistory([])} className={`text-[11px] px-2 py-1 rounded-lg ${isDark ? "bg-rose-500/10 text-rose-400 hover:bg-rose-500/20" : "bg-rose-50 text-rose-600 hover:bg-rose-100"} transition`}>Clear All</button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {history.map(h => (
                <div key={h.id} onClick={() => { setInput(h.input); setOutput(h.output); setSource(h.source); setTarget(h.target); setShowHist(false); }} className={`group flex items-center gap-3 p-3 rounded-xl ${isDark ? "bg-white/5 hover:bg-white/10 border-white/5 hover:border-white/20" : "bg-zinc-50 hover:bg-zinc-100 border-zinc-200 hover:border-zinc-300"} border cursor-pointer transition`}>
                  <span className={`text-[10px] px-2 py-1 rounded-full ${isDark ? "bg-violet-500/20 text-violet-300" : "bg-violet-100 text-violet-700"} font-medium`}>{getLang(h.source)}→{getLang(h.target)}</span>
                  <span className={`flex-1 text-[13px] truncate ${isDark ? "text-zinc-300" : "text-zinc-700"}`}>{h.input}</span>
                  <span className={`text-[10px] ${muted}`}>{new Date(h.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Favorites */}
        {favorites.length > 0 && (
          <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-950/20 to-transparent border border-rose-500/10">
            <h3 className={`font-medium text-[13px] ${isDark ? "text-zinc-300" : "text-zinc-700"} mb-3 flex items-center gap-2`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-rose-400"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
              Favorites ({favorites.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {favorites.map(f => (
                <div key={f.id} className={`group flex items-center gap-2 px-3 py-2 rounded-xl ${isDark ? "bg-white/5 border-white/10 hover:border-rose-500/30" : "bg-white border-zinc-200 hover:border-rose-300"} border transition cursor-pointer`} onClick={() => { setInput(f.input); setOutput(f.output); setSource(f.source); setTarget(f.target); }}>
                  <span className={`text-[11px] ${muted}`}>{getLang(f.source)}→{getLang(f.target)}</span>
                  <span className={`text-[12px] ${isDark ? "text-zinc-300" : "text-zinc-700"} max-w-[150px] truncate`}>{f.input}</span>
                  <button onClick={e => { e.stopPropagation(); setFavorites(prev => prev.filter(i => i.id !== f.id)); }} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-rose-500/20 text-rose-400 transition"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Language Selector */}
        <div className={`p-4 rounded-2xl bg-gradient-to-br ${cardBg} backdrop-blur-sm`}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-xl blur opacity-0 group-hover:opacity-30 transition" />
              <select value={source} onChange={e => setSource(e.target.value)} className={`relative appearance-none ${isDark ? "bg-zinc-900 border-white/10 text-white" : "bg-white border-zinc-300 text-zinc-900"} border text-[13px] py-2.5 pl-4 pr-10 rounded-xl focus:outline-none focus:border-violet-500/50 cursor-pointer hover:border-white/20 transition`}>
                {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.native}</option>)}
              </select>
              <svg className={`absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 ${muted} pointer-events-none`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
            </div>

            <button onClick={handleSwap} disabled={source === "auto" || !output} className={`group relative p-2.5 rounded-xl transition-all duration-300 ${source === "auto" || !output ? `${isDark ? "bg-zinc-900 text-zinc-600" : "bg-zinc-100 text-zinc-400"} cursor-not-allowed` : "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-900/30 hover:shadow-violet-900/50 hover:scale-110 active:scale-95"}`} title="Swap Languages">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="transform group-hover:rotate-180 transition-transform duration-300"><path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4"/></svg>
            </button>

            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-xl blur opacity-0 group-hover:opacity-30 transition" />
              <select value={target} onChange={e => { setTarget(e.target.value); if (input.trim() && output && !autoTranslate) setTimeout(handleTranslate, 150); }} className={`relative appearance-none ${isDark ? "bg-zinc-900 border-white/10 text-white" : "bg-white border-zinc-300 text-zinc-900"} border text-[13px] py-2.5 pl-4 pr-10 rounded-xl focus:outline-none focus:border-violet-500/50 cursor-pointer hover:border-white/20 transition`}>
                {LANGUAGES.filter(l => l.code !== "auto").map(l => <option key={l.code} value={l.code}>{l.native}</option>)}
              </select>
              <svg className={`absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 ${muted} pointer-events-none`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
            </div>

            {detected && (
              <span className="animate-in fade-in slide-in-from-left-2 px-3 py-1.5 text-[11px] bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20 font-medium">
                Detected: {getLang(detected)}
              </span>
            )}

            <div className="flex-1" />

            <button onClick={() => setShowMulti(!showMulti)} className={`px-4 py-2 rounded-xl text-[12px] font-medium transition-all hover:scale-105 active:scale-95 ${showMulti ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg" : `${isDark ? "bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10" : "bg-zinc-100 border-zinc-200 text-zinc-700 hover:bg-zinc-200"}`}`}>
              <svg className="w-4 h-4 inline mr-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
              Multi-Preview
            </button>
          </div>
        </div>

        {/* Main Translation Grid */}
        <div className="grid lg:grid-cols-2 gap-5">
          {/* Input Panel */}
          <div className="space-y-4">
            <div className={`rounded-2xl bg-gradient-to-br ${cardBg} overflow-hidden backdrop-blur-sm`}>
              <div className={`px-4 py-3 border-b ${isDark ? "border-white/5" : "border-zinc-200"} flex items-center justify-between`}>
                <span className={`text-[12px] ${muted} font-medium flex items-center gap-2`}>
                  <span className="w-2 h-2 rounded-full bg-violet-500" />
                  Source Text {source !== "auto" && `• ${getLang(source)}`}
                </span>
                <div className="flex items-center gap-1">
                  <button onClick={() => speak(input, source, "input")} disabled={!input} className={`p-2 rounded-lg transition-all ${speaking === "input" ? "bg-violet-500/20 text-violet-400" : `${muted} hover:text-white hover:bg-white/10`} disabled:opacity-30`} title="Speak text">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
                  </button>
                  <button onClick={pasteFromClipboard} className={`p-2 ${muted} hover:text-white hover:bg-white/10 rounded-lg transition`} title="Paste from clipboard">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg>
                  </button>
                  <button onClick={startVoice} className={`p-2 rounded-lg transition-all ${listening ? "bg-rose-500/20 text-rose-400 animate-pulse" : `${muted} hover:text-white hover:bg-white/10`}`} title="Voice Input">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
                  </button>
                  <button onClick={() => fileRef.current?.click()} className={`p-2 ${muted} hover:text-white hover:bg-white/10 rounded-lg transition`} title="Upload .txt/.md">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  </button>
                  <input ref={fileRef} type="file" accept=".txt,.md" onChange={handleFile} className="hidden" />
                  <button onClick={clearAll} className={`p-2 ${muted} hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition`} title="Clear">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  </button>
                </div>
              </div>
              <textarea ref={areaRef} value={input} onChange={e => setInput(e.target.value)} placeholder="Type, paste, or upload text to translate..." className={`w-full h-64 p-4 ${inputBg} text-[14px] resize-none focus:outline-none leading-relaxed`} maxLength={MAX_CHARS} />
              <div className={`px-4 py-3 border-t ${isDark ? "border-white/5" : "border-zinc-200"}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button onClick={handleTranslate} disabled={loading || !input.trim()} className="group relative px-6 py-2.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 disabled:from-zinc-800 disabled:to-zinc-800 disabled:text-zinc-600 text-white text-[13px] font-semibold rounded-xl transition-all shadow-lg shadow-violet-900/30 hover:shadow-violet-900/50 hover:scale-105 active:scale-95 disabled:hover:scale-100 flex items-center gap-2 overflow-hidden">
                    {loading && <div className="absolute inset-0 bg-gradient-to-r from-violet-600 to-fuchsia-600"><div className="absolute inset-0 bg-white/20" style={{ width: `${progress}%`, transition: "width 0.3s" }}/></div>}
                    <span className="relative flex items-center gap-2">
                      {loading ? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Translating {progress}%</>) : (<><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0014.07 6H17V4h-7V2H8v2H1v2h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z" fill="white"/></svg>Translate</>)}
                    </span>
                  </button>
                  <div className="flex items-center gap-3">
                    {time && <span className="text-[11px] text-emerald-400 flex items-center gap-1 animate-in fade-in"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>{time}ms</span>}
                    <div className="flex items-center gap-2">
                      <div className={`w-24 h-1.5 ${isDark ? "bg-zinc-800" : "bg-zinc-200"} rounded-full overflow-hidden`}><div className={`h-full rounded-full transition-all duration-300 ${charPct > 90 ? "bg-rose-500" : charPct > 70 ? "bg-amber-500" : "bg-violet-500"}`} style={{ width: `${charPct}%` }}/></div>
                      <span className={`text-[11px] ${charPct > 90 ? "text-rose-400" : charPct > 70 ? "text-amber-400" : muted}`}>{charCount.toLocaleString()}/{(MAX_CHARS/1000)}K</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Phrases */}
            <div className="flex flex-wrap gap-2">
              <span className={`text-[11px] ${muted} py-1.5`}>Quick phrases:</span>
              {QUICK_PHRASES.map((p, i) => (
                <button key={i} onClick={() => setInput(p)} className={`text-[11px] px-3 py-1.5 ${isDark ? "bg-white/5 border-white/10 hover:border-violet-500/30 hover:bg-violet-500/10 text-zinc-400 hover:text-violet-300" : "bg-zinc-100 border-zinc-200 hover:border-violet-300 hover:bg-violet-50 text-zinc-600 hover:text-violet-700"} border rounded-lg transition-all hover:scale-105 active:scale-95`}>{p}</button>
              ))}
            </div>

            {/* Multi-Language Preview */}
            {showMulti && Object.keys(multi).length > 0 && (
              <div className="animate-in fade-in slide-in-from-bottom-2 p-4 rounded-2xl bg-gradient-to-br from-violet-950/30 to-transparent border border-violet-500/20">
                <h4 className={`text-[12px] font-semibold ${isDark ? "text-zinc-300" : "text-zinc-700"} mb-3 flex items-center gap-2`}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-violet-400"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                  Multi-Language Preview
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Object.entries(multi).map(([lang, text]) => (
                    <div key={lang} className={`p-3 rounded-xl ${isDark ? "bg-white/5 border-white/10 hover:border-violet-500/30" : "bg-white border-zinc-200 hover:border-violet-300"} border transition group cursor-pointer`} onClick={() => { setTarget(lang); setOutput(text); }}>
                      <span className={`text-[10px] ${muted} font-medium`}>{getLang(lang)}</span>
                      <p className={`text-[12px] ${isDark ? "text-zinc-200" : "text-zinc-800"} truncate mt-1`}>{text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Output Panel */}
          <div className="space-y-4">
            <div className={`rounded-2xl bg-gradient-to-br ${cardBg} overflow-hidden backdrop-blur-sm`}>
              <div className={`px-4 py-3 border-b ${isDark ? "border-white/5" : "border-zinc-200"} flex items-center justify-between`}>
                <span className={`text-[12px] ${muted} font-medium flex items-center gap-2`}>
                  <span className="w-2 h-2 rounded-full bg-fuchsia-500" />
                  Translation • {getLang(target)}
                </span>
                <div className="flex items-center gap-1">
                  <button onClick={() => setIsEditing(v => !v)} disabled={!output} className={`p-2 ${muted} hover:text-white hover:bg-white/10 rounded-lg transition disabled:opacity-30`} title={isEditing ? "Finish editing" : "Edit translation"}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button onClick={() => speak(output, target, "output")} disabled={!output} className={`p-2 rounded-lg transition ${speaking === "output" ? "bg-violet-500/20 text-violet-400" : `${muted} hover:text-white hover:bg-white/10`} disabled:opacity-30`} title="Speak translation">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
                  </button>
                  {shareSupported && (
                    <button onClick={shareTranslation} disabled={!output} className={`p-2 ${muted} hover:text-white hover:bg-white/10 rounded-lg transition disabled:opacity-30`} title="Share">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                    </button>
                  )}
                  <button onClick={addFavorite} disabled={!output} className={`p-2 ${muted} hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition disabled:opacity-30`} title="Add to Favorites">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                  </button>
                  <button onClick={copyOutput} disabled={!output} className="p-2 text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition disabled:opacity-30" title="Copy">
                    {copied ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>}
                  </button>
                  <button onClick={downloadOutput} disabled={!output} className={`p-2 ${muted} hover:text-white hover:bg-white/10 rounded-lg transition disabled:opacity-30`} title="Download">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  </button>
                </div>
              </div>
              <div className="w-full h-64 p-4 overflow-auto">
                {isEditing ? (
                  <textarea value={output} onChange={e => setOutput(e.target.value)} className={`w-full h-full ${inputBg} text-[14px] resize-none focus:outline-none leading-relaxed`} placeholder="Edit translation..." />
                ) : (
                  output ? <p className={`text-[14px] ${isDark ? "text-zinc-100" : "text-zinc-900"} leading-relaxed whitespace-pre-wrap animate-in fade-in`}>{output}</p> : <p className={`text-[14px] ${isDark ? "text-zinc-600" : "text-zinc-400"} italic`}>Translation will appear here...</p>
                )}
              </div>
              {output && (
                <div className={`px-4 py-3 border-t ${isDark ? "border-white/5" : "border-zinc-200"} flex items-center justify-between text-[11px] ${muted}`}>
                  <span>{output.split(/\s+/).filter(Boolean).length.toLocaleString()} words</span>
                  <span>{output.length.toLocaleString()} characters</span>
                </div>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="animate-in fade-in slide-in-from-top-2 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[13px] flex items-start gap-3">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0 mt-0.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                <div><strong>Error:</strong> {error}</div>
              </div>
            )}

            {/* Copy Success Toast */}
            {copied && (
              <div className="animate-in fade-in slide-in-from-bottom-2 fixed bottom-6 right-6 px-4 py-2 rounded-xl bg-emerald-500 text-white text-[13px] font-medium flex items-center gap-2 shadow-lg z-50">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
                Copied to clipboard!
              </div>
            )}
          </div>
        </div>

        {/* Keyboard Shortcuts */}
        <div className={`flex flex-wrap items-center justify-center gap-4 py-4 text-[11px] ${isDark ? "text-zinc-600" : "text-zinc-500"}`}>
          <span className="flex items-center gap-1.5"><kbd className={`px-2 py-1 ${isDark ? "bg-white/5 border-white/10" : "bg-zinc-100 border-zinc-200"} border rounded text-[10px] font-mono`}>⌘</kbd><kbd className={`px-2 py-1 ${isDark ? "bg-white/5 border-white/10" : "bg-zinc-100 border-zinc-200"} border rounded text-[10px] font-mono`}>↵</kbd><span className={muted}>Translate</span></span>
          <span className={isDark ? "text-zinc-800" : "text-zinc-300"}>•</span>
          <span className="flex items-center gap-1.5"><kbd className={`px-2 py-1 ${isDark ? "bg-white/5 border-white/10" : "bg-zinc-100 border-zinc-200"} border rounded text-[10px] font-mono`}>⌘</kbd><kbd className={`px-2 py-1 ${isDark ? "bg-white/5 border-white/10" : "bg-zinc-100 border-zinc-200"} border rounded text-[10px] font-mono`}>K</kbd><span className={muted}>Copy</span></span>
          <span className={isDark ? "text-zinc-800" : "text-zinc-300"}>•</span>
          <span className="flex items-center gap-1.5"><kbd className={`px-2 py-1 ${isDark ? "bg-white/5 border-white/10" : "bg-zinc-100 border-zinc-200"} border rounded text-[10px] font-mono`}>ESC</kbd><span className={muted}>Close Panels</span></span>
        </div>
      </main>

      {/* Footer */}
      <footer className={`border-t ${isDark ? "border-white/5" : "border-zinc-200"} mt-8`}>
        <div className="max-w-7xl mx-auto px-4 py-5">
          <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] ${muted}`}>
            <div className="flex items-center gap-2">
              <span>© 2024 PrivMITLab</span>
              <span className={isDark ? "text-zinc-800" : "text-zinc-300"}>•</span>
              <a href="https://github.com/PrivMITLab" target="_blank" rel="noreferrer" className="hover:text-violet-400 transition">@PrivMITLab</a>
            </div>
            <div className="flex items-center gap-2 text-zinc-600">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="text-amber-500"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              <span>Build Open. Stay Private.</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
