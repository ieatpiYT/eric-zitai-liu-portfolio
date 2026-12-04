import type { Project } from "../data";

// Illustration-only previews: screenshots can replace these through `project.image` later.
export function ProjectPreview({ project }: { project: Project }) {
  const common = { viewBox: "0 0 600 360", role: "presentation" as const, focusable: "false" as const };

  return (
    <div className={`project-art project-art--${project.slug}`} aria-hidden="true">
      {project.slug === "ryluno" && (
        <svg {...common}>
          <defs><linearGradient id="ryluno-sky" x2="1" y2="1"><stop stopColor="#fff8cc"/><stop offset="1" stopColor="#b9eee7"/></linearGradient></defs>
          <rect width="600" height="360" fill="url(#ryluno-sky)"/>
          <circle cx="500" cy="66" r="90" fill="#fff" opacity=".35"/>
          <g className="art-float"><rect x="102" y="60" width="396" height="253" rx="24" fill="#fff" stroke="#d5e3df" strokeWidth="3"/><rect x="102" y="60" width="396" height="51" rx="24" fill="#1e3b45"/><path d="M102 90h396v21H102z" fill="#1e3b45"/><text x="128" y="91" fill="#fff" fontSize="17" fontWeight="700">review queue</text><circle cx="454" cy="85" r="5" fill="#fef08a"/><circle cx="473" cy="85" r="5" fill="#bbf7d0"/></g>
          <g className="art-float"><text x="128" y="144" fill="#63808a" fontSize="13">TODAY’S PRACTICE</text><rect x="128" y="161" width="340" height="54" rx="13" fill="#eff8f5"/><rect x="142" y="175" width="24" height="24" rx="7" fill="#fef08a"/><text x="179" y="194" fill="#274550" fontSize="16" fontWeight="700">Two Sum</text><text x="399" y="194" fill="#63808a" fontSize="13">6h</text><rect x="128" y="228" width="340" height="54" rx="13" fill="#eff8f5"/><rect x="142" y="242" width="24" height="24" rx="7" fill="#bbf7d0"/><text x="179" y="261" fill="#274550" fontSize="16" fontWeight="700">Binary Search</text><text x="391" y="261" fill="#63808a" fontSize="13">7d</text></g>
          <g className="art-review-token"><rect x="412" y="157" width="95" height="40" rx="20" fill="#f5c852" stroke="#d9a732" strokeWidth="2"/><text x="430" y="183" fill="#2c3d3e" fontSize="13" fontWeight="700">review ✓</text></g>
          <path d="M290 327h20" stroke="#315c5d" strokeWidth="4" strokeLinecap="round"/>
        </svg>
      )}
      {project.slug === "vexcel" && (
        <svg {...common}>
          <defs><linearGradient id="vexcel-night" x2="0" y2="1"><stop stopColor="#101537"/><stop offset="1" stopColor="#2a255a"/></linearGradient><linearGradient id="vexcel-aurora" x2="0" y2="1"><stop stopColor="#a4fbd9" stopOpacity=".8"/><stop offset="1" stopColor="#a4fbd9" stopOpacity="0"/></linearGradient></defs>
          <rect width="600" height="360" fill="url(#vexcel-night)"/><path className="art-aurora" d="M0 45Q120 145 225 55T440 70T600 42V230Q470 90 340 190T0 135Z" fill="url(#vexcel-aurora)"/><path className="art-aurora art-aurora--back" d="M0 65Q135 165 240 80T480 95T600 72V200Q450 140 320 220T0 145Z" fill="#9c8afb" opacity=".25"/>
          <g fill="#fff" opacity=".65"><circle cx="51" cy="41" r="2"/><circle cx="112" cy="98" r="1.5"/><circle cx="342" cy="42" r="2"/><circle cx="520" cy="87" r="2"/><circle cx="558" cy="28" r="1.5"/></g>
          <g className="art-satellite" fill="none" stroke="#e7e6ff" strokeWidth="4" strokeLinejoin="round"><rect x="427" y="54" width="30" height="30" rx="4" fill="#d6d0ff"/><path d="m427 64-28-12-8 21 36 3m30-12 29-12 8 21-37 3M442 54V41m-8-3h17"/></g>
          <rect x="51" y="185" width="498" height="137" rx="19" fill="#10172d" fillOpacity=".84" stroke="#7e78bc" strokeOpacity=".5"/><text x="75" y="214" fill="#a8a4d7" fontSize="13" letterSpacing="2">MISSION CONTROL / SOLAR WIND</text><path d="M76 278h448M76 247h448" stroke="#474766" strokeWidth="1"/><path className="art-wave" d="M76 265h38l14-18 17 42 20-30 36 7 22-16 27 20 20-36 25 57 22-32 30 7 18-22 20 27 22-18 25 12 23-20h69" fill="none" stroke="#87edc2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><circle className="art-signal" cx="290" cy="240" r="7" fill="#f5b88d"/></svg>
      )}
      {project.slug === "handoff" && (
        <svg {...common}>
          <defs><linearGradient id="handoff-bg" x2="1" y2="1"><stop stopColor="#d9fff0"/><stop offset="1" stopColor="#a8e2d0"/></linearGradient></defs><rect width="600" height="360" fill="url(#handoff-bg)"/><circle cx="300" cy="170" r="138" fill="#fff" opacity=".37"/><path d="M120 180h360" stroke="#4b9a83" strokeWidth="2" strokeDasharray="6 10" opacity=".45"/>
          <g className="art-hand art-hand--left"><path d="M0 224h82l31-21 46-40q11-9 19 0t-3 19l-21 20 57-24q18-6 23 5t-11 20l-85 57-44 25H0" fill="#d98f70" stroke="#9d5b4c" strokeWidth="4" strokeLinejoin="round"/><path d="M0 219h78l25 65H0" fill="#3b806f"/></g>
          <g className="art-hand art-hand--right"><path d="M600 232h-76l-31-19-48-39q-12-9-20 1t4 20l23 19-53-22q-17-6-22 6t11 19l80 54 43 23h89" fill="#e9b28b" stroke="#a7755e" strokeWidth="4" strokeLinejoin="round"/><path d="M600 226h-72l-25 68h97" fill="#475b89"/></g>
          <g className="art-handoff-card"><rect x="256" y="120" width="88" height="112" rx="13" fill="#fff" stroke="#387e6d" strokeWidth="4"/><rect x="268" y="134" width="64" height="22" rx="6" fill="#b5f1d2"/><path d="M273 178h54m-54 15h43m-43 15h28" stroke="#4f9585" strokeWidth="5" strokeLinecap="round"/><circle cx="324" cy="206" r="13" fill="#f1ce72"/><path d="m319 206 4 4 7-9" fill="none" stroke="#314a46" strokeWidth="3" strokeLinecap="round"/></g><path className="art-transfer" d="M231 104q69-56 139-1" fill="none" stroke="#397a69" strokeWidth="3" strokeDasharray="5 9"/><text x="235" y="320" fill="#315d51" fontSize="16" fontWeight="700" letterSpacing="2">ONE SHARED MEMORY</text></svg>
      )}
      {project.slug === "rashomon" && (
        <svg {...common}>
          <defs><linearGradient id="rashomon-bg" x2="0" y2="1"><stop stopColor="#242442"/><stop offset="1" stopColor="#69526b"/></linearGradient></defs><rect width="600" height="360" fill="url(#rashomon-bg)"/><path d="M0 292 300 165 600 292v68H0Z" fill="#302c42"/><path d="M300 165v195M0 292l600 0M100 360l200-195M500 360 300 165" stroke="#8b6f83" opacity=".7" strokeWidth="2"/>
          <g className="art-scene"><path d="M226 225v-78l45-25 45 24v78l-45 25z" fill="#7a6978" stroke="#e9b88e" strokeWidth="3"/><path d="M271 122v127m0-127-45 25m45-25 45 24" stroke="#e9b88e" strokeWidth="2"/><rect x="270" y="180" width="18" height="51" fill="#393247"/><circle cx="355" cy="183" r="12" fill="#f3cfaa"/><path d="M355 196v42m-20-23 20-12 21 12m-21 23-18 27m18-27 18 27" stroke="#f3cfaa" strokeWidth="7" strokeLinecap="round" fill="none"/></g>
          <g className="art-evidence"><path d="M142 133 288 184M455 101 363 176" stroke="#f6c98c" strokeWidth="2" strokeDasharray="6 7"/><rect x="49" y="70" width="125" height="62" rx="11" fill="#fff5e9"/><text x="64" y="95" fill="#5a4552" fontSize="13" fontWeight="700">WITNESS A</text><path d="M64 109h87" stroke="#cfaa9b" strokeWidth="4" strokeLinecap="round"/><rect x="423" y="52" width="133" height="62" rx="11" fill="#fff5e9"/><text x="438" y="77" fill="#5a4552" fontSize="13" fontWeight="700">WITNESS B</text><path d="M438 91h94" stroke="#cfaa9b" strokeWidth="4" strokeLinecap="round"/><circle cx="303" cy="186" r="7" fill="#ffcf73"/></g><text x="40" y="327" fill="#fce8dc" fontSize="15" letterSpacing="2">EVERY EVENT HAS A SOURCE</text></svg>
      )}
      {project.slug === "grantcurrent" && (
        <svg {...common}>
          <defs><linearGradient id="grant-bg" x2="1" y2="1"><stop stopColor="#d6f6e6"/><stop offset="1" stopColor="#a7d9e9"/></linearGradient></defs><rect width="600" height="360" fill="url(#grant-bg)"/><path d="M0 280q150-50 300 2t300-12v90H0" fill="#8ccfce" opacity=".48"/>
          <g className="art-grant-sheet art-grant-sheet--one"><rect x="122" y="95" width="155" height="202" rx="14" fill="#fff" stroke="#89b5a5" strokeWidth="3"/><rect x="142" y="121" width="68" height="12" rx="6" fill="#b9e7c9"/><path d="M142 160h107m-107 20h86m-86 20h102" stroke="#a9c4bd" strokeWidth="6" strokeLinecap="round"/><circle cx="200" cy="247" r="24" fill="#fee6ba"/><text x="187" y="253" fill="#7a593f" fontSize="16" fontWeight="700">?</text></g>
          <g className="art-grant-sheet art-grant-sheet--two"><rect x="325" y="68" width="155" height="202" rx="14" fill="#fff" stroke="#74ad9c" strokeWidth="3"/><rect x="345" y="94" width="68" height="12" rx="6" fill="#b9e7c9"/><path d="M345 133h107m-107 20h86m-86 20h102" stroke="#a9c4bd" strokeWidth="6" strokeLinecap="round"/><circle cx="402" cy="221" r="25" fill="#8fe5ae"/><path d="m389 220 10 10 17-21" fill="none" stroke="#246a4b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></g>
          <path className="art-grant-route" d="M285 182h31" stroke="#3d917d" strokeWidth="5" strokeLinecap="round" strokeDasharray="6 8"/><text x="39" y="330" fill="#275d5e" fontSize="15" fontWeight="700" letterSpacing="2">ELIGIBILITY → FIT → EVIDENCE</text></svg>
      )}
      {project.slug === "duels-io" && (
        <svg {...common}>
          <defs><linearGradient id="duels-bg" x2="1" y2="1"><stop stopColor="#1c1a42"/><stop offset="1" stopColor="#51417f"/></linearGradient></defs><rect width="600" height="360" fill="url(#duels-bg)"/><path d="M0 280 300 125 600 280v80H0Z" fill="#39315d"/><path d="M300 125v235M0 280h600M110 360l190-235M490 360 300 125" stroke="#8d7ac0" strokeWidth="2" opacity=".45"/>
          <g className="art-player art-player--one"><ellipse cx="183" cy="270" rx="51" ry="15" fill="#17132f" opacity=".5"/><path d="M164 248h42l14 22h-69z" fill="#61d4ca"/><rect x="164" y="198" width="43" height="49" rx="11" fill="#85f0db" stroke="#d4fff3" strokeWidth="3"/><rect x="171" y="210" width="29" height="12" rx="5" fill="#203d50"/><path d="M178 246v19m17-19v19" stroke="#85f0db" strokeWidth="9" strokeLinecap="round"/></g>
          <g className="art-player art-player--two"><ellipse cx="418" cy="270" rx="51" ry="15" fill="#17132f" opacity=".5"/><path d="M399 248h42l14 22h-69z" fill="#f5a1be"/><rect x="399" y="198" width="43" height="49" rx="11" fill="#ffbed0" stroke="#fff2f5" strokeWidth="3"/><rect x="406" y="210" width="29" height="12" rx="5" fill="#4e2b4d"/><path d="M413 246v19m17-19v19" stroke="#ffbed0" strokeWidth="9" strokeLinecap="round"/></g><g className="art-projectile"><circle cx="300" cy="225" r="14" fill="#fff1a1"/><circle cx="300" cy="225" r="25" fill="none" stroke="#fff1a1" opacity=".5" strokeWidth="3"/></g><rect x="160" y="53" width="116" height="13" rx="7" fill="#85f0db"/><rect x="324" y="53" width="116" height="13" rx="7" fill="#ffbed0"/><text x="280" y="67" fill="#fff" fontSize="15" fontWeight="800">VS</text><text x="227" y="326" fill="#e9e1ff" fontSize="14" letterSpacing="2">REAL-TIME ARENA</text></svg>
      )}
    </div>
  );
}
