import React from "react";
import { Truck, Store, HeartHandshake } from "lucide-react";

function Tree({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse rx="16" ry="7" fill="#bdd8e3" opacity=".65" />
      <path stroke="#667f95" strokeWidth="4" d="M0 0v-22" />
      <path
        d="M0 -8Q-21 -8 -13 -31Q0 -68 13 -31Q21 -8 0 -8"
        fill="url(#leaf)"
      />
    </g>
  );
}
function Building({ x, y, w, h, d = 50, shop = false, heart = false }) {
  const face = shop || heart;
  return (
    <g
      className={face ? "landmark" : undefined}
      transform={`translate(${x} ${y})`}
    >
      <path
        d={`M0 0l${w} ${w / 2}  ${d + 24} ${-d / 2 - 10} -${w} ${-w / 2}Z`}
        fill="#b7d3ed"
        opacity=".48"
      />
      <g transform="skewY(26.565)">
        <rect
          y={-h}
          width={w}
          height={h}
          fill={shop ? "#ffdaa2" : heart ? "#eaf5ff" : "#e4f0fe"}
        />
        {face ? (
          <>
            <rect x="10" y="-41" width={w - 20} height="41" fill="#334e79" />
            {Array.from({ length: 5 }, (_, i) => (
              <rect
                key={i}
                x={13 + (i * (w - 24)) / 5}
                y="-37"
                width={(w - 24) / 5 - 3}
                height={i === 3 ? 36 : 29}
                fill="url(#glass)"
              />
            ))}
            {shop ? (
              Array.from({ length: 12 }, (_, i) => (
                <path
                  key={i}
                  transform={`translate(${i * 10} -53)`}
                  d="M0 0h10l-10 18v4a5 5 0 0 1 -10 0v-4Z"
                  fill={i % 2 ? "#fff8ec" : "#ff683c"}
                  stroke="#dd5426"
                  strokeWidth=".3"
                />
              ))
            ) : (
              <>
                <path fill="#176afa" d="M0 -46h120l-8 10H-8Z" />
                <path
                  fill="#237aff"
                  transform="translate(59 -70)"
                  d="M0 13C-32 -6 -10 -21 0 -10C10 -21 32 -6 0 13"
                />
              </>
            )}
          </>
        ) : (
          Array.from({ length: Math.floor(h / 23) }, (_, i) => (
            <path
              key={i}
              stroke="#ccdef6"
              strokeWidth="10"
              strokeDasharray="9 6"
              d={`M7 ${-14 - i * 22}h${w - 12}`}
            />
          ))
        )}
      </g>
      <g transform={`translate(${w} ${w / 2}) skewY(-26.565)`}>
        <rect
          y={-h}
          width={d}
          height={h}
          fill={shop ? "#f6ad70" : heart ? "#95bff4" : "#cfE2f9"}
        />
        {face &&
          [12, 34, 56].map((a) => (
            <rect key={a} x={a} y="-40" width="12" height="24" fill="#5275a5" />
          ))}
      </g>
      <g transform={`translate(0 ${-h}) matrix(1 .5 1 -.5 0 0)`}>
        <rect width={w} height={d} fill={shop ? "#fff4d8" : "#fff"} />
        <rect
          x="5"
          y="5"
          width={w - 10}
          height={d - 10}
          fill={shop ? "#ffc787" : heart ? "#b7d7ff" : "#edf6ff"}
        />
        {face && (
          <>
            <rect x="19" y="29" width="32" height="24" fill="#96b3d6" />
            <rect x="14" y="34" width="32" height="24" fill="white" />
            <circle cx="30" cy="46" r="8" fill="#dae8fa" />
          </>
        )}
      </g>
    </g>
  );
}
export function City() {
  return (
    <svg
      viewBox="0 0 660 520"
      role="img"
      aria-label="A courier connects a restaurant to a food charity"
      className="city"
    >
      <defs>
        <linearGradient id="leaf">
          <stop stopColor="#a1e5b4" />
          <stop offset="1" stopColor="#3bbf95" />
        </linearGradient>
        <linearGradient id="glass" x2="1" y2="1">
          <stop stopColor="#a1dfff" />
          <stop offset="1" stopColor="#4277b8" />
        </linearGradient>
        <radialGradient id="fade">
          <stop offset=".63" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="edge">
          <ellipse cx="330" cy="263" rx="334" ry="254" fill="url(#fade)" />
        </mask>
        <filter id="lift" x="-40%" y="-60%" width="180%" height="240%">
          <feDropShadow
            dx="0"
            dy="4"
            stdDeviation="6"
            floodColor="#204985"
            floodOpacity=".18"
          />
        </filter>
      </defs>
      <g mask="url(#edge)">
        <rect width="660" height="520" fill="#e3effe" />
        <g stroke="#fff" strokeWidth="32">
          {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
            <path
              key={i}
              d={`M0 ${85 + i * 115}l660 330M0 ${415 + i * 115}l660 -330`}
            />
          ))}
        </g>
        {[
          [70, 103],
          [205, 95],
          [290, 132],
          [378, 86],
          [545, 340],
          [475, 385],
          [103, 339],
          [182, 389],
          [327, 472],
        ].map(([x, y], i) => (
          <Building key={x} x={x} y={y} w={68} h={50 + (i % 3) * 22} />
        ))}
      </g>
      <path
        d="M139 237L90 262Q80 268 94 274L307 381Q328 391 348 381L591 260Q604 253 589 246L537 220"
        fill="none"
        stroke="#1575ff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="8 11"
      />
      <Tree x={249} y={203} />
      <Tree x={286} y={222} s={0.8} />
      <Building x={80} y={198} w={120} d={80} h={72} shop />
      <Building x={388} y={193} w={120} d={80} h={94} heart />
      {[
        [65, 224, 1],
        [223, 264, 0.7],
        [243, 254, 1],
        [378, 226, 0.8],
        [402, 242, 1.2],
        [602, 210, 1],
        [523, 336, 1],
        [500, 346, 0.7],
        [215, 390, 1],
        [358, 154, 0.7],
        [330, 165, 0.95],
      ].map(([x, y, s]) => (
        <Tree key={x} x={x} y={y} s={s} />
      ))}
      <g
        className="landmark"
        transform="translate(280 335)"
        strokeLinejoin="round"
      >
        <ellipse cx="59" cy="18" rx="70" ry="23" fill="#84afe0" opacity=".35" />
        <path d="M0 0v-49l42 -21 57 29 23 26v20L42 42Z" fill="#0a49c8" />
        <path d="M0 0v-49l57 29v49Z" fill="#2579ff" />
        <path d="M0 -49l42 -21 57 29 -42 21Z" fill="#579cff" />
        <path d="M57 29v-39l41 -21 26 24v15l-42 21Z" fill="#2269df" />
        <path d="M60 -8l38 -19 19 19 -38 19Z" fill="#193a69" />
        <path d="M82 12l42 -21v15L82 28Z" fill="#f6fbff" />
        <path d="M87 15l10 -5m13 -6 9 -4" stroke="#ffa337" strokeWidth="5" />
        {[13, 62].map((x) => (
          <g key={x} transform={`translate(${x} ${x / 2}) skewY(26)`}>
            <circle r="11" fill="#142e54" />
            <circle r="5" fill="#c8ddff" />
          </g>
        ))}
        <path
          transform="translate(16 -41) skewY(26)"
          d="M0 19h16a5 5 0 0 0 0-10H6a5 5 0 0 1 0-10h16"
          fill="none"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      {[
        [175, 71, "Restaurant", Store],
        [482, 45, "Charity", HeartHandshake],
        [336, 436, "Courier", Truck],
      ].map(([x, y, t, Icon]: any) => (
        <g key={t} transform={`translate(${x} ${y})`}>
          <path
            d={t === "Courier" ? "M0 -19v-24" : "M0 19v24"}
            stroke="#237aff"
            strokeDasharray="3 3"
            strokeWidth="2"
          />
          <circle
            cy={t === "Courier" ? -43 : 43}
            r="5"
            fill="#237aff"
            stroke="white"
            strokeWidth="2"
          />
          <rect
            x={t === "Restaurant" ? -73 : -58}
            y="-21"
            width={t === "Restaurant" ? 146 : 116}
            height="42"
            rx="21"
            filter="url(#lift)"
            fill="white"
          />
          <Icon
            x={t === "Restaurant" ? -56 : -42}
            y="-10"
            size={20}
            color="#126cff"
          />
          <text
            x={t === "Restaurant" ? -28 : -14}
            y="5"
            fontSize="15"
            fontWeight="650"
            fill="#152c4c"
          >
            {t}
          </text>
        </g>
      ))}
    </svg>
  );
}
