import { socket, type State } from "../socket";

type Props = { state: State; you: string; scores: Record<string, number>; again: string };

export default function Results({ state, you, scores, again }: Props) {
  const ranked = state.players
    .filter(p => p.id in scores)
    .sort((a, b) => scores[b.id] - scores[a.id]);
  const best = ranked.length ? scores[ranked[0].id] : 0;
  const winners = ranked.filter(p => scores[p.id] === best).map(p => p.name);

  return (
    <main>
      <h1>{best <= 0 ? "No winner this time"
        : winners.length > 1 ? `${winners.join(" & ")} tie` : `${winners[0]} wins!`}</h1>
      <ol className="scores">
        {ranked.map(p => (
          <li key={p.id} className={best > 0 && scores[p.id] === best ? "winner" : ""}>
            <span>{p.name}</span><span>{scores[p.id]}</span>
          </li>
        ))}
      </ol>
      {you === state.hostId ? <>
        <button onClick={() => socket.emit(again)}>Play again</button>
        <button onClick={() => socket.emit("lobby")}>Back to games</button>
      </> : <p>Waiting for the host</p>}
    </main>
  );
}