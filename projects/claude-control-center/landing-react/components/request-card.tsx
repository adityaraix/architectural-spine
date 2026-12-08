'use client';

import { useNow, useSim, WAIT_MS, type Device, type Request } from '@/lib/sim';

export function Countdown({ expiresAt }: { expiresAt: number | null }) {
  const now = useNow();
  const left = expiresAt && now ? Math.max(0, expiresAt - now) : WAIT_MS;
  const secs = Math.ceil(left / 1000);
  return (
    <div className="countdown">
      <div className="meter" aria-hidden="true">
        <span style={{ transform: `scaleX(${left / WAIT_MS})` }} />
      </div>
      <span className="secs" aria-label={`${secs} seconds left`}>
        {secs}s
      </span>
    </div>
  );
}

/** One pending request, with the actions that answer it. Used on the phone and in the dashboard. */
export function RequestCard({ request, device }: { request: Request; device: Device }) {
  const { decide, answer } = useSim();
  const isQuestion = request.kind === 'question';
  return (
    <article className="req" aria-label={`${isQuestion ? 'Question' : 'Permission request'} from ${request.project}`}>
      <header className="req-head">
        <span className="req-kind">{isQuestion ? 'Question' : 'Permission needed'}</span>
        <span className="req-proj">{request.project}</span>
      </header>
      {isQuestion ? <p className="req-q">{request.text}</p> : <code className="req-cmd">{request.text}</code>}
      {request.flags.length > 0 && (
        <div className="flags">
          {request.flags.map((f) => (
            <span key={f} className="flag">
              {f}
            </span>
          ))}
        </div>
      )}
      <Countdown expiresAt={request.expiresAt} />
      {isQuestion ? (
        <div className="req-opts">
          {request.options?.map((o) => (
            <button key={o} type="button" className="btn sm" onClick={() => answer(request.id, o, device)}>
              {o}
            </button>
          ))}
        </div>
      ) : (
        <div className="req-acts">
          <button type="button" className="btn primary sm" onClick={() => decide(request.id, true, device)}>
            Allow
          </button>
          <button type="button" className="btn sm" onClick={() => decide(request.id, false, device)}>
            Deny
          </button>
        </div>
      )}
    </article>
  );
}
