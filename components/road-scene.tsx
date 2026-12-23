import { useId } from "react"

// The portrait and dashboard crop share a horizon and use different road perspectives.
export function RoadScene({ compact = false, className }: { compact?: boolean; className?: string }) {
  const prefix = useId().replaceAll(":", "")
  const id = (name: string) => prefix + name
  const fill = (name: string) => "url(#" + id(name) + ")"
  const pine = (x: number, y: number, height: number, color: string) => (
    <use key={x} href={"#" + id("tree")} transform={`translate(${x} ${y}) scale(${height / 100})`} fill={color} />
  )

  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox={compact ? "0 210 900 384" : "0 0 900 1060"}
      preserveAspectRatio={compact ? "xMidYMax slice" : "xMidYMid slice"}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={id("sky")} x2="0" y2="1">
          <stop stopColor="#61b8ad" />
          <stop offset=".55" stopColor="#b5dfc6" />
          <stop offset="1" stopColor="#ffe8ac" />
        </linearGradient>
        <linearGradient id={id("grass")} x2=".9" y2=".5">
          <stop stopColor="#187263" />
          <stop offset=".72" stopColor="#95bd78" />
          <stop offset="1" stopColor="#e2cf78" />
        </linearGradient>
        <linearGradient id={id("tarmac")} x2="0" y2="1">
          <stop stopColor="#538580" />
          <stop offset=".34" stopColor="#254f4d" />
          <stop offset="1" stopColor="#102f33" />
        </linearGradient>
        <linearGradient id={id("sun")} x2="0" y2="1">
          <stop stopColor="#fffbcd" />
          <stop offset="1" stopColor="#ffcb63" />
        </linearGradient>
        <g id={id("tree")}>
          <path d="M-2 0v-14l-17 3 7-11-12 3 15-19-9 3 10-13-5 1 9-20-5 2L0-100l9 34-4-1 9 21-6-2 12 16-9-4 13 19-13-4 7 10-16-3V0Z" />
          <path d="M0-100 9-66l-4-1 9 21-6-2 12 16-9-4 13 19-13-4 7 10L1-18Z" fill="#092d2c" opacity=".23" />
        </g>
        <g id={id("birds")} fill="none" stroke="#174e4a" strokeLinecap="round" strokeWidth="3">
          <path d="M0 0q16-2 23 9 4-14 22-17M-54 41q12-2 18 7 5-11 17-13M50 35q9-2 14 5 2-8 12-10" />
        </g>
        <g id={id("car")}>
          <ellipse cx="1" cy="-3" rx="90" ry="11" fill="#0c2828" opacity=".65" />
          <rect x="-69" y="-39" width="23" height="40" rx="6" fill="#122829" />
          <rect x="46" y="-39" width="23" height="40" rx="6" fill="#122829" />
          <path d="M-63-52h-15q-8-11 1-11h10l6 6h122l6-6h10q9 0 1 11Z" fill="#173737" />
          <path d="M-71-19v-25q0-10 10-16l10-26q2-7 11-8q40-4 80 0 9 1 12 9l10 26q9 7 9 15v25Z" fill="#ffc14e" />
          <path d="M-54-59l9-24q1-5 7-5 38-3 76 0 6 0 7 5l9 24Z" fill="#183d40" stroke="#fff0ae" strokeWidth="2" />
          <path d="M-50-61l8-22q0-3 8-3h46L-8-61Zm50 0 21-25h6L8-61Z" fill="#34625e" />
          <path d="M-63-58q63 5 126 0l5 8H-68Z" fill="#ffe188" />
          <path d="M-71-43H71v25H-71z" fill="#e88632" />
          <path d="M-71-44h34v14h-33Zm142 0H37v14h33Z" fill="#b53e29" />
          <path d="M-65-41h21v4h-21zm109 0h21v4H44z" fill="#ffae5b" />
          <rect x="-19" y="-37" width="38" height="12" rx="2" fill="#ffe18c" />
          <path d="M-72-22H72v8q-72 6-144 0Z" fill="#172e2f" />
          <path d="M-68-20H68" stroke="#b8c3a4" strokeWidth="3" />
          <circle cy="-46" r="4" fill="#fff3c4" />
        </g>
      </defs>

      <path fill={fill("sky")} d="M0 0h900v430H0z" />
      <circle cx="592" cy={compact ? 333 : 285} r={compact ? 88 : 127} fill={fill("sun")} />
      <g fill="#fff5cd" opacity=".8">
        <path d="M73 276q22-17 49-12 28-40 80-27 67-51 128 15 38-1 60 16l82 9Z" />
        <path d="M617 308q62-16 84-14 24-30 56-22 18-22 58-13 38-37 85-25v74z" />
        {!compact && <path d="M0 148q77 2 110-24 47-8 68 11l149 14H0Z" />}
      </g>
      <use href={"#" + id("birds")} transform={compact ? "translate(449 277) scale(.72)" : "translate(411 184)"} />

      <path d="M0 323 90 269l95 59 66-22 96 57 102-49 70 34 50-15 114 50 82-34 69 7 66-30v134H0Z" fill="#91b69b" />
      <path
        d="m0 355 96-44 47 7 85-46 72 50 22 1 50 32 38 4 75 43 57-20 35-5 80-42 29-2 78-45 32 22 46 11 58 39v93H0Z"
        fill="#578e80"
      />
      <path
        d="m764 288-26 39-10-2-34 34-61 21 23-20-79 17 80-42 29-2Zm-536-16 72 50 22 1 50 32 38 4 75 43-124-22-69-35-41-44Z"
        fill="#77a994"
      />
      <path
        d="m0 301 53-13 82 56 70 2 61 32 80-4 61 19 92 11 63-5 65 10 86-17 101-49 86-16v131H0Z"
        fill="#387a70"
      />
      <path d="M0 359q84-5 224 36t256 16q73-7 156 2t264-45v115H0Z" fill="#9bbc85" />
      <path d="M328 426q119-11 162-12l123-3-4 10 183 2-82 18-96 10-233-5Z" fill="#f5d98e" />
      <path d="M0 384c130-18 284 18 382 41s265 20 518-25v189H0Z" fill={fill("grass")} />
      <path d="M900 390c-142-6-168 19-273 43-35 8-97 10-122 13q155 12 395-44Z" fill="#699d70" />
      <path d="M900 416c-155 3-243 32-318 32-152 2-189-39-386-34l-52 120h756Z" fill="#b0c66e" />
      <path d="M0 335q124 101 329 105t306 27l265-22v615H0Z" fill="#579666" />
      <path d="M0 376q237 72 457 103t443-42v623H0Z" fill="#2d805f" />
      <path d="M900 432c-54 25-148 29-233 58-96 33-200 12-310 23L0 710v350h900Z" fill="#88ae5e" />
      <path d="M900 449c-120 61-383 53-527 123q341-39 527-114Z" fill="#acc365" />
      {[245, 332, 357, 370, 386, 399, 739, 762, 788, 808, 847, 861].map((x, i) =>
        pine(x, x > 600 ? 443 : 451, [90, 64, 51, 71, 42, 28, 38, 69, 42, 79, 95, 71][i], "#2b7161"),
      )}
      <path
        d="M900 423q-112-13-242 37l135-21-44 13 151 5Zm-900 12q253-75 457 33l-165-31 97 36L0 471Z"
        fill="#256b59"
      />
      <path d="M0 446q120-15 233 19t201 49L0 675Z" fill="#22604e" />

      {/* Sweep the road from the mountain pass into the foreground. */}
      <path
        d="M539 413c-124 14 134 26 45 48-62 16-222 26-155 65 96 56 102 69-49 116C74 737 456 864 425 1060h460C845 851 159 780 535 680c259-69 40-132-42-165-63-25 96-35 126-54 37-25-182-33-70-48Z"
        fill="#fce6ac"
      />
      <path
        d="M541 413c-127 15 145 26 48 48-61 14-212 28-154 62 101 57 112 76-39 123C104 737 477 869 452 1060h400C811 857 145 782 520 678c253-70 54-122-35-162-55-25 92-33 129-55 41-25-178-33-67-48Z"
        fill={fill("tarmac")}
      />
      <g fill="none" stroke="#ffebbd">
        <path
          d="M544 413C425 428 670 437 601 461C552 479 404 490 460 520"
          strokeWidth="1.8"
          strokeDasharray="9 13"
        />
        <path d="M460 520C555 568 660 604 458 662" strokeWidth="3.5" strokeDasharray="16 22" />
        <path
          d="M458 662C124.5 759.5 644 863 652 1060"
          strokeWidth="7"
          strokeDasharray="38 42"
          strokeDashoffset="-15"
        />
      </g>
      <path d="M0 490q344-56 496 87L0 740Zm900-23q-115 5-276 67l73 9 203-39Z" fill="#48945e" />
      <path d="M900 466Q727 514 656 576q89 37-38 98l282-59Zm-900 3q302-12 437 94L0 667Z" fill="#1b6451" />
      {pine(232, 503, 168, "#16544a")}
      {pine(277, 507, 129, "#176554")}
      {pine(318, 516, 86, "#195d4c")}
      {pine(344, 513, 62, "#195d4c")}
      {pine(711, 504, 102, "#195d4c")}
      {pine(754, 508, 151, "#165849")}
      {pine(826, 509, 223, "#0e4d42")}
      <path d="M0 418q151 97 270 73t169 76Q294 522 0 611Zm900 32q-146 8-260 101 116-50 260-45Z" fill="#134c40" />
      <path d="M900 488Q731 520 642 570l107-28-50 25 201-26Zm-900-14q126-30 336 86L0 680Z" fill="#0d403a" />
      {pine(881, 512, 275, "#0c4039")}
      {pine(131, 537, 332, "#0d403a")}
      {pine(191, 521, 207, "#104b40")}
      <path
        d="M900 543Q773 575 707 621l64-18-155 81 284-34V543Zm-900-61q167 102 402 85l-102 22 90 7L0 768Z"
        fill="#123f38"
      />
      {compact ? (
        <use href={"#" + id("car")} transform="translate(538 572) rotate(-3) scale(.58)" />
      ) : (
        <>
          <path
            d="M900 585c-151 100-321 80-427 153q162 103 427 180ZM0 609q219 3 434-31-277 64-434 171Z"
            fill="#6ca361"
          />
          <path d="M900 655Q757 746 552 750q202 51 348 154ZM0 725q154-72 322-80-123 67-116 115Z" fill="#26634e" />
          {pine(21, 801, 645, "#0b3a34")}
          {pine(147, 824, 349, "#124938")}
          {pine(214, 865, 279, "#17563e")}
          {pine(702, 748, 180, "#185443")}
          {pine(773, 756, 316, "#0d453a")}
          {pine(896, 769, 441, "#0a3834")}
          <path
            d="M0 635q182 174 277 195l-62-11 174 107L0 970Zm900 4q-73 91-253 123 125 25 253 111Z"
            fill="#0f4338"
          />
          <path d="M0 790q160 12 413 199l-105-43 78 70-165-76 120 104-99-25 38 41H0Z" fill="#0a352f" />
          <path d="M0 886q89 4 245 122l-110-42 84 86-83-22 43 30H0Z" fill="#1b5840" />
          <path d="M900 694q-49 22-180 65l180 66Z" fill="#0b332f" />
          <use href={"#" + id("car")} transform="translate(439 838) rotate(-3) scale(1.24)" />
        </>
      )}
    </svg>
  )
}
