import React, { useState, useEffect } from 'react';

// --- 1. THE TROPHY LIBRARY (Adobe SVGs) ---
const TrophyBase = ({ children, isLocked, className = "w-24 h-24" }) => (
  <div className={`${isLocked ? 'grayscale opacity-30 brightness-50' : 'drop-shadow-lg'} transition-all duration-500`}>
    {children}
  </div>
);

const TrophyIcons = {
  StarMedal: ({ isLocked, size = "w-24 h-24" }) => (
    <TrophyBase isLocked={isLocked} className={size}>
      <svg viewBox="0 0 235 258" fill="none" className={size}>
        <path d="M110 4.1c2.3-5.4 10.4-5.3 13.3-.5 9 15.1 16.5 31.2 24.3 46.9 1.2 2.4 3.5 4.1 6.1 4.5 15.9 2.7 31.8 5.8 47.7 8.2 5.2-.2 10.8 6.8 6.8 11.3-10.4 13.4-24 23.9-34.8 36.8-1.4 1.7-2.1 3.8-2 6 .9 13.8 4.9 27.3 6.6 41.1.7 5.8 6.9 9.1 12.1 6.4 10.7-5.5 22.2-9.4 34.4-8.8 1.9-.4 3.6 0 5.1.7 3.4 1.6 5.3 5.4 4.6 9.1-6.6 34.3-27.2 66.9-58 84.1-16.7 9.6-39.2 10.6-55-.9-2.9-2.1-6.7-2.2-9.6-.3-8.6 5.7-18.7 9.3-29.2 8-22.6-2.3-42.5-16.6-56.2-34.2-12.8-16.7-23.1-36.7-25.7-58.3-1-4.5 3.2-9.7 7.9-9.1 13 .4 25.6 4.4 37 10.6 5 2.7 11.1-.2 12.2-5.7 2.7-13.3 5.4-26.5 7.7-39.9.4-2.4-.3-5-1.9-6.8-11.5-13.4-24.3-25.6-35.3-39.4-1.7-1.5-1.9-3.2-1.4-4.9.8-3.1 3.4-5.4 6.6-5.9 16.3-3 32.8-4.8 49.2-7.7 3.7 0 4.6-3.9 6.1-6.5.2-.3.3-.5.4-.8 6.7-14.9 13.8-29.5 21.3-43.9z" fill="black"/>
        <path d="M109.3 28.7c3.1-6.3 12-6.3 15 0 5.2 10.7 10.3 21.6 15.9 32.1 1.6 4.1 6.3 4.3 10.1 5.2.2 0 .3.1.5.1 9.5 1.6 19 3.2 28.5 4.9 6.8 1.2 9.3 9.5 4.4 14.3-8.1 7.8-16.4 15.3-23.3 24.2-1.5 2-2 4.5-1.5 6.9 2.4 10.9 4.4 21.9 6.4 32.9 1.3 6.8-5.8 12.1-12.1 9-11-5.6-22.2-10.9-33.4-16.1-2.3-1.1-5-1-7.3.1-9.8 5-19.6 9.8-29.5 14.6-6.2 3-13.2-2.4-11.8-9.2 1.9-9.4 3.6-18.8 5.1-28.2.1-.3.1-.7.2-1 1.7-6.3-4-10.6-7.6-15-5.9-6.2-11.7-12.5-17.5-18.8-4.6-4.9-1.8-13 4.9-14 10.9-1.6 21.7-3.4 32.5-5.4 2.7-.5 5-2.3 6.1-4.8 4.7-10.6 9.3-21.3 14.4-31.7z" fill="#FDC56F"/>
        <path d="M15.2 180.2c-2.2-6.5 3.9-12.8 10.4-10.7 19.6 6.1 35.6 21 51.2 34.2 7.2 7.4 19.8 2.6 26.9 10.1 4 4.5 7.3 10.5 6.7 16.7-.1 1.1-.5 2.2-1 3.1-4.7 8.5-14.6 13.8-24.1 13-17.5-1.1-33-11.4-44.7-23.8-11.3-12.2-19.9-26.8-25.2-42.6z" fill="#80BAE1"/>
      </svg>
    </TrophyBase>
  ),
  GrandTrophy: ({ isLocked, size = "w-24 h-24" }) => (
    <TrophyBase isLocked={isLocked} className={size}>
      <svg viewBox="0 0 232 276" fill="none" className={size}>
        <path d="M36.4 5.8c-.8-4 4-6.3 7.3-5.7 49 0 98.1-.3 147.1.1.4 0 .7.2 1 .4.8.8 1.9 1.8 2.7 2.6.3.3.5.6.5 1 .7 12-1.1 23.9-1.2 35.8 0 .8.6 1.5 1.4 1.5 11.4.1 26.3-4.4 33.7 6.8.1.1.1.2.2.3 6.5 15.5-.2 32.7-8.2 46.3 0 0 0 .1-.1.1-12.5 18.5-31.8 33.5-54.2 37.2-.4.1-.7.3-.9.6-8.1 11.3-19.3 20.3-32.2 25.6-.7.3-1 1-.9 1.6 1.9 10 3.6 20.1 4.8 30.2.1.7.7 1.3 1.5 1.3 14.6.2 29.5-1.1 44 1.2.6.1 1.1.5 1.2 1.1 3.3 13.6.2 28.2.9 42.3 0 .7.6 1.3 1.3 1.4 5 .4 12.3-1.9 13.4 4.5 1 10.3 2.5 21.4-.9 31.4-.2.6-.8 1-1.4 1-52.1 1-104.3-.1-156.4.5-3.6.4-7.4-.5-8.8-4.1-.1-.2-.1-.4-.1-.6-.3-9.4-.1-18.8.3-28.2 0-.2.1-.4.1-.6 2.5-5.4 9.2-3.6 14.3-4 .8-.1 1.4-.7 1.3-1.5-.3-13.1-1-26.2-.4-39.2.5-5.2 6.4-4.5 10.2-5 0 0 .1 0 .1 0 12.8-.4 25.5-.1 38.3-.2.8 0 1.4-.6 1.5-1.3 1-9.9 1.7-19.9 2.8-29.8.1-.7-.3-1.3-1-1.6-13.7-5-25.4-14.5-34.1-26.1-.2-.3-.6-.5-.9-.6-30.7-5.3-58.1-29.5-63.6-60.8-1.8-9.9-2.3-23 7.4-29 .1-.1.2-.1.3-.2 8.5-3.1 17.7-2.4 26.6-1.8.9.1 1.6-.6 1.6-1.5-.2-11.1-.8-22.2-.6-33.4z" fill="black"/>
        <path d="M47.5 11.1c45-.8 90.1-.2 135.1-.1.9 0 1.5.7 1.5 1.6-2.3 42.2-6.3 87.9-34.7 121.5-11.2 14.1-31 18.9-47.9 13.5-16.7-4.3-26.2-20.1-34.3-34-17-31.2-19.1-67.7-19.7-102.4z" fill="#FEC770"/>
        <path d="M58.5 202.5c38 .5 75.9 0 113.9.2.8 0 1.5.7 1.5 1.5-.1 10.8 0 21.6-.2 32.4 0 .8-.7 1.5-1.5 1.5-37.6-1.4-75.1.2-112.7-.5-.8 0-1.5-.7-1.5-1.6.6-11.2.5-22.3.5-33.5z" fill="#84C0E2"/>
      </svg>
    </TrophyBase>
  )
};

export default function PassFirstApp() {
  const [masteredCount, setMasteredCount] = useState(9);
  const [dailyDone, setDailyDone] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState(null);

  const weakestArea = "Land Use & Regulations";
  const remaining = 10 - masteredCount;

  // Milestone Logic
  useEffect(() => {
    if (masteredCount >= 10 && !showModal) setShowModal(true);
  }, [masteredCount]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 font-sans text-slate-900 max-w-md mx-auto relative">

      {/* 1. HERO CARD */}
      <div className="bg-indigo-900 rounded-[2rem] p-6 mb-6 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <p className="text-indigo-300 text-[10px] font-black uppercase tracking-widest mb-2">GPS Active Guidance</p>
          <h2 className="text-2xl font-black mb-4 leading-tight">Your Next Move...</h2>
          <button 
            onClick={() => setDailyDone(true)}
            className="w-full bg-amber-400 text-indigo-950 font-black py-4 rounded-2xl shadow-lg hover:bg-amber-300 transition-all active:scale-95"
          >
            {dailyDone ? `ATTACK ${weakestArea.toUpperCase()}` : 'START DAILY CHALLENGE'}
          </button>
        </div>
        <div className="absolute -right-10 -top-10 w-40 h-40 bg-indigo-800 rounded-full blur-3xl opacity-50" />
      </div>

      {/* 2. PROGRESS TRACKER */}
      <div className="bg-white rounded-3xl p-8 mb-6 border border-slate-200 text-center shadow-sm">
        <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">PassFirst Mastery</h3>
        <div className="text-7xl font-black text-indigo-600 tracking-tighter mb-4">{masteredCount}</div>

        {remaining > 0 ? (
          <div className="inline-block bg-orange-50 border border-orange-100 px-4 py-2 rounded-full">
            <p className="text-orange-600 text-xs font-bold">
               Get <span className="text-base font-black">{remaining}</span> more right to unlock your first Mastery Badge!
            </p>
          </div>
        ) : (
          <div className="inline-block bg-emerald-50 border border-emerald-100 px-4 py-2 rounded-full">
            <p className="text-emerald-600 text-xs font-bold">First Mastery Badge Unlocked! 🏆</p>
          </div>
        )}
      </div>

      {/* 3. AT-RISK MODULES (PassFirst Specific) */}
      <div className="space-y-3">
        <h4 className="text-slate-400 text-[10px] font-black uppercase tracking-widest px-2">National Exam Focus</h4>
        {[
          { name: "Land Use & Regulations", status: "At Risk", colorClass: "text-red-500" },
          { name: "Contract Law", status: "At Risk", colorClass: "text-red-500" },
          { name: "Valuation & Market Analysis", status: "Stable", colorClass: "text-emerald-500" }
        ].map((section, i) => (
          <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm">
            <div className="flex flex-col">
              <span className="font-bold text-slate-700 leading-tight">{section.name}</span>
              <span className={`text-[9px] font-black uppercase ${section.colorClass}`}>{section.status}</span>
            </div>
            {section.status === "At Risk" && (
              <button 
                onClick={() => setActiveQuiz(section.name)}
                className="bg-red-500 text-white text-[10px] font-black px-4 py-2 rounded-xl shadow-md hover:bg-red-600 uppercase"
              >
                Fix Now
              </button>
            )}
          </div>
        ))}
      </div>

      {/* 4. TROPHY ROOM PREVIEW */}
      <div className="mt-8 grid grid-cols-4 gap-2 px-2 pb-10">
        <TrophyIcons.StarMedal isLocked={masteredCount < 10} size="w-12 h-12" />
        <TrophyIcons.GrandTrophy isLocked={true} size="w-12 h-12" />
        <div className="w-12 h-12 bg-slate-200 rounded-xl" />
        <div className="w-12 h-12 bg-slate-200 rounded-xl" />
      </div>

      {/* 5. TARGETED SESSION (The Quiz) */}
      {activeQuiz && (
        <div className="fixed inset-0 z-[60] bg-white p-6 flex flex-col items-center justify-center text-center">
          <span className="text-red-500 font-black text-xs uppercase tracking-widest">PassFirst Fix-It Session</span>
          <h2 className="text-2xl font-black mt-2 mb-6">{activeQuiz}</h2>

          <div className="bg-slate-50 w-full p-8 rounded-[2rem] border-2 border-dashed border-slate-200 mb-8">
            <p className="text-slate-600 font-bold mb-4 italic">Sample Practice Question:</p>
            <p className="text-slate-500 font-medium">Which of the following is an example of a "Non-Conforming Use" under zoning ordinances?</p>
          </div>

          <button 
            onClick={() => {
               setActiveQuiz(null);
               setMasteredCount(prev => prev + 1);
            }}
            className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl shadow-xl active:scale-95 transition-transform"
          >
            COMPLETE 5-QUESTION FIX
          </button>
          <button onClick={() => setActiveQuiz(null)} className="mt-4 text-slate-400 text-xs font-bold uppercase">Back to Dashboard</button>
        </div>
      )}

      {/* 6. MASTERY CELEBRATION MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-indigo-950/90 backdrop-blur-sm p-6">
          <div className="bg-white rounded-[3rem] p-10 max-w-sm w-full text-center shadow-2xl animate-bounce-short">
            <div className="flex justify-center mb-6">
              <TrophyIcons.StarMedal isLocked={false} size="w-48 h-48" />
            </div>
            <h2 className="text-3xl font-black text-indigo-900 mb-2">Mastery Milestone!</h2>
            <p className="text-slate-500 mb-8 font-medium">You just mastered 10 core concepts. You are statistically closer to passing than ever before.</p>
            <button 
              onClick={() => setShowModal(false)}
              className="w-full bg-indigo-600 text-white font-black py-5 rounded-2xl shadow-xl"
            >
              KEEP CRUSHING IT
            </button>
          </div>
        </div>
      )}
    </div>
  );
}