import React, { useId } from "react";
import { BodyType } from "../types/game";

interface CarIllustrationProps {
  bodyType: BodyType;
  accentColor: string;
  className?: string;
}

export const CarIllustration: React.FC<CarIllustrationProps> = ({
  bodyType,
  accentColor,
  className = "",
}) => {
  const uid = useId().replace(/:/g, "");
  const isTall = bodyType === "SUV" || bodyType === "Pickup";
  const wheelY = isTall ? 67 : 70;
  const wheelR = isTall ? 15 : 13.5;
  const rearWheelX = bodyType === "Pickup" ? 56 : 58;
  const frontWheelX = bodyType === "Pickup" ? 168 : 166;

  const bodyGradId = `body-${uid}`;
  const glassGradId = `glass-${uid}`;
  const groundGradId = `ground-${uid}`;
  const rimGradId = `rim-${uid}`;

  const renderSilhouette = () => {
    switch (bodyType) {
      case "SUV":
        return (
          <>
            <path
              d="M24 68 L26 42 L44 26 L132 26 L154 44 L196 47 L200 66 L189 69 L24 69 Z"
              fill={`url(#${bodyGradId})`}
            />
            <path d="M32 66 L195 66 L192 69 L28 69 Z" fill="#090D14" fillOpacity="0.82" />
            <path d="M36 43 L48 30 L85 30 L85 44 Z" fill={`url(#${glassGradId})`} />
            <path d="M90 44 L90 30 L127 30 L147 44 Z" fill={`url(#${glassGradId})`} />
            <path d="M95 31 L107 31 L98 44 L89 44 Z" fill="#FFFFFF" fillOpacity="0.09" />
            <rect x="44" y="24" width="84" height="2.2" rx="1" fill="#64748B" />
            <rect x="25" y="45" width="9" height="4.5" rx="1" fill="#EF4444" />
            <path d="M188 49 L199 51 L197 55 L186 53 Z" fill="#F8FAFC" fillOpacity="0.95" />
            <line
              x1="34"
              y1="49"
              x2="184"
              y2="50"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.2"
            />
          </>
        );
      case "Pickup":
        return (
          <>
            <path
              d="M20 66 L22 44 L88 44 L95 27 L144 27 L160 44 L200 47 L203 65 L191 67 L20 67 Z"
              fill={`url(#${bodyGradId})`}
            />
            <path d="M22 64 L197 64 L194 67 L22 67 Z" fill="#090D14" fillOpacity="0.82" />
            <path d="M98 44 L102 31 L141 31 L154 44 Z" fill={`url(#${glassGradId})`} />
            <path d="M108 31 L120 31 L110 44 L101 44 Z" fill="#FFFFFF" fillOpacity="0.09" />
            <rect x="22" y="42" width="64" height="2.2" fill="#334155" />
            <rect x="21" y="46" width="7" height="5" rx="1" fill="#EF4444" />
            <path d="M190 49 L201 51 L199 55 L188 53 Z" fill="#F8FAFC" fillOpacity="0.95" />
            <line
              x1="28"
              y1="50"
              x2="186"
              y2="50"
              stroke="rgba(255,255,255,0.24)"
              strokeWidth="1.1"
            />
          </>
        );
      case "Combi":
        return (
          <>
            <path
              d="M22 69 L25 46 L42 34 L126 34 L157 48 L197 51 L201 67 L191 69 L22 69 Z"
              fill={`url(#${bodyGradId})`}
            />
            <path d="M24 67 L197 67 L195 70 L24 70 Z" fill="#090D14" fillOpacity="0.85" />
            <path d="M35 47 L46 37 L77 37 L77 48 Z" fill={`url(#${glassGradId})`} />
            <path d="M81 48 L81 37 L107 37 L107 48 Z" fill={`url(#${glassGradId})`} />
            <path d="M111 48 L111 37 L125 37 L149 48 Z" fill={`url(#${glassGradId})`} />
            <path d="M116 37 L126 37 L119 48 L112 48 Z" fill="#FFFFFF" fillOpacity="0.1" />
            <rect x="24" y="49" width="8" height="4" rx="1" fill="#EF4444" />
            <path d="M189 53 L199 55 L197 59 L187 57 Z" fill="#F8FAFC" fillOpacity="0.95" />
            <line
              x1="34"
              y1="54"
              x2="186"
              y2="55"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.2"
            />
          </>
        );
      case "Hatchback":
        return (
          <>
            <path
              d="M26 69 L30 46 L48 34 L122 34 L154 48 L193 52 L196 67 L186 69 L26 69 Z"
              fill={`url(#${bodyGradId})`}
            />
            <path d="M28 67 L192 67 L189 70 L28 70 Z" fill="#090D14" fillOpacity="0.85" />
            <path d="M39 48 L52 37 L88 37 L88 48 Z" fill={`url(#${glassGradId})`} />
            <path d="M92 48 L92 37 L120 37 L146 48 Z" fill={`url(#${glassGradId})`} />
            <path d="M98 37 L110 37 L101 48 L93 48 Z" fill="#FFFFFF" fillOpacity="0.1" />
            <path d="M27 41 L37 37 L35 42 Z" fill="#0F172A" />
            <rect x="28" y="50" width="8" height="4" rx="1" fill="#EF4444" />
            <path d="M184 54 L194 56 L192 59 L182 57 Z" fill="#F8FAFC" fillOpacity="0.95" />
            <line
              x1="36"
              y1="54"
              x2="181"
              y2="55"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.2"
            />
          </>
        );
      case "Supercar":
        return (
          <>
            <path
              d="M17 70 L23 56 L58 49 L85 37 L131 37 L166 51 L204 56 L207 68 L195 70 L17 70 Z"
              fill={`url(#${bodyGradId})`}
            />
            <path d="M18 68 L205 68 L202 71 L20 71 Z" fill="#090D14" fillOpacity="0.9" />
            <path d="M16 53 L28 49 L25 56 L19 56 Z" fill="#0F172A" />
            <path d="M74 48 L92 39 L127 39 L154 50 Z" fill={`url(#${glassGradId})`} />
            <path d="M97 39 L111 39 L101 49 L90 49 Z" fill="#FFFFFF" fillOpacity="0.12" />
            <path d="M126 53 L145 53 L137 64 L123 64 Z" fill="#05080F" fillOpacity="0.88" />
            <rect x="21" y="57" width="10" height="3" rx="1" fill="#EF4444" />
            <path d="M192 58 L204 60 L201 62 L189 60 Z" fill="#F8FAFC" fillOpacity="0.96" />
            <path d="M194 69 L210 68 L208 71 L194 71 Z" fill="#1E293B" />
          </>
        );
      case "Track":
        return (
          <>
            <path
              d="M18 70 L24 55 L56 49 L84 36 L128 36 L165 50 L205 56 L208 68 L196 70 L18 70 Z"
              fill={`url(#${bodyGradId})`}
            />
            <path d="M18 68 L205 68 L202 71 L19 71 Z" fill="#090D14" fillOpacity="0.92" />
            <rect x="15" y="34" width="24" height="3.2" rx="1" fill="#0F172A" />
            <line x1="25" y1="37" x2="29" y2="54" stroke="#334155" strokeWidth="2.4" />
            <path d="M73 48 L90 38 L125 38 L152 49 Z" fill={`url(#${glassGradId})`} />
            <path d="M95 38 L108 38 L99 49 L88 49 Z" fill="#FFFFFF" fillOpacity="0.12" />
            <path d="M192 67 L211 67 L209 70 L192 70 Z" fill="#0F172A" />
            <rect x="21" y="56" width="11" height="3" rx="1" fill="#EF4444" />
            <path d="M192 57 L204 59 L201 61.5 L189 59.5 Z" fill="#FBBF24" fillOpacity="0.96" />
          </>
        );
      case "Rally":
        return (
          <>
            <path
              d="M23 68 L28 47 L52 44 L73 33 L122 33 L152 46 L195 50 L199 66 L188 68 L23 68 Z"
              fill={`url(#${bodyGradId})`}
            />
            <path d="M24 66 L195 66 L192 69 L24 69 Z" fill="#090D14" fillOpacity="0.86" />
            <path d="M24 37 L42 35 L40 44 L31 45 Z" fill="#0F172A" />
            <path d="M58 45 L76 36 L119 36 L142 46 Z" fill={`url(#${glassGradId})`} />
            <path d="M84 36 L96 36 L88 46 L79 46 Z" fill="#FFFFFF" fillOpacity="0.11" />
            <line x1="97" y1="36" x2="100" y2="46" stroke={accentColor} strokeWidth="2.2" />
            <rect x="190" y="51" width="9" height="4" rx="1" fill="#FBBF24" />
            <rect x="25" y="50" width="8" height="3.5" rx="1" fill="#EF4444" />
            <path d="M29 66 L36 66 L35 72 L28 72 Z" fill="#1E293B" />
          </>
        );
      case "Sedan":
        return (
          <>
            <path
              d="M20 69 L24 51 L52 48 L77 35 L130 35 L160 49 L198 53 L201 67 L191 69 L20 69 Z"
              fill={`url(#${bodyGradId})`}
            />
            <path d="M22 67 L197 67 L194 70 L22 70 Z" fill="#090D14" fillOpacity="0.85" />
            <path d="M64 49 L79 38 L101 38 L101 49 Z" fill={`url(#${glassGradId})`} />
            <path d="M105 49 L105 38 L127 38 L150 49 Z" fill={`url(#${glassGradId})`} />
            <path d="M111 38 L122 38 L115 49 L107 49 Z" fill="#FFFFFF" fillOpacity="0.1" />
            <rect x="23" y="53" width="7" height="4" rx="1" fill="#EF4444" />
            <path d="M189 55 L199 57 L197 60 L187 59 Z" fill="#F8FAFC" fillOpacity="0.95" />
            <line
              x1="34"
              y1="56"
              x2="186"
              y2="57"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.2"
            />
          </>
        );
      case "Coupe":
      default:
        return (
          <>
            <path
              d="M22 69 L29 52 L56 48 L84 35 L128 35 L161 49 L199 54 L202 68 L193 70 L22 70 Z"
              fill={`url(#${bodyGradId})`}
            />
            <path d="M24 67 L198 67 L195 70 L24 70 Z" fill="#090D14" fillOpacity="0.85" />
            <path d="M66 48 L86 38 L125 38 L152 49 Z" fill={`url(#${glassGradId})`} />
            <path d="M94 38 L107 38 L99 49 L89 49 Z" fill="#FFFFFF" fillOpacity="0.11" />
            <line x1="108" y1="38" x2="112" y2="49" stroke={accentColor} strokeWidth="2.2" />
            <rect x="24" y="53" width="7" height="4" rx="1" fill="#EF4444" />
            <path d="M190 56 L200 58 L198 61 L188 59 Z" fill="#F8FAFC" fillOpacity="0.95" />
            <line
              x1="36"
              y1="56"
              x2="188"
              y2="58"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.2"
            />
          </>
        );
    }
  };

  const renderWheel = (cx: number) => {
    const rimR = wheelR * 0.62;
    const angles = [0, 72, 144, 216, 288];
    return (
      <g key={cx}>
        <circle cx={cx} cy={wheelY} r={wheelR + 2.8} fill="#04060B" />
        <circle cx={cx} cy={wheelY} r={wheelR} fill="#0B101A" stroke="#334155" strokeWidth="1.8" />
        <circle
          cx={cx}
          cy={wheelY}
          r={rimR}
          fill={`url(#${rimGradId})`}
          stroke="#94A3B8"
          strokeWidth="1.1"
        />
        {/* Brake rotor + subtle red caliper */}
        <circle
          cx={cx}
          cy={wheelY}
          r={rimR * 0.68}
          fill="#1E293B"
          stroke="#475569"
          strokeWidth="0.8"
        />
        <path
          d={`M ${cx - rimR * 0.65} ${wheelY - 2} A ${rimR * 0.65} ${rimR * 0.65} 0 0 1 ${cx - rimR * 0.3} ${wheelY - rimR * 0.56}`}
          stroke="#EF4444"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        {angles.map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x2 = cx + Math.cos(rad) * (rimR - 0.8);
          const y2 = wheelY + Math.sin(rad) * (rimR - 0.8);
          return (
            <line
              key={deg}
              x1={cx}
              y1={wheelY}
              x2={x2}
              y2={y2}
              stroke="#CBD5E1"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
          );
        })}
        <circle cx={cx} cy={wheelY} r={2.2} fill="#F1F5F9" />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 224 94"
      className={`w-full h-full select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bodyGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accentColor} stopOpacity="1" />
          <stop offset="48%" stopColor={accentColor} stopOpacity="0.92" />
          <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="56%" stopColor={accentColor} stopOpacity="0.88" />
          <stop offset="100%" stopColor="#090D16" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id={glassGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E293B" stopOpacity="0.96" />
          <stop offset="50%" stopColor="#090F1C" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#030712" stopOpacity="0.98" />
        </linearGradient>
        <radialGradient id={rimGradId} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#0F172A" />
        </radialGradient>
        <linearGradient id={groundGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(148,163,184,0)" />
          <stop offset="50%" stopColor="rgba(148,163,184,0.34)" />
          <stop offset="100%" stopColor="rgba(148,163,184,0)" />
        </linearGradient>
      </defs>
      <ellipse cx="112" cy="83.5" rx="86" ry="3.2" fill="#000000" fillOpacity="0.55" />
      <rect x="14" y="83" width="196" height="1.4" fill={`url(#${groundGradId})`} />
      {renderSilhouette()}
      {renderWheel(rearWheelX)}
      {renderWheel(frontWheelX)}
    </svg>
  );
};