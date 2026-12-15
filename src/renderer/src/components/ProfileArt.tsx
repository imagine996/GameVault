// A single inline landscape, with no image request or animation loop.
export function ProfileArt() {
  return (
    <svg className="pc-land" viewBox="0 0 1000 214" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="pc-sky" x2="0" y2="1">
          <stop stopColor="#302b30" />
          <stop offset=".64" stopColor="#ac7044" />
          <stop offset="1" stopColor="#f4bb69" />
        </linearGradient>
        <linearGradient id="pc-veil">
          <stop stopColor="#171717" />
          <stop offset=".38" stopColor="#191719" stopOpacity=".94" />
          <stop offset=".77" stopColor="#191719" stopOpacity=".04" />
          <stop offset="1" stopColor="#171619" stopOpacity=".37" />
        </linearGradient>
        <radialGradient id="pc-glow">
          <stop stopColor="#ffd691" stopOpacity=".85" />
          <stop offset="1" stopColor="#f5a04a" stopOpacity="0" />
        </radialGradient>
        <path
          id="pc-pine"
          d="M0 0 -4 12 -2 11 -8 22 -4 21 -11 35 -6 33 -14 48 -1 45 -1 55 2 55 2 45 14 48 6 33 11 35 5 21 8 22 2 11 4 12Z"
        />
      </defs>
      <path fill="url(#pc-sky)" d="M0 0H1000V214H0Z" />
      <circle cx="757" cy="94" r="191" fill="url(#pc-glow)" />
      <circle cx="757" cy="94" r="48" fill="#ffe0a1" />
      <g stroke="#fff2cb" fill="none" opacity=".43">
        <circle cx="757" cy="94" r="57" />
        <circle cx="757" cy="94" r="90" strokeDasharray="1 7" />
        <path d="M565 75h158l-106 4m127 18h166l-143 4" />
      </g>
      <path
        fill="#8e644a"
        d="M0 148L485 56 574 103 639 76 667 102 681 99 713 118 756 107 783 119 851 80 891 117 1000 49V214H0Z"
      />
      <path
        fill="#63483c"
        d="M0 89L431 48 519 123 568 88 615 128 646 121 701 150 786 125 825 130 912 74 967 110 1000 89V214H0Z"
      />
      <path
        fill="#3c3030"
        d="M0 142L426 62 536 119 564 112 607 145 634 141 686 170 770 160 825 143 849 147 933 101 1000 115V214H0Z"
      />
      <path
        fill="#241f21"
        d="M0 83L460 95 526 145 588 156 662 186 803 178 887 142 939 137 1000 95V214H0Z"
      />
      <g fill="#1a181b">
        {Array.from({ length: 46 }, (_, i) => {
          const x = 470 + i * 12
          const y = Math.min(207, 205 - Math.abs(729 - x) * 0.24)
          const scale = ((0.3 + ((i * 31) % 19) / 19) * Math.abs(729 - x)) / 225
          return (
            <use
              key={i}
              href="#pc-pine"
              transform={'translate(' + x + ' ' + (y - scale * 45) + ') scale(' + scale + ')'}
            />
          )
        })}
      </g>
      <path fill="#1a181b" d="M0 80L480 137 565 173 629 186 728 203 826 182 912 155 1000 129V214H0Z" />
      <path
        stroke="#523b30"
        strokeWidth="1.6"
        fill="none"
        d="M673 52q5 0 8 4 2-6 8-7m8-11q4 0 6 3 2-4 6-5m-57 28q4 0 5 3 2-4 5-5"
      />
      <path fill="url(#pc-veil)" d="M0 0H1000V214H0Z" />
    </svg>
  )
}
