interface TrophyProps {
  isLocked: boolean;
  size?: string;
}

const TrophyWrapper = ({ children, isLocked, size = "w-24 h-24" }: { children: React.ReactNode; isLocked: boolean; size?: string }) => (
  <div 
    className={`${size} ${isLocked ? 'grayscale opacity-30 brightness-50' : 'drop-shadow-lg'} transition-all duration-500`}
    data-locked={isLocked}
  >
    {children}
  </div>
);

export const StarMedal = ({ isLocked, size = "w-24 h-24" }: TrophyProps) => (
  <TrophyWrapper isLocked={isLocked} size={size}>
    <svg viewBox="0 0 235 258" fill="none" className={size}>
      <path d="M110 4.1c2.3-5.4 10.4-5.3 13.3-.5 9 15.1 16.5 31.2 24.3 46.9 1.2 2.4 3.5 4.1 6.1 4.5 15.9 2.7 31.8 5.8 47.7 8.2 5.2-.2 10.8 6.8 6.8 11.3-10.4 13.4-24 23.9-34.8 36.8-1.4 1.7-2.1 3.8-2 6 .9 13.8 4.9 27.3 6.6 41.1.7 5.8 6.9 9.1 12.1 6.4 10.7-5.5 22.2-9.4 34.4-8.8 1.9-.4 3.6 0 5.1.7 3.4 1.6 5.3 5.4 4.6 9.1-6.6 34.3-27.2 66.9-58 84.1-16.7 9.6-39.2 10.6-55-.9-2.9-2.1-6.7-2.2-9.6-.3-8.6 5.7-18.7 9.3-29.2 8-22.6-2.3-42.5-16.6-56.2-34.2-12.8-16.7-23.1-36.7-25.7-58.3-1-4.5 3.2-9.7 7.9-9.1 13 .4 25.6 4.4 37 10.6 5 2.7 11.1-.2 12.2-5.7 2.7-13.3 5.4-26.5 7.7-39.9.4-2.4-.3-5-1.9-6.8-11.5-13.4-24.3-25.6-35.3-39.4-1.7-1.5-1.9-3.2-1.4-4.9.8-3.1 3.4-5.4 6.6-5.9 16.3-3 32.8-4.8 49.2-7.7 3.7 0 4.6-3.9 6.1-6.5.2-.3.3-.5.4-.8 6.7-14.9 13.8-29.5 21.3-43.9z" fill="black"/>
      <path d="M109.3 28.7c3.1-6.3 12-6.3 15 0 5.2 10.7 10.3 21.6 15.9 32.1 1.6 4.1 6.3 4.3 10.1 5.2.2 0 .3.1.5.1 9.5 1.6 19 3.2 28.5 4.9 6.8 1.2 9.3 9.5 4.4 14.3-8.1 7.8-16.4 15.3-23.3 24.2-1.5 2-2 4.5-1.5 6.9 2.4 10.9 4.4 21.9 6.4 32.9 1.3 6.8-5.8 12.1-12.1 9-11-5.6-22.2-10.9-33.4-16.1-2.3-1.1-5-1-7.3.1-9.8 5-19.6 9.8-29.5 14.6-6.2 3-13.2-2.4-11.8-9.2 1.9-9.4 3.6-18.8 5.1-28.2.1-.3.1-.7.2-1 1.7-6.3-4-10.6-7.6-15-5.9-6.2-11.7-12.5-17.5-18.8-4.6-4.9-1.8-13 4.9-14 10.9-1.6 21.7-3.4 32.5-5.4 2.7-.5 5-2.3 6.1-4.8 4.7-10.6 9.3-21.3 14.4-31.7z" fill="#FDC56F"/>
      <path d="M15.2 180.2c-2.2-6.5 3.9-12.8 10.4-10.7 19.6 6.1 35.6 21 51.2 34.2 7.2 7.4 19.8 2.6 26.9 10.1 4 4.5 7.3 10.5 6.7 16.7-.1 1.1-.5 2.2-1 3.1-4.7 8.5-14.6 13.8-24.1 13-17.5-1.1-33-11.4-44.7-23.8-11.3-12.2-19.9-26.8-25.2-42.6z" fill="#80BAE1"/>
    </svg>
  </TrophyWrapper>
);

export const GrandTrophy = ({ isLocked, size = "w-24 h-24" }: TrophyProps) => (
  <TrophyWrapper isLocked={isLocked} size={size}>
    <svg viewBox="0 0 232 276" fill="none" className={size}>
      <path d="M36.4 5.8c-.8-4 4-6.3 7.3-5.7 49 0 98.1-.3 147.1.1.4 0 .7.2 1 .4.8.8 1.9 1.8 2.7 2.6.3.3.5.6.5 1 .7 12-1.1 23.9-1.2 35.8 0 .8.6 1.5 1.4 1.5 11.4.1 26.3-4.4 33.7 6.8.1.1.1.2.2.3 6.5 15.5-.2 32.7-8.2 46.3 0 0 0 .1-.1.1-12.5 18.5-31.8 33.5-54.2 37.2-.4.1-.7.3-.9.6-8.1 11.3-19.3 20.3-32.2 25.6-.7.3-1 1-.9 1.6 1.9 10 3.6 20.1 4.8 30.2.1.7.7 1.3 1.5 1.3 14.6.2 29.5-1.1 44 1.2.6.1 1.1.5 1.2 1.1 3.3 13.6.2 28.2.9 42.3 0 .7.6 1.3 1.3 1.4 5 .4 12.3-1.9 13.4 4.5 1 10.3 2.5 21.4-.9 31.4-.2.6-.8 1-1.4 1-52.1 1-104.3-.1-156.4.5-3.6.4-7.4-.5-8.8-4.1-.1-.2-.1-.4-.1-.6-.3-9.4-.1-18.8.3-28.2 0-.2.1-.4.1-.6 2.5-5.4 9.2-3.6 14.3-4 .8-.1 1.4-.7 1.3-1.5-.3-13.1-1-26.2-.4-39.2.5-5.2 6.4-4.5 10.2-5 0 0 .1 0 .1 0 12.8-.4 25.5-.1 38.3-.2.8 0 1.4-.6 1.5-1.3 1-9.9 1.7-19.9 2.8-29.8.1-.7-.3-1.3-1-1.6-13.7-5-25.4-14.5-34.1-26.1-.2-.3-.6-.5-.9-.6-30.7-5.3-58.1-29.5-63.6-60.8-1.8-9.9-2.3-23 7.4-29 .1-.1.2-.1.3-.2 8.5-3.1 17.7-2.4 26.6-1.8.9.1 1.6-.6 1.6-1.5-.2-11.1-.8-22.2-.6-33.4z" fill="black"/>
      <path d="M47.5 11.1c45-.8 90.1-.2 135.1-.1.9 0 1.5.7 1.5 1.6-2.3 42.2-6.3 87.9-34.7 121.5-11.2 14.1-31 18.9-47.9 13.5-16.7-4.3-26.2-20.1-34.3-34-17-31.2-19.1-67.7-19.7-102.4z" fill="#FEC770"/>
      <path d="M58.5 202.5c38 .5 75.9 0 113.9.2.8 0 1.5.7 1.5 1.5-.1 10.8 0 21.6-.2 32.4 0 .8-.7 1.5-1.5 1.5-37.6-1.4-75.1.2-112.7-.5-.8 0-1.5-.7-1.5-1.6.6-11.2.5-22.3.5-33.5z" fill="#84C0E2"/>
    </svg>
  </TrophyWrapper>
);

export const Shield = ({ isLocked, size = "w-24 h-24" }: TrophyProps) => (
  <TrophyWrapper isLocked={isLocked} size={size}>
    <svg viewBox="0 0 200 240" fill="none" className={size}>
      <path d="M100 10L20 50v80c0 50 35 85 80 100 45-15 80-50 80-100V50L100 10z" fill="black"/>
      <path d="M100 25L35 58v68c0 42 29 72 65 85 36-13 65-43 65-85V58L100 25z" fill="#4A90D9"/>
      <path d="M100 45L55 68v48c0 28 20 50 45 60 25-10 45-32 45-60V68L100 45z" fill="#6BB3F0"/>
      <path d="M90 100l-15 15 25 25 40-40-15-15-25 25-10-10z" fill="white"/>
    </svg>
  </TrophyWrapper>
);

export const Ribbon = ({ isLocked, size = "w-24 h-24" }: TrophyProps) => (
  <TrophyWrapper isLocked={isLocked} size={size}>
    <svg viewBox="0 0 200 260" fill="none" className={size}>
      <path d="M100 10c-40 0-70 30-70 70s30 70 70 70 70-30 70-70-30-70-70-70z" fill="black"/>
      <path d="M100 20c-33 0-60 27-60 60s27 60 60 60 60-27 60-60-27-60-60-60z" fill="#E74C3C"/>
      <path d="M100 40c-22 0-40 18-40 40s18 40 40 40 40-18 40-40-18-40-40-40z" fill="#F39C12"/>
      <path d="M100 55c-14 0-25 11-25 25s11 25 25 25 25-11 25-25-11-25-25-25z" fill="#FDC56F"/>
      <path d="M60 140l-25 100 35-20 30 30V155c-15-5-28-10-40-15z" fill="#E74C3C"/>
      <path d="M140 140l25 100-35-20-30 30V155c15-5 28-10 40-15z" fill="#C0392B"/>
      <text x="100" y="88" textAnchor="middle" fill="white" fontSize="24" fontWeight="bold">1</text>
    </svg>
  </TrophyWrapper>
);

export const Calculator = ({ isLocked, size = "w-24 h-24" }: TrophyProps) => (
  <TrophyWrapper isLocked={isLocked} size={size}>
    <svg viewBox="0 0 200 240" fill="none" className={size}>
      <path d="M40 10h120c10 0 18 8 18 18v184c0 10-8 18-18 18H40c-10 0-18-8-18-18V28c0-10 8-18 18-18z" fill="black"/>
      <path d="M45 20h110c8 0 14 6 14 14v172c0 8-6 14-14 14H45c-8 0-14-6-14-14V34c0-8 6-14 14-14z" fill="#1E3A5F"/>
      <rect x="40" y="35" width="120" height="45" rx="6" fill="#22C55E"/>
      <text x="100" y="68" textAnchor="middle" fill="white" fontSize="28" fontWeight="bold">90%</text>
      <rect x="40" y="95" width="35" height="30" rx="4" fill="#DB8B0D"/>
      <rect x="82" y="95" width="35" height="30" rx="4" fill="#DB8B0D"/>
      <rect x="125" y="95" width="35" height="30" rx="4" fill="#DB8B0D"/>
      <rect x="40" y="135" width="35" height="30" rx="4" fill="#4A90D9"/>
      <rect x="82" y="135" width="35" height="30" rx="4" fill="#4A90D9"/>
      <rect x="125" y="135" width="35" height="30" rx="4" fill="#4A90D9"/>
      <rect x="40" y="175" width="35" height="30" rx="4" fill="#4A90D9"/>
      <rect x="82" y="175" width="35" height="30" rx="4" fill="#4A90D9"/>
      <rect x="125" y="175" width="35" height="30" rx="4" fill="#22C55E"/>
      <text x="57" y="115" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">7</text>
      <text x="100" y="115" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">8</text>
      <text x="142" y="115" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">9</text>
      <text x="57" y="155" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">4</text>
      <text x="100" y="155" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">5</text>
      <text x="142" y="155" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">6</text>
      <text x="57" y="195" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">1</text>
      <text x="100" y="195" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">0</text>
      <text x="142" y="195" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">=</text>
    </svg>
  </TrophyWrapper>
);

export const LockedTrophy5 = ({ isLocked = true, size = "w-24 h-24" }: TrophyProps) => (
  <TrophyWrapper isLocked={isLocked} size={size}>
    <svg viewBox="0 0 100 120" fill="none" className={size}>
      <path d="M50 10L15 25v35c0 25 15 45 35 50 20-5 35-25 35-50V25L50 10z" fill="#9CA3AF"/>
      <circle cx="50" cy="50" r="15" fill="#6B7280"/>
      <text x="50" y="56" textAnchor="middle" fill="#4B5563" fontSize="14" fontWeight="bold">?</text>
    </svg>
  </TrophyWrapper>
);

export const LockedTrophy6 = ({ isLocked = true, size = "w-24 h-24" }: TrophyProps) => (
  <TrophyWrapper isLocked={isLocked} size={size}>
    <svg viewBox="0 0 100 120" fill="none" className={size}>
      <path d="M25 30h50v60c0 15-12.5 25-25 25s-25-10-25-25V30z" fill="#9CA3AF"/>
      <path d="M20 25h60v10H20z" fill="#6B7280"/>
      <path d="M35 110h30v10H35z" fill="#6B7280"/>
      <circle cx="50" cy="60" r="12" fill="#6B7280"/>
      <text x="50" y="66" textAnchor="middle" fill="#4B5563" fontSize="12" fontWeight="bold">?</text>
    </svg>
  </TrophyWrapper>
);

export const LockedTrophy7 = ({ isLocked = true, size = "w-24 h-24" }: TrophyProps) => (
  <TrophyWrapper isLocked={isLocked} size={size}>
    <svg viewBox="0 0 100 120" fill="none" className={size}>
      <polygon points="50,10 61,40 95,40 68,60 79,90 50,72 21,90 32,60 5,40 39,40" fill="#9CA3AF"/>
      <circle cx="50" cy="50" r="12" fill="#6B7280"/>
      <text x="50" y="56" textAnchor="middle" fill="#4B5563" fontSize="12" fontWeight="bold">?</text>
    </svg>
  </TrophyWrapper>
);

export const LockedTrophy8 = ({ isLocked = true, size = "w-24 h-24" }: TrophyProps) => (
  <TrophyWrapper isLocked={isLocked} size={size}>
    <svg viewBox="0 0 100 120" fill="none" className={size}>
      <circle cx="50" cy="50" r="35" fill="#9CA3AF"/>
      <circle cx="50" cy="50" r="25" fill="#6B7280"/>
      <circle cx="50" cy="50" r="15" fill="#9CA3AF"/>
      <text x="50" y="56" textAnchor="middle" fill="#4B5563" fontSize="14" fontWeight="bold">?</text>
      <path d="M40 95h20v15H40z" fill="#6B7280"/>
      <path d="M30 110h40v5H30z" fill="#9CA3AF"/>
    </svg>
  </TrophyWrapper>
);

export const TrophyIcons = {
  StarMedal,
  GrandTrophy,
  Shield,
  Ribbon,
  Calculator,
  LockedTrophy5,
  LockedTrophy6,
  LockedTrophy7,
  LockedTrophy8,
};

export default TrophyIcons;
