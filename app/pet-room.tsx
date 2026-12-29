"use client";
import { memo } from "react";
function Plant({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + s + ")"}>
      <ellipse cy="2" rx="47" ry="9" fill="#a6655430" />
      {[-64, -35, -8, 24, 59].map((a, i) => (
        <g
          key={a}
          transform={
            "translate(0 -41) rotate(" +
            a +
            ") scale(" +
            (i % 2 ? 0.92 : 0.74) +
            ")"
          }
        >
          <path
            d="M0 0Q-50 -50 0 -99Q43 -55 0 0"
            fill={["#538f70", "#74aa77", "#508b73", "#83b785", "#4e8c69"][i]}
          />
          <path d="M0 -4V-76" stroke="#b6d293" strokeWidth="3" opacity=".55" />
        </g>
      ))}
      <path d="M-38 -54H38L31 -6Q26 6 -26 0Q-32 -2 -32 -7Z" fill="#db7255" />
      <path d="M-33 -47H28L22 -9Q4 -5 -31 -12Z" fill="#ed9067" />
      <rect x="-42" y="-58" width="84" height="15" rx="6" fill="#ffb28b" />
      <path
        d="M-30 -29q6 10 12 0t12 0t12 0t12 0t12 0"
        fill="none"
        stroke="#fff0bc"
        strokeWidth="4"
      />
    </g>
  );
}
export const Scenery = memo(function Scenery({
  room,
  decor,
  tall,
}: {
  room: string;
  decor: string;
  tall: boolean;
}) {
  const [wall, shade, drape, trim] =
    room === "Mint"
      ? ["#d7efe0", "#a3d6bd", "#57ac9a", "#428f80"]
      : room === "Lilac"
        ? ["#f5e8ff", "#cdbee8", "#a988cd", "#856ab4"]
        : ["#ffe9d5", "#ffc6ab", "#ed887c", "#c5605f"];
  return (
    <g strokeWidth="0">
      <defs>
        {[
          ["wallpaint", wall, shade],
          ["sky", "#8dd2ed", "#fff8d1"],
          ["wood", "#dd946c", "#ffd4a0"],
          ["rug", "#f2a188", "#ffd4ab"],
        ].map(([id, a, b]) => (
          <linearGradient key={id} id={id} x2="0" y2="1">
            <stop stopColor={a} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
        <radialGradient id="daylight">
          <stop stopColor="#fffbd2" stopOpacity=".87" />
          <stop offset="1" stopColor="#fff6e2" stopOpacity="0" />
        </radialGradient>
        <pattern
          id="paperwall"
          width="56"
          height="62"
          patternUnits="userSpaceOnUse"
        >
          <rect width="28" height="62" fill="white" opacity=".14" />
          <path
            d="M42 24q0 6 5 7q-5 1 -5 7q-1 -6 -5 -7q5 -1 5 -7"
            fill="#fff"
            opacity=".49"
          />
        </pattern>
        <path
          id="cloud"
          d="M0 0Q0 -27 32 -26C40 -75 110 -61 109 -23Q155 -36 159 0Z"
        />
        <path
          id="spark"
          d="M0 -16L5 -6 17 -5 9 4 10 16 0 10 -11 16 -9 3 -17 -5 -5 -6Z"
        />
        <path id="lovepip" d="M0 13C-32 -8 -7 -20 0 -7C9 -22 29 -6 0 13" />
        <clipPath id="sky-frame">
          <rect x="323" y="55" width="354" height="254" rx="54" />
        </clipPath>
        <g id="daisy">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse
              key={a}
              cy="-9"
              rx="6.5"
              ry="8"
              transform={"rotate(" + a + ")"}
              fill="#fffcdf"
            />
          ))}
          <circle r="6" fill="#ffbc4a" />
        </g>
      </defs>
      <rect y="-180" width="1000" height="530" fill="url(#wallpaint)" />
      <rect y="-180" width="1000" height="530" fill="url(#paperwall)" />
      <ellipse cx="479" cy="164" rx="456" ry="349" fill="url(#daylight)" />
      <path d="M0 315H1000V355H0" fill="#fff1ce" />
      <path d="M0 318H1000" stroke="#fff9e8" strokeWidth="9" />
      <path d="M0 328H1000" stroke="#efcaa4" strokeWidth="5" />
      <rect y="353" width="1000" height="440" fill="url(#wood)" />
      <g stroke="#bb7050" opacity=".34" strokeWidth="3" fill="none">
        {[357, 395, 455, 536, 644, 775].map((y) => (
          <path key={y} d={"M0 " + y + "h1000"} />
        ))}
        {Array.from({ length: 15 }, (_, i) => (
          <path
            key={i}
            d={"M" + (i * 102 - 214) + " 353L" + (i * 204 - 928) + " 800"}
          />
        ))}
      </g>
      {[380, 423, 501, 596, 703].map((y, i) => (
        <path
          key={y}
          d={"M" + (i % 2 ? 67 : 755) + " " + y + "q41 -8 110 0m-66 7h41"}
          stroke="#c27a56"
          opacity=".29"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      ))}
      <rect
        x="307"
        y="45"
        width="386"
        height="279"
        rx="63"
        fill="#cd8566"
        opacity=".3"
      />
      <rect x="308" y="38" width="384" height="275" rx="62" fill="#fffbec" />
      <g clipPath="url(#sky-frame)">
        <rect x="323" y="55" width="354" height="254" fill="url(#sky)" />
        <circle cx="600" cy="128" r="53" fill="#fffdda" opacity=".26" />
        <circle cx="600" cy="128" r="36" fill="#ffef99" />
        <g className="clouds" fill="#fffdf3">
          <use href="#cloud" transform="translate(340 160) scale(.89)" />
          <use href="#cloud" transform="translate(508 183) scale(.62)" />
          <use href="#cloud" transform="translate(614 150) scale(.87)" />
        </g>
        <path
          d="M310 268Q372 160 527 226Q603 257 689 169V316H310Z"
          fill="#a5d4ba"
        />
        <path
          d="M323 226Q400 256 487 235Q606 186 687 259V318H323Z"
          fill="#86c7a9"
        />
        <path d="M395 301V251H462V301" fill="#fff3cf" />
        <path d="M381 253L430 210 478 253Z" fill="#e98e70" />
        <path d="M413 262H425V281H413ZM434 262H446V281H434Z" fill="#71a9a3" />
        {Array.from({ length: 15 }, (_, i) => (
          <circle
            key={i}
            cx={322 + i * 26}
            cy={288 + 10 * Math.sin(i * 3)}
            r={28 + 8 * Math.cos(i)}
            fill={i % 2 ? "#81bc79" : "#a7d583"}
          />
        ))}
        <path
          d="M322 60H479L342 307H291ZM551 58H603L458 307H407Z"
          fill="#fff"
          opacity=".19"
        />
        <path d="M500 46V306M303 191H690" stroke="#fffbed" strokeWidth="13" />
      </g>
      {[0, 1].map((i) => (
        <g key={i} transform={i ? "translate(1000 0) scale(-1 1)" : ""}>
          <path
            d="M286 47Q335 29 392 49Q384 138 325 211L352 294Q298 315 260 291L284 209Z"
            fill={drape}
          />
          <path
            d="M312 46Q327 124 307 204L283 296M358 46Q351 141 315 204L320 299"
            stroke={trim}
            strokeWidth="12"
            fill="none"
            opacity=".4"
          />
          <path d="M284 51V199Q299 181 311 54" fill="white" opacity=".13" />
          <rect x="275" y="202" width="59" height="15" rx="7" fill="#ffda7b" />
        </g>
      ))}
      <rect x="278" y="26" width="444" height="13" rx="6" fill="#be7651" />
      <circle cx="279" cy="32" r="12" fill="#f0ae66" />
      <circle cx="721" cy="32" r="12" fill="#f0ae66" />
      <path d="M358 317H632L927 604H205Z" fill="#fff6bd" opacity=".28" />
      <rect
        x="287"
        y="305"
        width="426"
        height="21"
        rx="8"
        fill="#ab6347"
        opacity=".32"
      />
      <rect x="277" y="298" width="446" height="19" rx="8" fill="#e09662" />
      <rect x="276" y="294" width="448" height="12" rx="6" fill="#ffe0ad" />
      <g transform="translate(125 120)">
        <circle cy="7" r="62" fill="#cd7655" opacity=".19" />
        <circle r="60" fill="#bd7854" />
        <circle r="53" fill="#fff8df" />
        {Array.from({ length: 12 }, (_, i) => (
          <circle
            key={i}
            cy="-44"
            r="3"
            transform={"rotate(" + 30 * i + ")"}
            fill="#d5a175"
          />
        ))}
        <path
          d="M-22 -16L0 0L20 -28"
          stroke="#744436"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
        <circle r="5" fill="#ed7467" />
      </g>
      <g transform="translate(767 184)">
        <rect width="200" height="17" rx="7" fill="#b87352" />
        <rect x="-3" y="-4" width="206" height="10" rx="5" fill="#efbc87" />
        <path d="M26 17V44H41L59 17M152 17L171 44H184V17" fill="#c18561" />
        {["#e57e6a", "#ffe9bb", "#70b9b0", "#e8a7b7"].map((c, i) => (
          <g
            key={c}
            transform={
              "translate(" +
              (12 + i * 22) +
              " -4) rotate(" +
              (i === 3 ? -10 : 0) +
              ")"
            }
          >
            <rect
              y={-64 + i * 4}
              width="21"
              height={64 - i * 4}
              fill={c}
              rx="4"
            />
            <path d="M4 -40H16M4 -10H16" stroke="#fffcde" strokeWidth="4" />
          </g>
        ))}
        <Plant x={148} y={-3} s={0.72} />
      </g>
      <g transform={tall ? "translate(0 -168)" : ""}>
        <path
          d="M0 0Q200 98 414 1Q780 96 1000 0"
          stroke="#ad7051"
          strokeWidth="2.8"
          fill="none"
        />
        {Array.from({ length: 15 }, (_, i) => {
          const x = 20 + i * 68,
            t = x < 414 ? x / 414 : (x - 414) / 586,
            y = 194 * t * (1 - t);
          return (
            <g
              key={i}
              transform={
                "translate(" +
                x +
                " " +
                y +
                ") rotate(" +
                (1 - 2 * t) * 17 +
                ")"
              }
            >
              {decor === "Plants" ? (
                <path
                  d="M-16 0L1 30 16 0Z"
                  fill={["#df796b", "#fcb957", "#71b5a4", "#f3a5aa"][i % 4]}
                />
              ) : (
                <>
                  <circle cy="23" r="30" fill="#fffad0" opacity=".5" />
                  <path d="M0 0V14" stroke="#ac7343" strokeWidth="3" />
                  {decor === "Stars" ? (
                    <use
                      href="#spark"
                      y="22"
                      fill="#fff3a5"
                      stroke="#ecab51"
                      strokeWidth="2"
                    />
                  ) : (
                    <>
                      <rect
                        x="-12"
                        y="9"
                        width="24"
                        height="31"
                        rx="10"
                        fill={i % 2 ? "#ee8570" : "#ffd370"}
                      />
                      <path
                        d="M-11 17H11M-11 30H11"
                        stroke="#fff5b6"
                        strokeWidth="4"
                      />
                    </>
                  )}
                </>
              )}
            </g>
          );
        })}
      </g>
      {tall && (
        <g transform="translate(500 -44)">
          <use href="#lovepip" fill={drape} transform="scale(2)" />
          <path
            d="M-165 0H-56M56 0H165"
            stroke={drape}
            strokeWidth="4"
            strokeLinecap="round"
          />
          {[-200, 200].map((x) => (
            <use key={x} href="#spark" fill="#efb465" />
          ))}
        </g>
      )}
      <Plant x={34} y={393} s={1.15} />
      <Plant x={952} y={374} s={0.83} />
      <g
        transform={
          "translate(500 " +
          (tall ? 576 : 495) +
          ") scale(1 " +
          (tall ? 1.54 : 1) +
          ")"
        }
      >
        <ellipse cy="8" rx="365" ry="104" fill="#bd7255" opacity=".3" />
        <ellipse rx="377" ry="107" fill="#fff1cf" />
        <ellipse
          rx="360"
          ry="101"
          stroke="#e18f75"
          strokeWidth="3"
          strokeDasharray="8 8"
          fill="none"
        />
        <ellipse rx="340" ry="91" fill="url(#rug)" />
        <ellipse
          rx="302"
          ry="78"
          fill="none"
          stroke="#ffeed1"
          strokeWidth="4"
        />
        {Array.from({ length: 16 }, (_, i) => (
          <use
            key={i}
            href="#daisy"
            transform={
              "translate(" +
              320 * Math.cos((i * Math.PI) / 8) +
              " " +
              85 * Math.sin((i * Math.PI) / 8) +
              ") scale(.52 .34)"
            }
          />
        ))}
      </g>
      <g transform="translate(151 414)">
        <ellipse cy="19" rx="129" ry="24" fill="#975a4638" />
        <path d="M-102 1L0 -189 104 1Z" fill="#af6d58" />
        <path
          d="M-111 -5L20 -222M114 -5L-19 -222"
          stroke="#b87c51"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M0 -191Q-45 -91 -60 -5Q-98 7 -126 -3L-8 -190Z"
          fill="#fffae5"
        />
        <path d="M0 -191Q45 -91 60 -5Q98 7 126 -3L8 -190Z" fill="#fff2ce" />
        <path
          d="M-84 -78L-67 -110 -35 -116 -48 -82ZM84 -78L67 -110 35 -116 48 -82Z"
          fill={drape}
        />
        <use href="#spark" y="-153" fill="#ffda62" />
        <rect x="-94" y="-31" width="188" height="52" rx="26" fill="#dc6f72" />
        <ellipse cy="-15" rx="92" ry="19" fill="#ffac99" />
        <path
          d="M-83 1Q0 21 83 1"
          stroke="#ffddae"
          strokeDasharray="6 6"
          strokeWidth="3"
          fill="none"
        />
        <use href="#lovepip" y="6" transform="scale(.7)" fill="#fff4ce" />
      </g>
      <g transform="translate(852 407)" strokeLinecap="round">
        <ellipse cy="49" rx="120" ry="24" fill="#975a4630" />
        <path d="M-78 9V48M78 9V48M0 16V56" stroke="#597490" strokeWidth="14" />
        <path
          d="M-89 47H-67M67 47H89M-11 55H11"
          stroke="#f79c61"
          strokeWidth="14"
        />
        <g data-motion="spring">
          <ellipse cy="9" rx="117" ry="31" fill="#447392" />
          <ellipse rx="117" ry="31" fill="#92dbd1" />
          <ellipse rx="95" ry="23" fill="#50789a" />
          <ellipse
            rx="70"
            ry="16"
            fill="none"
            stroke="#c8efdc"
            strokeWidth="2"
            strokeDasharray="6 7"
          />
          <use href="#spark" fill="#ffe3a0" transform="scale(1.36 .72)" />
        </g>
      </g>
      {tall && (
        <g transform="translate(120 676) rotate(-10)">
          <rect width="70" height="62" rx="12" fill="#86c8bc" />
          <use href="#daisy" x="35" y="33" />
          <rect x="68" y="21" width="54" height="54" rx="8" fill="#f39c8c" />
          <use href="#spark" x="95" y="46" fill="#fff0b9" />
        </g>
      )}
    </g>
  );
});
