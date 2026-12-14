export function Astrolabe({ hour }: { hour: number }) {
  return <svg className="imperial-dial" aria-hidden="true" viewBox="-50 -50 100 100" fill="none" stroke="#d4a557">
    <circle r="49" fill="#09172e" strokeWidth="2"/>
    <circle r="32"/><circle r="21"/>
    {Array.from({length:48},(_,j)=><path key={j} transform={`rotate(${j*7.5})`} d={`M0 -46V-${j%6?j%2?43:40:34}`} strokeWidth={j%6?1:3}/>)}
    <path transform={`rotate(${hour*15})`} d="M0 -47L8 -22L0 -26L-8 -22Z" fill="#fff1ad"/>
    {hour<6||hour>=18?<path d="M6 -15A16 16 0 1 0 16 6A15 15 0 0 1 6 -15" fill="#d6efff"/>:<circle r="14" fill="#ffcf60" stroke="#fff5b2" strokeWidth="3"/>}
  </svg>
}
