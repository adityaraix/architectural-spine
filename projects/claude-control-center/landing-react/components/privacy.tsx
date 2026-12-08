import { CheckIcon, ClockIcon, LockIcon, NetIcon } from './icons';

const ITEMS = [
  { icon: <LockIcon />, title: 'Never reads your conversations', text: 'It sees the project folder name, never what you or Claude wrote.' },
  { icon: <NetIcon />, title: 'Not on the internet', text: 'Reachable only from this computer and your own Tailscale devices.' },
  { icon: <ClockIcon />, title: 'No answer means no action', text: 'Unanswered requests expire, and Claude asks in the terminal as usual.' },
  { icon: <CheckIcon />, title: 'You turn it on', text: 'Hooks are opt-in, and your Claude settings are backed up first.' },
];

export function Privacy() {
  return (
    <section className="sec" id="privacy" aria-labelledby="privacy-title">
      <div className="wrap">
        <div className="sec-head">
          <span className="eyebrow">Private by design</span>
          <h2 id="privacy-title">It runs on your computer. It stays on your computer.</h2>
        </div>
        <ul className="priv">
          {ITEMS.map((i) => (
            <li key={i.title}>
              {i.icon}
              <span>
                <b>{i.title}</b>
                {i.text}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
