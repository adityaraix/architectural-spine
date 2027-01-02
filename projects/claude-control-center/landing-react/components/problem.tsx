// Read from each product's own page on 2 January 2027.
const OTHERS = [
  {
    name: 'Claude Remote Control',
    url: 'https://code.claude.com/docs/en/remote-control',
    good: "Anthropic's own feature. Continue a session from a phone, tablet or browser, approve requests and get notifications.",
    price: 'Included with paid Claude plans (Pro is $20 a month, or $17 paid yearly). Does not work with API keys. Session text is stored on Anthropic servers.',
    pick: 'You have a paid Claude plan. It is the better choice for most people.',
  },
  {
    name: 'CloudCLI UI',
    url: 'https://github.com/siteboon/claudecodeui',
    good: 'Free, open-source (anyone can read the code). Finds your sessions, shows the chat, files and code changes, and also works with other AI coding tools.',
    price: 'Free if you run it yourself. Their hosted version starts at €7 a month.',
    pick: 'You want the full chat and files in a browser.',
  },
  {
    name: 'Happy',
    url: 'https://github.com/slopus/happy',
    good: 'Free, open-source apps for iPhone and Android with encrypted syncing, for several AI coding tools.',
    price: 'Code is free to use (MIT licence). App prices are not stated on its page.',
    pick: 'You want a real phone app.',
  },
];

export function Problem() {
  return (
    <section className="sec aub" id="compare" aria-labelledby="compare-title">
      <div className="wrap">
        <div className="sec-head">
          <span className="eyebrow">Compare</span>
          <h2 id="compare-title">Already using something else?</h2>
          <p className="lead">The products below are more finished. Control Center is a small tool I built for my own computer.</p>
        </div>
        <table className="compare">
          <thead>
            <tr>
              <th scope="col">Tool</th>
              <th scope="col">What it does well</th>
              <th scope="col">Price and limits</th>
              <th scope="col">Choose it if</th>
            </tr>
          </thead>
          <tbody>
            {OTHERS.map((o) => (
              <tr key={o.name}>
                <th scope="row">
                  <a href={o.url} target="_blank" rel="noreferrer">
                    {o.name}
                  </a>
                </th>
                <td data-label="Does well">{o.good}</td>
                <td data-label="Price and limits">{o.price}</td>
                <td data-label="Choose it if">{o.pick}</td>
              </tr>
            ))}
            <tr className="ours">
              <th scope="row">Control Center</th>
              <td data-label="Does well">Different: a small dashboard on your own computer that your phone reaches directly. No extra online service in between.</td>
              <td data-label="Price and limits">Not sold. Linux only. No push notifications. Claude Code still needs its own plan or key.</td>
              <td data-label="Choose it if">You use Linux and want a simple approve-or-deny screen you can read and change.</td>
            </tr>
          </tbody>
        </table>
        <p className="checked">Checked on 2 January 2027 on the linked pages. These can change.</p>
      </div>
    </section>
  );
}
