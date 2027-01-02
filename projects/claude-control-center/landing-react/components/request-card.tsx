'use client';

import { useSim, type Device, type Request } from '@/lib/sim';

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
