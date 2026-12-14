export function Astrolabe({ hour }: { hour: number }) {
  const night = hour < 6 || hour >= 18;
  return (
    <svg className="imperial-dial" aria-hidden="true" viewBox="-50 -50 100 100">
      <defs>
        <radialGradient id="dial-sky">
          <stop stopColor={night ? "#294976" : "#80512a"} />
          <stop offset="1" stopColor="#060e1e" />
        </radialGradient>
        <linearGradient id="dial-light" x2="1" y2="1">
          <stop stopColor="#fffefa" />
          <stop offset="1" stopColor={night ? "#adcfff" : "#ffbe43"} />
        </linearGradient>
      </defs>
      <circle r="46" fill="url(#dial-sky)" />
      <image href="/assets/imperial/bezel.webp" x="-50" y="-50" width="100" height="100" />
      <circle r="26" stroke="#c6a162" strokeWidth=".55" fill="none" />
      <path transform={`rotate(${hour * 15})`} d="M0 -37L3 -28L0 -24L-3 -28Z" fill="#ffdf90" />
      {night ? <path d="M5 -18A19 19 0 1 0 18 6A17 17 0 0 1 5 -18" fill="url(#dial-light)" /> :
        <g>{Array.from({length:12}, (_,i)=><path key={i} transform={`rotate(${30*i})`} d="M0 -23L1.7 -17H-1.7Z" fill="#ffda82" />)}<circle r="14" fill="url(#dial-light)" /></g>}
    </svg>
  );
}
