export function Astrolabe({ hour }: { hour: number }) {
  const phase = hour < 6 || hour >= 21 ? "lua" : hour >= 15 ? "tarde" : "sol";
  return (
    <svg className="imperial-dial" aria-hidden="true" viewBox="-50 -50 100 100">
      <circle r="40" fill="#09152a" />
      <image href="/assets/imperial/astrolabio.webp" x="-50" y="-49" width="100" height="100" />
      <image href={`/assets/imperial/${phase}.webp`} x="-23" y="-23" width="46" height="46" />
      <path transform={`rotate(${hour * 15})`} d="M0 -37L3 -28L0 -24L-3 -28Z" fill="#ffe8a9" />
    </svg>
  );
}
