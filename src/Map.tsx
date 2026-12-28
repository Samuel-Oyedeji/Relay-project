import { result, type Checks } from "./Exchange";
import React, { useState } from "react";
import {
  Plus,
  Minus,
  LocateFixed,
  Store,
  HouseHeart,
  Truck,
  MapPin,
} from "lucide-react";
import { names } from "../packages/relaykit/index";
const pts = [
  [25, 52],
  [47, 24],
  [70, 50],
  [76, 16],
  [49, 71],
];
const markers = [Store, HouseHeart, HouseHeart, HouseHeart, Truck];
const roads = [
  "M-5 66 L221 159 L349 117 L493 -10",
  "M-10 401 L120 326 L226 314 L457 230 L540 174 L800 149",
  "M45 -10 L114 160 L120 326 L165 510",
  "M-12 218 L172 222 L367 194 L539 174 L610 62 L617 -20",
  "M72 497 L349 351 L458 320 L710 308 L861 346",
  "M233 -10 L275 109 L312 244 L349 351 L392 550",
  "M329 -12 L349 117 L430 225 L487 306 L528 390 L540 500",
  "M-20 304 L84 263 L203 263 L397 250 L680 265",
  "M-10 142 L97 132 L221 159 L275 109 L349 117 L535 80 L616 66",
  "M256 520 L329 415 L410 369 L552 329 L650 288",
  "M545 -10 L535 80 L540 174 L552 329 L529 438",
  "M-10 454 L127 404 L226 314 L221 159 L198 -10",
];
export function Map({
  plan,
  checks,
  offers,
  show,
}: {
  plan: any;
  checks: Checks;
  offers: any[];
  show: any;
}) {
  const [zoom, set] = useState(1);
  const live = Object.values(checks).some((c) => c.phase === "asking");
  const stops = plan?.stops || [];
  const point = (id: number) => [pts[id][0] * 8, pts[id][1] * 5];
  const line = (a: number, b: number) => {
    const [x, y] = point(a),
      [u, v] = point(b);
    const mx = (x + u) / 2,
      my = (y + v) / 2;
    return `M${x} ${y} L${mx - 16} ${y + (my - y) * 0.32} Q${mx} ${y + (my - y) * 0.45} ${mx + 3} ${my} T${mx + 24} ${v + (my - v) * 0.26} L${u} ${v}`;
  };
  const [offset, move] = useState([0, 0]);
  const start = React.useRef<number[] | null>(null);
  return (
    <div
      className="map"
      style={{ touchAction: zoom > 1 ? "none" : "pan-y" }}
      onPointerDown={(e) => {
        if (zoom <= 1 || (e.target as Element).closest("button")) return;
        start.current = [e.clientX - offset[0], e.clientY - offset[1]];
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!start.current) return;
        const clamp = (v: number, size: number) =>
          Math.min(
            (size * (zoom - 1)) / 2,
            Math.max((-size * (zoom - 1)) / 2, v),
          );
        move([
          clamp(e.clientX - start.current[0], e.currentTarget.clientWidth),
          clamp(e.clientY - start.current[1], e.currentTarget.clientHeight),
        ]);
      }}
      onLostPointerCapture={() => (start.current = null)}
    >
      <div
        className="geo"
        style={{
          transform:
            "translate(" +
            offset[0] +
            "px," +
            offset[1] +
            "px) scale(" +
            zoom +
            ")",
          transformOrigin: "center",
        }}
      >
        <svg
          viewBox="0 0 800 500"
          preserveAspectRatio="none"
          width="100%"
          height="100%"
        >
          <defs>
            {[22, -18, 4, -34].map((r, i) => (
              <pattern
                key={i}
                id={"grid" + i}
                width={70 + i * 5}
                height="64"
                patternTransform={"rotate(" + r + ")"}
                patternUnits="userSpaceOnUse"
              >
                <rect width="120" height="80" fill="#eef0f2" />
                <path
                  d="M0 0H120M0 0V80M0 34 H110M43 0V34M66 34V80M20 34V80M0 54H65"
                  fill="none"
                  stroke="#fbfcfd"
                  strokeWidth="4"
                />
                <path d="M0 0H120M0 0V80" stroke="white" strokeWidth="7" />
              </pattern>
            ))}
          </defs>
          <rect x="-1100" width="1900" height="500" fill="url(#grid1)" />
          <path d="M0 0H235L288 218L0 329Z" fill="url(#grid0)" />
          <path
            d="M-10 401 L120 326 L226 314 L457 230 L540 174 L800 149 V500 H0Z"
            fill="url(#grid2)"
          />
          <path d="M350 350L550 310L731 300V520H390Z" fill="url(#grid3)" />
          <path
            fill="#c1e7c8"
            d="M2 76l47 17 8 18-54 21ZM390 0h96l-63 47-18-8zM451 90l68-9 4 66-38 5-32-32ZM63 353l50-19 6 39-50 14zM244 355l63-32 13 34-66 30ZM395 415l90-36 27 51-79 48-32-13ZM152 182l32 8 4 26-50-2zM596 200l61-15-18 56-45-2zM13 245l49 5-6 24-43 8z"
          />
          <path
            d="M675 -40Q649 20 691 53T680 131Q650 150 686 190L655 254L676 295Q635 342 584 349L556 410L477 459L470 500H820V-40Z"
            fill="#ace0f9"
          />
          <path
            d="M-10 445 Q104 431 182 461T332 455T499 472"
            fill="none"
            stroke="#ace0f9"
            strokeWidth="10"
          />
          {roads.map((d, i) => (
            <g key={i}>
              <path
                d={d}
                stroke="#dfe4e9"
                strokeWidth={i % 3 === 0 ? 13 : 9}
                fill="none"
              />
              <path
                d={d}
                stroke="#ffffff"
                strokeWidth={i % 3 === 0 ? 10 : 7}
                fill="none"
              />
            </g>
          ))}
          <path
            d="M-10 390L98 324L199 294L300 255L445 185L530 154L628 70"
            stroke="#c3c3b8"
            strokeWidth="3"
            fill="none"
            strokeDasharray="7 3"
          />
          <g fontSize="13" fontWeight="600" letterSpacing="3" fill="#788492">
            <text x="75" y="170">
              YABA
            </text>
            <text x="403" y="249">
              SABO
            </text>
            <text x="512" y="45">
              AKOKA
            </text>
            <text x="157" y="451">
              ALAGOMEJI
            </text>
          </g>
          <g fill="#818c98" fontSize="11">
            <text transform="translate(57 97) rotate(22)">
              Herbert Macaulay Way
            </text>
            <text transform="translate(166 295) rotate(-21)">
              Commercial Ave
            </text>
            <text transform="translate(335 295) rotate(71)">Hughes Ave</text>
            <text transform="translate(404 119) rotate(-11)">
              University Rd
            </text>
          </g>
          <text
            fill="#3789c6"
            fontStyle="italic"
            fontSize="18"
            transform="translate(632 399) rotate(-47)"
          >
            Lagos Lagoon
          </text>
          {live
            ? Object.keys(checks)
                .map(Number)
                .map((i) => {
                  const [x, y] = point(i);
                  return (
                    <path
                      key={i}
                      className="signal"
                      data-phase={checks[i].phase}
                      d={`M200 260 Q${(x + 200) / 2} ${Math.min(y, 260) - 60} ${x} ${y}`}
                      fill="none"
                      vectorEffect="non-scaling-stroke"
                      strokeLinecap="round"
                    />
                  );
                })
            : (stops.length ? stops.map((s: any) => s.id) : [1, 2]).map(
                (id: number, i: number) => (
                  <path
                    key={id}
                    d={line(stops[i - 1]?.id || 0, id)}
                    stroke={stops.length ? "#007aff" : "#4389eb"}
                    vectorEffect="non-scaling-stroke"
                    strokeWidth={stops.length ? 6 : 4}
                    strokeLinecap="round"
                    strokeDasharray={plan?.run ? "" : "4 9"}
                    fill="none"
                  />
                ),
              )}
        </svg>
        {pts.map(([x, y], i) => {
          const Icon = markers[i],
            stop = stops.find((s: any) => s.id === i),
            offer = offers.find((o) => o.id === i);
          if (i === 3 && !offer && !(live && checks[i])) return null;
          return (
            <button
              key={i}
              data-phase={live ? checks[i]?.phase : undefined}
              className={"marker m" + i}
              style={{ left: x + "%", top: y + "%", scale: 1 / zoom }}
              onClick={() => {
                show(i);
              }}
            >
              <span>
                <Icon size={19} />
              </span>
              <b>
                {names[i]}
                {live
                  ? checks[i] && <em>{result(checks[i])}</em>
                  : stop && <em>{stop.n}</em>}
              </b>
            </button>
          );
        })}
      </div>
      <div className="maptag">
        <MapPin size={15} /> Yaba, Lagos
      </div>
      <div className="zoom">
        <button
          aria-label="Zoom in"
          onClick={() => set(Math.min(1.6, zoom + 0.2))}
        >
          <Plus />
        </button>
        <button
          aria-label="Zoom out"
          onClick={() => {
            move([0, 0]);
            set(Math.max(1, zoom - 0.2));
          }}
        >
          <Minus />
        </button>
        <button
          aria-label="Center map"
          onClick={() => {
            set(1);
            move([0, 0]);
          }}
        >
          <LocateFixed />
        </button>
      </div>
      <small className="credit">Illustrative map</small>
    </div>
  );
}
