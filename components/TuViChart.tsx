
import React from 'react';
import { Star, StarType } from '../types';
import { CHI, generateStarsForPalace, calculatePalacePositions } from '../utils/lunar';

interface PalaceProps {
  name: string;
  branch: string;
  gridArea: string;
  isMain?: boolean;
  element: string;
  stars: Star[];
}

const Palace: React.FC<PalaceProps> = ({ name, branch, gridArea, isMain, element, stars }) => {
  return (
    <div 
      className={`palace-card palace-border p-3 min-h-[140px] flex flex-col justify-between bg-black/40 backdrop-blur-2xl cursor-help border-white/5 group transition-all duration-300 hover:shadow-[0_15px_30px_-8px_rgba(0,0,0,0.6)] hover:-translate-y-0.5 ${isMain ? 'ring-1 ring-[var(--accent-primary)] shadow-[0_0_20px_var(--accent-soft)]' : ''}`}
      style={{ gridArea }}
    >
      <div className="flex justify-between items-start border-b border-white/5 pb-1.5">
        <span className="text-[9px] font-black theme-accent-text opacity-40 tracking-wider uppercase">{branch}</span>
        <span className={`text-[11px] font-black font-traditional tracking-wider ${isMain ? 'theme-accent-text drop-shadow-xl underline decoration-[var(--accent-soft)] underline-offset-4' : 'opacity-70'}`}>{name}</span>
      </div>
      
      <div className="flex-grow py-2 flex flex-col gap-1.5 overflow-hidden">
         {stars.map((star, i) => (
           <div 
             key={i} 
             className={`text-[10px] flex items-center gap-1.5 font-bold transition-all group-hover:translate-x-1 ${
               star.type === StarType.MAIN ? 'text-purple-400 drop-shadow-[0_0_5px_rgba(168,85,247,0.3)]' :
               star.type === StarType.GOOD ? 'text-emerald-400' : 'text-rose-500'
             }`}
           >
             <span className={`w-1 h-1 rounded-full ${
                star.type === StarType.MAIN ? 'bg-purple-500' :
                star.type === StarType.GOOD ? 'bg-emerald-500' : 'bg-rose-500'
             } opacity-90`}></span>
             {star.name}
           </div>
         ))}
         {stars.length === 0 && <div className="text-[9px] opacity-40 italic mt-1 font-medium">Cung vô chính diệu</div>}
      </div>

      <div className="text-[9px] theme-accent-text opacity-30 flex justify-between pt-1.5 border-t border-white/5 uppercase font-black italic tracking-tighter">
        <span>{element}</span>
        <span className="group-hover:theme-accent-text transition-all duration-700">☯</span>
      </div>
    </div>
  );
};

interface TuViChartProps {
  data: any;
}

const TuViChart: React.FC<TuViChartProps> = ({ data }) => {
  const branchGridMap: Record<string, string> = {
    'Tý': '4 / 3', 'Sửu': '4 / 2', 'Dần': '4 / 1', 'Mão': '3 / 1',
    'Thìn': '2 / 1', 'Tỵ': '1 / 1', 'Ngọ': '1 / 2', 'Mùi': '1 / 3',
    'Thân': '1 / 4', 'Dậu': '2 / 4', 'Tuất': '3 / 4', 'Hợi': '4 / 4',
  };

  const branchElements: Record<string, string> = {
    'Tý': 'THỦY', 'Sửu': 'THỔ', 'Dần': 'MỘC', 'Mão': 'MỘC',
    'Thìn': 'THỔ', 'Tỵ': 'HỎA', 'Ngọ': 'HỎA', 'Mùi': 'THỔ',
    'Thân': 'KIM', 'Dậu': 'KIM', 'Tuất': 'THỔ', 'Hợi': 'THỦY',
  };

  const dynamicPalaces = calculatePalacePositions(data.lunar.month, data.hour);

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 bg-black/40 backdrop-blur-3xl rounded-[2.5rem] shadow-2xl border border-white/10 relative overflow-hidden transition-all duration-1000">
      <div className="grid grid-cols-4 grid-rows-4 gap-1 relative overflow-hidden rounded-3xl border border-white/5 shadow-inner">
        
        {/* Central Destiny Area - Single Circle with Elegant Glow */}
        <div className="col-start-2 col-end-4 row-start-2 row-end-4 bg-stone-950/80 flex flex-col items-center justify-center p-6 relative group overflow-hidden">
          {/* Enhanced Single Ring Effect */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
             <div className="w-[88%] h-[88%] border border-[var(--accent-primary)]/20 rounded-full shadow-[inset_0_0_50px_rgba(0,0,0,1),0_0_30px_rgba(255,255,255,0.03)] animate-spin-slow opacity-40"></div>
             <div className="absolute w-[80%] h-[80%] border-2 border-[var(--accent-primary)]/5 rounded-full"></div>
          </div>
          
          <div className="z-10 text-center space-y-2">
            <h2 className="text-4xl md:text-5xl font-calligraphy font-black theme-accent-text drop-shadow-[0_0_15px_var(--glow-color)] group-hover:scale-110 transition-all duration-1000 tracking-tighter leading-tight">{data.name || 'Vô Danh'}</h2>
            <div className="text-[10px] space-y-2 font-black leading-relaxed tracking-wider">
              <p className="pb-1 text-xs uppercase theme-accent-text font-black tracking-[0.2em] border-b border-white/5 mx-auto w-fit">
                {data.gender.toUpperCase()} • {data.lunar.canChiYear.toUpperCase()}
              </p>
              <div className="flex flex-col gap-0.5 text-[9px] opacity-40 font-bold uppercase tracking-widest pt-1">
                <p>DƯƠNG: <span className="text-stone-300">{data.day}/{data.month}/{data.year}</span></p>
                <p>ÂM: <span className="text-stone-300">{data.lunar.day}/{data.lunar.month}/{data.lunar.year}</span></p>
                <p>GIỜ: <span className="text-stone-300">{data.hour}:{data.minute < 10 ? '0'+data.minute : data.minute}</span></p>
              </div>
              <div className="mt-4">
                <p className="theme-accent-text font-black uppercase tracking-widest text-[9px] bg-white/5 py-2 px-6 rounded-full border border-white/10 inline-block shadow-xl backdrop-blur-md group-hover:bg-[var(--accent-soft)] transition-colors duration-500">{data.element}</p>
              </div>
            </div>
          </div>
        </div>

        {CHI.map((branch) => {
          const palaceName = dynamicPalaces[branch];
          return (
            <Palace 
              key={branch}
              name={palaceName}
              branch={branch}
              gridArea={branchGridMap[branch]}
              isMain={palaceName === 'Mệnh'}
              element={branchElements[branch]}
              stars={generateStarsForPalace(branch, data.hour, palaceName)}
            />
          );
        })}
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-4 text-[9px] opacity-25 font-black uppercase tracking-widest transition-all duration-1000">
        <div className="flex items-center gap-2 group"><span className="w-2 h-2 rounded-full bg-purple-500 group-hover:scale-150 transition-transform"></span> CHÍNH TINH</div>
        <div className="flex items-center gap-2 group"><span className="w-2 h-2 rounded-full bg-emerald-500 group-hover:scale-150 transition-transform"></span> CÁT TINH</div>
        <div className="flex items-center gap-2 group"><span className="w-2 h-2 rounded-full bg-rose-500 group-hover:scale-150 transition-transform"></span> HUNG TINH</div>
      </div>
    </div>
  );
};

export default TuViChart;
