
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { User, Loader2, Sparkles, Hash, Wind, Send, Palette, Sun, Volume2, Calendar, X, ChevronLeft, ChevronRight, Moon, Check, ChevronDown } from 'lucide-react';
import { BirthData, Gender, LunarDate, AppTheme } from './types';
import { getCanChiYear, getCanChiMonth, getCanChiDay, convertSolarToLunar, convertLunarToSolar, getHourCanChi, getElementByYear, getDaysInMonth, getStartDayOfMonth, getZodiacSign } from './utils/lunar';
import TuViChart from './components/TuViChart';
import { getInterpretation, askOracle, generateSpeech, analyzeDayDetails } from './services/gemini';

const STORAGE_KEY = 'vmd_user_data';
const THEME_KEY = 'vmd_user_theme';

const POEMS = [
  "Mỗi người có một vì sao\nChiếu soi số phận thấp cao đời người.",
  "Thiên cơ vốn dĩ mịt mờ\nHữu duyên sẽ thấy bến bờ bình an.",
  "Bát tự định sẵn âm dương\nTu thân tích đức tỏ tường vận may.",
  "Trăng thanh sao sáng trên đầu\nMệnh trung hữu định chẳng cầu cũng nên.",
  "Số kia đã định sẵn rồi\nNhân hòa đức độ đổi dời phong ba.",
  "Tử vi diệu toán khôn lường\nSoi vào vạn dặm dặm đường nhân sinh."
];

const App: React.FC = () => {
  const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  const savedTheme = (localStorage.getItem(THEME_KEY) as AppTheme) || AppTheme.GEMINI;

  const [isLunarInput, setIsLunarInput] = useState(false);
  const [isPm, setIsPm] = useState(false);
  const [theme, setTheme] = useState<AppTheme>(savedTheme);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [formData, setFormData] = useState<BirthData>(savedData || {
    name: '',
    day: new Date().getDate(),
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    hour: 12,
    minute: 0,
    gender: Gender.MALE,
  });

  const [focusAreas, setFocusAreas] = useState<string[]>(['Sự nghiệp', 'Tình duyên']);
  const [result, setResult] = useState<any>(null);
  const [interpretation, setInterpretation] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [currentPoem, setCurrentPoem] = useState('');
  const [tab, setTab] = useState<'chart' | 'reading' | 'oracle'>('chart');
  
  const [oracleQuestion, setOracleQuestion] = useState('');
  const [oracleChat, setOracleChat] = useState<{ role: 'user' | 'bot', text: string }[]>([]);
  const [oracleLoading, setOracleLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Calendar State
  const [calDate, setCalDate] = useState({ month: new Date().getMonth() + 1, year: new Date().getFullYear() });
  const [selectedDate, setSelectedDate] = useState<any>(null);
  const [dayAnalysis, setDayAnalysis] = useState<any>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);

  const availableFocus = ['Sự nghiệp', 'Tình duyên', 'Sức khỏe', 'Tài lộc', 'Gia đạo', 'Con cái'];

  const formattedInterpretation = useMemo(() => {
    if (!interpretation) return null;
    return (
      <div className="space-y-6 animate-reveal py-4 px-2">
        {interpretation.split('\n').filter(line => line.trim()).map((line, i) => {
          if (line.match(/^\d+\./) || line.startsWith('##')) {
            return (
              <h3 key={i} className="text-xl md:text-2xl font-black font-traditional theme-accent-text border-b border-black/5 dark:border-white/10 pb-2 mt-8 first:mt-0 flex items-center gap-2 whitespace-nowrap overflow-hidden text-ellipsis">
                <Sparkles size={18} className="opacity-50 shrink-0" />
                {line.trim().replace(/^#+\s*/, '')}
              </h3>
            );
          }
          const isListItem = line.trim().startsWith('•') || line.trim().startsWith('-') || line.trim().startsWith('*');
          if (isListItem) {
             return (
               <div key={i} className="flex gap-3 pl-4 md:pl-6 group">
                 <span className="theme-accent-text mt-1.5 transition-transform group-hover:scale-125">•</span>
                 <p className="text-base md:text-lg leading-relaxed font-medium opacity-90 group-hover:opacity-100 transition-opacity">{line.trim().replace(/^[•\-*]\s*/, '')}</p>
               </div>
             );
          }
          return (
            <p key={i} className="text-base md:text-lg leading-relaxed font-medium opacity-85 text-justify">
              {line.trim()}
            </p>
          );
        })}
      </div>
    );
  }, [interpretation]);

  useEffect(() => {
    const canvas = document.getElementById('bg-canvas') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let stars: any[] = [];
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    let mouse = { x: width / 2, y: height / 2, tx: width / 2, ty: height / 2 };
    const getThemeConfig = (t: AppTheme) => {
      switch (t) {
        case AppTheme.GEMINI: return { dot: '#60a5fa', line: 'rgba(96, 165, 250, 0.1)', glow: 'rgba(30, 58, 138, 0.3)' };
        case AppTheme.GOLDEN: return { dot: '#fbbf24', line: 'rgba(251, 191, 36, 0.1)', glow: 'rgba(69, 26, 3, 0.3)' };
        case AppTheme.MYSTIC: return { dot: '#c084fc', line: 'rgba(192, 132, 252, 0.1)', glow: 'rgba(147, 51, 234, 0.4)' };
        case AppTheme.CRIMSON: return { dot: '#f87171', line: 'rgba(248, 113, 113, 0.1)', glow: 'rgba(69, 10, 10, 0.3)' };
        case AppTheme.CELESTIAL: return { dot: '#1e40af', line: 'rgba(30, 64, 175, 0.05)', glow: 'rgba(30, 64, 175, 0.4)' };
        default: return { dot: '#fde68a', line: 'rgba(253, 230, 138, 0.1)', glow: 'rgba(0,0,0,0)' };
      }
    };
    class Star {
      x: number; y: number; z: number; s: number;
      constructor() { this.reset(); }
      reset() { this.x = (Math.random() - 0.5) * width * 2.5; this.y = (Math.random() - 0.5) * height * 2.5; this.z = Math.random() * width; this.s = Math.random() * 1.5 + 0.3; }
      update() { this.z -= 1.0; if (this.z <= 0) this.reset(); }
      draw(cfg: any) {
        const k = 128 / this.z;
        const px = this.x * k + width / 2 + (mouse.x - width / 2) * (1 / this.z * 70);
        const py = this.y * k + height / 2 + (mouse.y - height / 2) * (1 / this.z * 70);
        const size = this.s * k * 0.7;
        if (px < 0 || px > width || py < 0 || py > height) return null;
        ctx!.beginPath(); ctx!.arc(px, py, size, 0, Math.PI * 2); ctx!.fillStyle = cfg.dot; ctx!.globalAlpha = Math.min(1, (width - this.z) / width); ctx!.fill(); ctx!.globalAlpha = 1;
        return { px, py };
      }
    }
    const init = () => { stars = Array.from({ length: 180 }, () => new Star()); };
    const loop = () => {
      ctx.clearRect(0, 0, width, height); mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
      const cfg = getThemeConfig(theme);
      const grd = ctx.createRadialGradient(width/2, height/2, 0, width/2, height/2, width*0.8); grd.addColorStop(0, cfg.glow); grd.addColorStop(1, 'transparent');
      ctx.fillStyle = grd; ctx.fillRect(0, 0, width, height);
      const points: any[] = [];
      stars.forEach(s => { s.update(); const pt = s.draw(cfg); if (pt) points.push(pt); });
      ctx.strokeStyle = cfg.line; ctx.lineWidth = 0.6;
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          const d = Math.hypot(points[i].px - points[j].px, points[i].py - points[j].py);
          if (d < 100) { ctx.beginPath(); ctx.globalAlpha = (1 - d / 100) * 0.3; ctx.moveTo(points[i].px, points[i].py); ctx.lineTo(points[j].px, points[j].py); ctx.stroke(); }
        }
      }
      requestAnimationFrame(loop);
    };
    window.addEventListener('resize', () => { width = canvas.width = window.innerWidth; height = canvas.height = window.innerHeight; init(); });
    window.addEventListener('mousemove', (e) => { mouse.tx = e.clientX; mouse.ty = e.clientY; });
    init(); loop();
  }, [theme]);

  useEffect(() => { document.body.setAttribute('data-theme', theme); localStorage.setItem(THEME_KEY, theme); }, [theme]);
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(formData)); }, [formData]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [oracleChat]);

  useEffect(() => {
    if (loading) {
      setCurrentPoem(POEMS[Math.floor(Math.random() * POEMS.length)]);
      const interval = setInterval(() => setCurrentPoem(POEMS[Math.floor(Math.random() * POEMS.length)]), 3500);
      return () => clearInterval(interval);
    }
  }, [loading]);

  const decodeBase64 = (base64: string) => {
    const b = atob(base64); const l = b.length; const bytes = new Uint8Array(l);
    for (let i = 0; i < l; i++) bytes[i] = b.charCodeAt(i);
    return bytes;
  };

  const decodeAudioData = async (data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> => {
    const dataInt16 = new Int16Array(data.buffer); const frameCount = dataInt16.length / numChannels; const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
    return buffer;
  };

  const handleSpeak = async (text: string, index: number) => {
    if (isSpeaking !== null) return; setIsSpeaking(index);
    try {
      const base64Audio = await generateSpeech(text);
      if (!base64Audio) throw new Error("No audio data");
      if (!audioContextRef.current) audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const ctx = audioContextRef.current; const audioData = decodeBase64(base64Audio); const audioBuffer = await decodeAudioData(audioData, ctx, 24000, 1);
      const source = ctx.createBufferSource(); source.buffer = audioBuffer; source.connect(ctx.destination); source.onended = () => setIsSpeaking(null); source.start();
    } catch (error) { setIsSpeaking(null); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setTab('chart'); setOracleChat([]);
    let actualHour = formData.hour;
    if (isPm && actualHour < 12) actualHour += 12;
    if (!isPm && actualHour === 12) actualHour = 0;
    setTimeout(async () => {
      let solar = { day: formData.day, month: formData.month, year: formData.year };
      let lunarInput = { day: formData.day, month: formData.month, year: formData.year, isLeap: false };
      if (isLunarInput) solar = convertLunarToSolar(lunarInput.day, lunarInput.month, lunarInput.year);
      else { const convertedLunar = convertSolarToLunar(formData.day, formData.month, formData.year); lunarInput = convertedLunar; }
      const dayCanChi = getCanChiDay(solar.day, solar.month, solar.year);
      const lunarData: LunarDate = { ...lunarInput, canChiYear: getCanChiYear(lunarInput.year), canChiMonth: getCanChiMonth(lunarInput.month, lunarInput.year), canChiDay: dayCanChi, canChiHour: getHourCanChi(actualHour, dayCanChi) };
      const birthResult = { ...formData, hour: actualHour, day: solar.day, month: solar.month, year: solar.year, lunar: lunarData, element: getElementByYear(lunarInput.year) };
      setResult(birthResult);
      const readingRaw = await getInterpretation({ ...formData, hour: actualHour }, lunarData, isLunarInput, focusAreas);
      setInterpretation(readingRaw.replace(/\*\*/g, '').replace(/\*/g, '•').trim());
      setLoading(false);
    }, 2800);
  };

  const handleAskOracle = async () => {
    if (!oracleQuestion.trim() || !result || oracleLoading) return;
    const q = oracleQuestion; setOracleQuestion(''); setOracleChat(prev => [...prev, { role: 'user', text: q }]); setOracleLoading(true);
    const response = await askOracle(result, q, interpretation);
    setOracleChat(prev => [...prev, { role: 'bot', text: response.replace(/\*\*/g, '') }]);
    setOracleLoading(false);
  };

  const toggleFocus = (area: string) => setFocusAreas(prev => prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area]);

  // Calendar Helpers
  const days = useMemo(() => {
    const total = getDaysInMonth(calDate.month, calDate.year);
    const start = getStartDayOfMonth(calDate.month, calDate.year);
    const res = [];
    for (let i = 0; i < start; i++) res.push(null);
    for (let i = 1; i <= total; i++) {
      const lunar = convertSolarToLunar(i, calDate.month, calDate.year);
      const canChi = getCanChiDay(i, calDate.month, calDate.year);
      res.push({ d: i, m: calDate.month, y: calDate.year, lunar, canChi });
    }
    return res;
  }, [calDate]);

  const handleDateClick = async (date: any) => {
    setSelectedDate(date);
    setAnalysisLoading(true);
    const zodiac = getZodiacSign(date.d, date.m);
    const analysis = await analyzeDayDetails(date.d, date.m, date.y, date.lunar.day, date.lunar.month, zodiac);
    setDayAnalysis({ ...analysis, zodiac });
    setAnalysisLoading(false);
  };

  const yearsArr = useMemo(() => {
    const arr = [];
    for (let i = 1920; i <= 2040; i++) arr.push(i);
    return arr;
  }, []);

  const themeOptions = [
    { id: AppTheme.GEMINI, name: 'Huyền Lam', color: 'bg-blue-500' },
    { id: AppTheme.GOLDEN, name: 'Hoàng Kim', color: 'bg-amber-500' },
    { id: AppTheme.MYSTIC, name: 'Tử Ảnh', color: 'bg-purple-500' },
    { id: AppTheme.CRIMSON, name: 'Huyết Hồng', color: 'bg-red-500' },
    { id: AppTheme.CELESTIAL, name: 'Thanh Bạch', color: 'bg-slate-400' },
  ];

  return (
    <div className="min-h-screen flex flex-col relative z-10 selection:bg-[var(--accent-soft)]">
      <div className="fixed top-6 right-6 z-50 flex items-center gap-3 scale-90 md:scale-100">
        <button 
          onClick={() => setShowCalendar(!showCalendar)}
          className="glass p-2.5 rounded-xl theme-accent-text hover:bg-[var(--accent-soft)] transition-all shadow-xl flex items-center gap-2"
        >
          <Calendar size={18} />
          <span className="text-[10px] font-black tracking-widest uppercase hidden sm:inline whitespace-nowrap">Lịch Âm</span>
        </button>

        <div className="relative">
          <button 
            onClick={() => setShowThemeMenu(!showThemeMenu)}
            className="glass p-2.5 rounded-xl theme-accent-text hover:bg-[var(--accent-soft)] transition-all shadow-xl flex items-center gap-2"
          >
            <Palette size={18} />
            <span className="text-[10px] font-black tracking-widest uppercase hidden sm:inline whitespace-nowrap">Chủ Đề</span>
          </button>
          
          {showThemeMenu && (
            <div className="absolute top-full right-0 mt-3 glass rounded-2xl p-2 w-48 shadow-2xl border-white/10 z-[60] animate-reveal">
               {themeOptions.map((opt) => (
                 <button 
                  key={opt.id} 
                  onClick={() => { setTheme(opt.id); setShowThemeMenu(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all hover:bg-white/5 ${theme === opt.id ? 'bg-white/10 theme-accent-text' : 'text-slate-400'}`}
                 >
                   <div className={`w-3 h-3 rounded-full ${opt.color} shadow-sm`}></div>
                   <span className="text-xs font-black tracking-wider uppercase flex-grow text-left">{opt.name}</span>
                   {theme === opt.id && <Check size={14} />}
                 </button>
               ))}
            </div>
          )}
        </div>
      </div>

      <header className="py-10 md:py-16 text-center relative px-6">
        <h1 className="text-5xl md:text-7xl font-calligraphy font-black text-glow-dynamic tracking-tighter leading-tight animate-in fade-in slide-in-from-top-12 duration-1000 whitespace-nowrap">Vận Mệnh Đồ</h1>
        <div className="h-[1px] w-full max-w-lg mx-auto bg-gradient-to-r from-transparent via-[var(--accent-primary)] to-transparent opacity-20 mt-6"></div>
        <p className="theme-accent-text text-[10px] md:text-xs tracking-[1em] uppercase mt-8 font-black flex items-center justify-center gap-6 opacity-60 whitespace-nowrap">
          <Wind size={16} className="animate-spin-slow" /> THIÊN CƠ BẤT KHẢ LỘ <Wind size={16} className="animate-spin-slow" />
        </p>
      </header>

      <main className="flex-grow container mx-auto px-4 md:px-8 max-w-[1400px] pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 h-full">
            <div className="glass rounded-[2rem] p-6 md:p-8 border-white/10 shadow-xl relative overflow-hidden group h-full">
              <div className="flex items-center gap-4 mb-8 border-b border-black/5 dark:border-white/5 pb-6">
                <div className="bg-gradient-to-br from-white/12 to-transparent p-3 rounded-xl border border-white/12 shadow-inner shrink-0"><User size={32} className="theme-accent-text" /></div>
                <div className="min-w-0">
                  <h2 className="text-2xl font-black font-traditional theme-accent-text tracking-tighter whitespace-nowrap overflow-hidden text-ellipsis">Bản Mệnh Đồ</h2>
                  <p className="text-[9px] theme-accent-text tracking-[0.3em] uppercase font-black mt-1 opacity-60 whitespace-nowrap">KHAI MỞ MỆNH LÝ</p>
                </div>
              </div>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-3">
                  <label className="block text-[9px] font-black theme-accent-text opacity-70 uppercase tracking-widest ml-3 whitespace-nowrap">Họ Tên Đương Số</label>
                  <input type="text" required className="w-full input-3d px-5 py-3 rounded-xl outline-none text-lg font-bold" placeholder="Nhập danh tính..." value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="p-1.5 bg-slate-100 dark:bg-black/70 rounded-xl border border-black/5 dark:border-white/5 flex gap-1.5 shadow-inner">
                    <button type="button" onClick={() => setIsLunarInput(false)} className={`flex-1 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all whitespace-nowrap ${!isLunarInput ? 'theme-accent-bg text-white dark:text-black shadow-md' : 'text-slate-400'}`}>DƯƠNG LỊCH</button>
                    <button type="button" onClick={() => setIsLunarInput(true)} className={`flex-1 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all whitespace-nowrap ${isLunarInput ? 'theme-accent-bg text-white dark:text-black shadow-md' : 'text-slate-400'}`}>ÂM LỊCH</button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {availableFocus.map(area => (
                    <button key={area} type="button" onClick={() => toggleFocus(area)} className={`px-3 py-1.5 rounded-lg text-[9px] font-black tracking-wider border transition-all whitespace-nowrap ${focusAreas.includes(area) ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] theme-accent-text shadow-sm' : 'bg-black/5 dark:bg-white/5 border-white/5 text-slate-400'}`}>{area}</button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {['day', 'month', 'year'].map(f => (
                    <div key={f} className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase opacity-40 ml-3 whitespace-nowrap">{f === 'day' ? 'Ngày' : f === 'month' ? 'Tháng' : 'Năm'}</label>
                      <input type="number" className="w-full input-3d py-3 rounded-xl outline-none text-center text-lg font-black" value={(formData as any)[f]} onChange={(e) => setFormData({ ...formData, [f]: parseInt(e.target.value) || 1 })} />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase opacity-40 ml-3 whitespace-nowrap">Giới Tính</label>
                    <div className="p-1 bg-slate-100 dark:bg-black/60 rounded-xl flex gap-1.5 shadow-inner">
                        <button type="button" onClick={() => setFormData({ ...formData, gender: Gender.MALE })} className={`flex-1 py-2 rounded-lg text-[9px] font-black transition-all whitespace-nowrap ${formData.gender === Gender.MALE ? 'theme-accent-bg text-white dark:text-black' : 'text-slate-400'}`}>NAM</button>
                        <button type="button" onClick={() => setFormData({ ...formData, gender: Gender.FEMALE })} className={`flex-1 py-2 rounded-lg text-[9px] font-black transition-all whitespace-nowrap ${formData.gender === Gender.FEMALE ? 'theme-accent-bg text-white dark:text-black' : 'text-slate-400'}`}>NỮ</button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase opacity-40 ml-3 whitespace-nowrap">Giờ Sinh</label>
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-1.5">
                          <input type="number" min="0" max="23" className="w-1/2 input-3d py-2 rounded-lg text-center text-base font-black" value={formData.hour} onChange={(e) => setFormData({ ...formData, hour: parseInt(e.target.value) || 0 })} />
                          <input type="number" min="0" max="59" className="w-1/2 input-3d py-2 rounded-lg text-center text-base font-black" value={formData.minute} onChange={(e) => setFormData({ ...formData, minute: parseInt(e.target.value) || 0 })} />
                      </div>
                      <div className="p-1 bg-slate-100 dark:bg-black/60 rounded-xl flex gap-1 shadow-inner">
                          <button type="button" onClick={() => setIsPm(false)} className={`flex-1 py-1.5 rounded-lg text-[8px] font-black transition-all whitespace-nowrap ${!isPm ? 'theme-accent-bg text-white dark:text-black shadow-sm' : 'text-slate-400'}`}>SÁNG</button>
                          <button type="button" onClick={() => setIsPm(true)} className={`flex-1 py-1.5 rounded-lg text-[8px] font-black transition-all whitespace-nowrap ${isPm ? 'theme-accent-bg text-white dark:text-black shadow-sm' : 'text-slate-400'}`}>TỐI</button>
                      </div>
                    </div>
                  </div>
                </div>
                <button type="submit" disabled={loading} className="w-full theme-accent-bg hover:scale-[1.01] text-white dark:text-black font-black py-4 rounded-[1.5rem] shadow-md transition-all disabled:opacity-50 flex items-center justify-center gap-3 text-base tracking-[0.2em] uppercase group mt-4 whitespace-nowrap"><Hash size={20} /> AN LÁ SỐ TỬ VI</button>
              </form>
            </div>
          </div>
          <div className="lg:col-span-7 flex flex-col h-full">
            {!result && !loading ? (
              <div className="flex flex-col items-center justify-center glass rounded-[2rem] p-10 text-center border-dashed border-black/10 dark:border-white/10 relative overflow-hidden shadow-lg flex-grow h-full">
                <Sparkles size={80} className="theme-accent-text opacity-10 animate-pulse mb-6" />
                <h2 className="text-3xl font-traditional font-black theme-accent-text mb-4 whitespace-nowrap">Mệnh Bàn Khai Mở</h2>
                <p className="opacity-40 max-w-xs leading-relaxed text-lg font-bold italic">Tương lai vẫy gọi, hãy khởi tạo mệnh bàn của bạn.</p>
              </div>
            ) : loading ? (
              <div className="flex flex-col items-center justify-center glass rounded-[2rem] p-10 text-center shadow-lg animate-reveal flex-grow h-full">
                <Loader2 size={100} className="theme-accent-text opacity-10 animate-spin mb-8" />
                <h2 className="text-3xl font-traditional font-black theme-accent-text mb-4 animate-pulse whitespace-nowrap">Tinh Hà Hội Tụ...</h2>
                <div className="mt-6 opacity-60 italic text-[10px] md:text-[12px] whitespace-pre-line leading-relaxed max-w-xs border-t border-white/5 pt-6 animate-reveal transition-all duration-700" key={currentPoem}>{currentPoem}</div>
              </div>
            ) : (
              <div className="flex flex-col flex-grow h-full space-y-6">
                <div className="flex bg-slate-200 dark:bg-black/80 p-1.5 rounded-[1.5rem] border border-black/5 dark:border-white/10 shadow-lg backdrop-blur-3xl shrink-0">
                  {['chart', 'reading', 'oracle'].map((t) => (
                    <button key={t} onClick={() => setTab(t as any)} className={`flex-1 py-3 rounded-[1rem] text-[9px] md:text-xs font-black tracking-widest transition-all whitespace-nowrap ${tab === t ? 'glass theme-accent-text shadow-md' : 'text-slate-400 dark:text-stone-600'}`}>{t === 'chart' ? 'LÁ SỐ' : t === 'reading' ? 'LUẬN GIẢI' : 'VẤN ĐẠO'}</button>
                  ))}
                </div>
                <div className="flex-grow flex flex-col overflow-hidden">
                  {tab === 'chart' && <div className="overflow-auto custom-scrollbar h-full"><TuViChart data={result} /></div>}
                  {tab === 'reading' && <div className="overflow-y-auto custom-scrollbar pr-2 h-full">{formattedInterpretation}</div>}
                  {tab === 'oracle' && (
                    <div className="glass rounded-[2.5rem] p-6 md:p-8 flex flex-col border border-black/5 dark:border-white/10 shadow-xl relative overflow-hidden h-full flex-grow">
                      <div className="flex-grow overflow-y-auto space-y-8 pr-4 custom-scrollbar mb-6">
                        {oracleChat.length === 0 && <p className="text-center opacity-25 italic text-xl py-20 font-bold leading-relaxed whitespace-nowrap">"Điều gì khiến lòng bạn còn băn khoăn?"</p>}
                        {oracleChat.map((msg, i) => (
                          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`relative max-w-[90%] p-5 md:p-6 rounded-[1.5rem] text-sm md:text-lg font-medium leading-relaxed shadow-md ${msg.role === 'user' ? 'bg-[var(--accent-soft)] theme-accent-text rounded-tr-none border border-[var(--accent-primary)]/10' : 'bg-slate-100 dark:bg-black/60 rounded-tl-none border border-black/5 dark:border-white/5'}`}>
                              <div className="whitespace-pre-wrap">{msg.text}</div>
                              {msg.role === 'bot' && (
                                <button onClick={() => handleSpeak(msg.text, i)} disabled={isSpeaking !== null} className={`absolute -bottom-4 -right-4 p-2.5 rounded-full glass border border-white/20 transition-all hover:scale-110 shadow-lg ${isSpeaking === i ? 'animate-pulse theme-accent-text' : 'text-slate-400 hover:text-slate-600'}`}><Volume2 size={16} /></button>
                              )}
                            </div>
                          </div>
                        ))}
                        {oracleLoading && <div className="w-12 h-8 bg-slate-100 dark:bg-black/60 rounded-full animate-pulse ml-4 shrink-0"></div>}
                        <div ref={chatEndRef} />
                      </div>
                      <div className="flex gap-3 p-3 glass rounded-[2rem] border-black/5 dark:border-white/10 shadow-inner mt-auto shrink-0">
                        <input type="text" value={oracleQuestion} onChange={(e) => setOracleQuestion(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleAskOracle()} placeholder="Nhập câu hỏi tại đây..." className="flex-grow bg-transparent px-4 py-2 outline-none font-bold text-base md:text-lg" />
                        <button onClick={handleAskOracle} disabled={!oracleQuestion.trim() || oracleLoading} className="theme-accent-bg text-white dark:text-black p-3 rounded-full transition-all hover:scale-105 disabled:opacity-30 shadow-md shrink-0"><Send size={24} /></button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Calendar Modal */}
      {showCalendar && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/95 backdrop-blur-2xl" onClick={() => setShowCalendar(false)}></div>
          <div className="relative glass w-full max-w-[1540px] h-[95vh] rounded-[3.5rem] overflow-hidden shadow-2xl border border-white/5 animate-reveal flex flex-col lg:flex-row">
            
            {/* Left: Calendar View */}
            <div className="flex-1 flex flex-col bg-black/40 p-10 md:p-14 border-r border-white/5 overflow-y-auto custom-scrollbar">
              <div className="flex items-center justify-between mb-12 flex-wrap gap-6">
                <div className="flex items-center gap-6 min-w-0 flex-wrap">
                   <h3 className="text-3xl md:text-4xl font-traditional font-black theme-accent-text tracking-tighter whitespace-nowrap">Lịch Vạn Niên</h3>
                   
                   <div className="flex items-center gap-3">
                      <div className="relative group">
                        <select 
                          value={calDate.month}
                          onChange={(e) => setCalDate(prev => ({ ...prev, month: parseInt(e.target.value) }))}
                          className="appearance-none bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 pr-10 text-sm font-black tracking-widest uppercase theme-accent-text outline-none focus:border-[var(--accent-primary)]/50 transition-all cursor-pointer shadow-inner"
                        >
                          {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                            <option key={m} value={m} className="bg-stone-900 text-stone-200">THÁNG {m}</option>
                          ))}
                        </select>
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-30 pointer-events-none group-hover:opacity-100 transition-opacity" />
                      </div>

                      <div className="relative group">
                        <select 
                          value={calDate.year}
                          onChange={(e) => setCalDate(prev => ({ ...prev, year: parseInt(e.target.value) }))}
                          className="appearance-none bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 pr-10 text-sm font-black tracking-widest uppercase theme-accent-text outline-none focus:border-[var(--accent-primary)]/50 transition-all cursor-pointer shadow-inner"
                        >
                          {yearsArr.map(y => (
                            <option key={y} value={y} className="bg-stone-900 text-stone-200">NĂM {y}</option>
                          ))}
                        </select>
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-30 pointer-events-none group-hover:opacity-100 transition-opacity" />
                      </div>
                   </div>

                   <div className="flex items-center gap-2 p-1.5 bg-white/5 rounded-full border border-white/5 shrink-0">
                      <button onClick={() => setCalDate(prev => prev.month === 1 ? { month: 12, year: Math.max(1920, prev.year - 1) } : { ...prev, month: prev.month - 1 })} className="p-2.5 hover:bg-white/10 rounded-full transition-all"><ChevronLeft size={22} /></button>
                      <button onClick={() => setCalDate(prev => prev.month === 12 ? { month: 1, year: Math.min(2040, prev.year + 1) } : { ...prev, month: prev.month + 1 })} className="p-2.5 hover:bg-white/10 rounded-full transition-all"><ChevronRight size={22} /></button>
                   </div>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2 md:gap-5 flex-grow content-start min-h-[500px]">
                {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(d => (
                  <div key={d} className="text-center text-[10px] font-black opacity-20 py-4 uppercase tracking-[0.5em] whitespace-nowrap">{d}</div>
                ))}
                {days.map((day, idx) => (
                  <button 
                    key={idx} 
                    disabled={!day}
                    onClick={() => day && handleDateClick(day)}
                    className={`aspect-square p-5 rounded-3xl flex flex-col items-center justify-center transition-all border group relative ${!day ? 'opacity-0' : 'hover:scale-105 hover:border-[var(--accent-primary)]/50 hover:bg-[var(--accent-soft)] border-white/5'} ${selectedDate?.d === day?.d && selectedDate?.m === day?.m && selectedDate?.y === day?.y ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/80 scale-105 ring-1 ring-[var(--accent-primary)]/20' : ''}`}
                  >
                    {day && (
                      <>
                        <span className={`text-2xl md:text-4xl font-black mb-1 ${selectedDate?.d === day?.d && selectedDate?.m === day?.m ? 'theme-accent-text' : 'opacity-80'}`}>{day.d}</span>
                        <div className="flex items-center gap-1.5 opacity-40 text-[8px] md:text-[10px] font-black tracking-widest uppercase whitespace-nowrap">
                          <Moon size={10} className="theme-accent-text shrink-0" />
                          <span>{day.lunar.day}/{day.lunar.month}</span>
                        </div>
                        {day.d === new Date().getDate() && day.m === (new Date().getMonth() + 1) && day.y === new Date().getFullYear() && (
                          <div className="absolute top-3 right-3 w-2.5 h-2.5 theme-accent-bg rounded-full shadow-[0_0_15px_var(--glow-color)]"></div>
                        )}
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Right: AI Prophecy Panel */}
            <div className="w-full lg:w-[720px] flex flex-col bg-stone-950/90 text-stone-200 p-10 md:p-14 custom-scrollbar overflow-y-auto border-l border-white/5">
              {analysisLoading ? (
                <div className="flex-grow flex flex-col items-center justify-center space-y-10">
                  <div className="relative">
                    <Loader2 className="animate-spin theme-accent-text" size={80} />
                    <Sparkles className="absolute -top-6 -right-6 theme-accent-text animate-pulse" size={36} />
                  </div>
                  <p className="font-traditional text-3xl italic opacity-50 animate-pulse whitespace-nowrap">Đang chiêm bái tinh hà...</p>
                </div>
              ) : selectedDate ? (
                <div className="space-y-10 animate-reveal">
                  <div className="text-center pb-10 border-b border-white/10">
                    <p className="text-[12px] font-black uppercase tracking-[0.6em] theme-accent-text mb-5 whitespace-nowrap">LỜI SẤM HÔM NAY</p>
                    <h4 className="text-3xl md:text-6xl font-traditional font-black mb-4 tracking-tighter whitespace-nowrap">{selectedDate.d} tháng {selectedDate.m}, {selectedDate.y}</h4>
                    <p className="theme-accent-text font-black text-xl uppercase tracking-[0.4em] italic drop-shadow-2xl whitespace-nowrap">{selectedDate.canChi.toUpperCase()}</p>
                  </div>

                  <div className="space-y-10">
                    <section className="group">
                      <h5 className="flex items-center gap-4 text-[11px] font-black uppercase tracking-[0.5em] opacity-30 mb-6 border-l-4 border-[var(--accent-primary)] pl-5 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        <Sun size={18} className="theme-accent-text shrink-0" /> CUNG HOÀNG ĐẠO
                      </h5>
                      <div className="p-7 rounded-[3rem] bg-white/5 border border-white/5 transition-all hover:bg-white/10">
                        <p className="text-3xl font-black theme-accent-text mb-4 tracking-tight whitespace-nowrap">{dayAnalysis?.zodiac}</p>
                        <p className="text-xl opacity-80 leading-relaxed font-medium italic">"{dayAnalysis?.zodiacInsight}"</p>
                      </div>
                    </section>

                    <section className="group">
                      <h5 className="flex items-center gap-4 text-[11px] font-black uppercase tracking-[0.5em] opacity-30 mb-6 border-l-4 border-[var(--accent-primary)] pl-5 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        <Sparkles size={18} className="theme-accent-text shrink-0" /> HUNG CÁT NHẬT LUẬN
                      </h5>
                      <p className="text-2xl font-bold leading-relaxed opacity-95">{dayAnalysis?.hungCat}</p>
                    </section>

                    <section className="bg-[var(--accent-soft)] p-10 rounded-[4rem] border border-[var(--accent-primary)]/10 shadow-3xl group transition-all">
                      <h5 className="flex items-center gap-4 text-[11px] font-black uppercase tracking-[0.5em] opacity-80 mb-6 whitespace-nowrap">
                        <Wind size={20} className="shrink-0" /> PHONG THỦY MẸO NHỎ
                      </h5>
                      <p className="text-lg italic leading-relaxed font-medium opacity-100">{dayAnalysis?.phongThuy}</p>
                    </section>

                    <section className="py-16 text-center border-t border-white/10 relative">
                       <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
                          <Moon size={200} />
                       </div>
                       <div className="text-2xl md:text-4xl font-calligraphy opacity-95 leading-[1.8] whitespace-pre-wrap px-8 tracking-widest drop-shadow-2xl inline-block text-center w-full">
                         {dayAnalysis?.tho}
                       </div>
                    </section>
                  </div>
                </div>
              ) : (
                <div className="flex-grow flex flex-col items-center justify-center text-center opacity-25">
                  <Calendar size={120} className="mb-10 theme-accent-text" />
                  <p className="text-3xl font-traditional italic max-w-[300px]">Chọn một ngày để thấu thị tương lai</p>
                </div>
              )}
              <button onClick={() => setShowCalendar(false)} className="mt-14 lg:hidden theme-accent-bg text-white dark:text-black py-7 rounded-[3rem] font-black uppercase tracking-[0.5em] text-lg shadow-2xl whitespace-nowrap">QUAY LẠI</button>
            </div>
            <button onClick={() => setShowCalendar(false)} className="absolute top-12 right-12 p-5 hover:bg-white/10 rounded-full transition-all hidden lg:block border border-white/10 shrink-0"><X size={36} /></button>
          </div>
        </div>
      )}

      <footer className="py-10 mt-12 border-t border-black/5 dark:border-white/5 bg-slate-50 dark:bg-black/80 backdrop-blur-3xl relative overflow-hidden">
        <div className="container mx-auto px-8 flex flex-col md:flex-row items-center justify-between text-slate-400 dark:text-stone-500 text-[9px] font-bold">
          <p className="tracking-widest opacity-40 uppercase whitespace-nowrap">© 2025 HUYỀN HỌC VIỆT. BẢN DEMO</p>
          <div className="mt-4 md:mt-0 flex items-center gap-3">
            <span className="opacity-20 whitespace-nowrap">vibe code by</span>
            <a href="https://8a5.com" target="_blank" rel="noopener noreferrer" className="theme-accent-text hover:opacity-80 transition-all text-xs font-black whitespace-nowrap">8a5.com</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
