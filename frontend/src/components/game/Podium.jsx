/** Podio de los tres primeros lugares (orden visual 2-1-3). */
export default function Podium({ participants }) {
  const top = participants.slice(0, 3);
  if (top.length === 0) return null;
  const order = [top[1], top[0], top[2]];
  const cls = ['p2', 'p1', 'p3'];
  return (
    <div className="aq-podium" aria-label="Podio">
      {order.map((p, i) => p && (
        <div className={`aq-podium-col ${cls[i]}`} key={p.participantId}>
          <div className="who">{p.nickname}</div>
          <div className="score">{p.score.toLocaleString('es')} pts</div>
          <div className="bar">{p.rank}</div>
        </div>
      ))}
    </div>
  );
}
