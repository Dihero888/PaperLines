import React from "react";

// The landscape is drawn from right to left so the text edge can fade at any width.
export function Landscape(){
  return <svg className="landscape" viewBox="0 0 540 220" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" x2="0.8" y1="1" y2="0">
        <stop stopColor="#efeefe"/><stop offset=".6" stopColor="#dedbff"/><stop offset="1" stopColor="#c6c1fc"/>
      </linearGradient>
      <linearGradient id="paper" x1="0" x2="1" y1=".2" y2=".3">
        <stop stopColor="#d4d1ff"/><stop offset=".12" stopColor="#f2f0ff"/><stop offset=".48" stopColor="#fffcff"/><stop offset="1" stopColor="#eeeaff"/>
      </linearGradient>
      <linearGradient id="paperLeft" x1="0" x2="1" y1="0" y2=".3">
        <stop stopColor="#fffaff"/><stop offset=".6" stopColor="#f6f4ff"/><stop offset="1" stopColor="#c3bff9"/>
      </linearGradient>
      <linearGradient id="ridge" x1="0" x2="1" y1=".2" y2="1">
        <stop stopColor="#bdb5f7"/><stop offset=".65" stopColor="#9c93f4"/><stop offset="1" stopColor="#796ce2"/>
      </linearGradient>
      <linearGradient id="frontHill" x1="0" x2=".9" y1=".2" y2=".5">
        <stop stopColor="#cac3ff"/><stop offset=".8" stopColor="#8375e5"/><stop offset="1" stopColor="#7161d1"/>
      </linearGradient>
      <linearGradient id="veil">
        <stop stopColor="#eeecff"/><stop offset=".38" stopColor="#eeecff" stopOpacity=".18"/><stop offset=".64" stopColor="#eeecff" stopOpacity="0"/>
      </linearGradient>
      <linearGradient id="ribbon" x1="0" x2=".2" y1="0" y2="1">
        <stop stopColor="#ffc364"/><stop offset="1" stopColor="#ff9159"/>
      </linearGradient>
      <g id="glint"><path d="M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10"/></g>
    </defs>
    <path fill="url(#sky)" d="M0 0H540V220H0Z"/>
    <circle cx="416" cy="75" r="47" fill="#ffe2bb" opacity=".45"/>
    <circle cx="416" cy="75" r="37" fill="#fff0d4"/>
    <g stroke="#fff" opacity=".65" fill="none" strokeLinecap="round">
      <path d="M125 91Q136 87 152 87Q190 55 221 81Q246 73 265 91H125" fill="#fff" stroke="none" opacity=".5"/>
      <path d="M441 59H520M473 53H505M70 108H203M85 116H169M346 78H434"/>
    </g>
    <path d="M0 136Q56 116 98 125T214 111T335 120Q409 97 450 106T540 70V220H0" fill="#cec9ff"/>
    <path d="M0 174C80 176 126 100 222 125S340 146 384 125S487 88 540 100V220H0Z" fill="#b7aff7"/>
    <path d="M0 188C131 166 106 129 237 166S449 123 540 113V220H0Z" fill="url(#ridge)"/>
    <path d="M0 195Q131 179 189 163C272 142 330 203 398 183S485 135 540 137V220H0Z" fill="#ded9ff"/>
    <path d="M0 209Q80 193 142 179C217 161 256 183 302 198C350 210 411 206 461 186Q508 162 540 163V220H0Z" fill="url(#frontHill)"/>
    <path d="M425 220Q486 210 540 179V220Z" fill="#6255c1" opacity=".65"/>
    <path d="M0 0H540V220H0Z" fill="url(#veil)"/>
    <g fill="none" stroke="#fff" strokeWidth="1" opacity=".7">
      <path d="M73 190Q132 184 201 164M410 213Q490 199 540 168"/>
      <path d="M186 134C143 117 162 68 279 57S503 57 496 105C492 130 441 149 426 153" strokeDasharray="4 5"/>
    </g>
    <g fill="#fff">
      <use href="#glint" x="208" y="69"/><use href="#glint" x="478" y="44"/>
      <use href="#glint" transform="translate(269 32) scale(.62)"/>
      <circle cx="380" cy="30" r="2.2"/><circle cx="153" cy="111" r="2.5"/>
      <circle cx="368" cy="73" r="2.5"/><circle cx="494" cy="118" r="2.5"/>
    </g>
    <g fill="#ffb451">
      <use href="#glint" transform="translate(237 106) scale(1.15)"/>
      <use href="#glint" transform="translate(451 118) scale(1.3)"/>
      <use href="#glint" transform="translate(336 77) scale(.64)"/>
    </g>
    <g transform="translate(322 126) rotate(-7)">
      <path d="M-136 15 L-97 -36 Q-44 -35 0 -15 Q49 -36 101 -30L135 23Q60 21 4 45L-6 45Q-47 21 -136 22Z" fill="#493ba4"/>
      <path d="M-137 13 L-98 -40 Q-44 -36 0 -15 Q53 -40 103 -34L136 19Q70 19 0 42Q-51 17 -137 19Z" fill="#6856d8"/>
      <path d="M0 -15L-96 -39L-127 14Q-53 11 0 39Q59 16 127 16L98 -35Z" fill="#b7b0ed"/>
      {[-1,1].map(side=><g key={side} transform={"scale("+side+",1)"}>
        <path d="M0 37Q55 10 125 13L96 -39Q32 -39 0 -15Z" fill="#eceaff"/>
        <path d="M0 36Q60 6 122 10L92 -41Q31 -42 0 -15Z" fill="#d0cbfb"/>
        <path d="M0 34Q53 3 116 7L91 -44Q29 -43 0 -15Z" fill="#faf9ff"/>
        <path d="M0 34Q48 -1 111 3L87 -49Q35 -46 0 -15Z" fill="#bcb8f1"/>
        <path d="M0 34Q36 2 106 -2L82 -54Q23 -48 0 -15Z" fill={side===1?"url(#paper)":"url(#paperLeft)"}/>
        {[0,1,2,3,4].map(i=><path key={i} d={`M${12+i} ${-16+i*7} Q${34+i} ${-35+i*6} ${i===4?66:70+i*3} ${-40+i*6}`} fill="none" stroke="#aaa4dd" strokeWidth="1.1" opacity=".44"/>)}
      </g>)}
      <path d="M21 -35L34 -42Q43 -11 49 8Q49 16 43 30L38 24L30 30Q37 12 36 10Z" fill="url(#ribbon)"/>
      <path d="M21 -35L34 -42Q43 -11 49 8L36 11Z" fill="#ffd485" opacity=".5"/>
      <path d="M0 34Q-26 -4 -79 -60L-62 -68Q-22 -54 0 -15Z" fill="#fff" opacity=".28"/>
    </g>
    <g fill="none" stroke="#6e64bb" strokeLinecap="round" strokeWidth="1.8">
      <path d="M283 60Q290 59 295 65Q296 58 304 55M314 38Q323 39 328 47Q331 38 340 36M256 49Q262 49 265 53Q267 48 271 47"/>
    </g>
  </svg>
}
export function Brand(){
  return <div className="brand"><svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true">
    <rect width="40" height="40" rx="12" fill="#6554df"/>
    <path d="M8 11Q16 11 19 15V31Q15 27 8 27Z" fill="#fff"/>
    <path d="M32 11Q25 11 21 15V31Q25 27 32 27Z" fill="#ded9ff"/>
    <path d="M23 7V18L26 16L29 18V7Z" fill="#ffcb7c"/>
  </svg><span>拾句</span><small>PaperLines</small></div>
}
