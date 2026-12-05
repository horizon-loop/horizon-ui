import { SiteChrome } from "../shared/Chrome";

/** /privacy/: what the site measures (PostHog, cookieless, EU) and who to ask. Keep in step with horizonloop.com/privacy/. */
export function Privacy() {
  return (
    <SiteChrome page="privacy">
      {() => (
        <main className="legal">
          <p className="legal-eyebrow">Privacy</p>
          <h1 className="display">What we measure, and nothing else.</h1>
          <p className="lede">
            horizonui.dev counts visits so we can tell which docs and components help. It sets no cookies, keeps no IP addresses
            and stores nothing in your browser to track you; only a light or dark theme you pick stays there, to show it next time.
          </p>
          <p className="legal-date">Updated 5 December 2026</p>

          <h2>Who we are</h2>
          <p>
            HorizonLoop builds HorizonUI and runs this site. Questions, or a request about your data:{" "}
            <a href="mailto:hello@horizonloop.com">hello@horizonloop.com</a>.
          </p>

          <h2>What we collect</h2>
          <ul>
            <li>The pages you view and the links and buttons you click.</li>
            <li>How fast pages load (web vitals).</li>
            <li>
              Your browser, operating system, screen size, the site that sent you, and your approximate country and city,
              worked out from your IP address. The address itself is discarded.
            </li>
          </ul>
          <p>
            To count unique visitors without a cookie, the analytics server hashes your IP address and browser with a salt
            that changes every day. We can't follow you from one day to the next, and nothing ties a visit to your name. We
            don't record sessions or what you type, in the docs search or anywhere else.
          </p>

          <h2>Why</h2>
          <p>
            To learn which pages and components people find useful, and to fix pages that are slow or broken. This is our
            legitimate interest (GDPR Article 6(1)(f)). We don't sell the data, advertise with it or combine it with other
            sources.
          </p>

          <h2>Who processes it</h2>
          <ul>
            <li><b>PostHog</b> runs the analytics in its EU cloud (Frankfurt), as our data processor.</li>
            <li><b>GitHub Pages</b> serves the site. Like any web server, it sees your IP address to deliver the pages.</li>
          </ul>

          <h2>How long</h2>
          <p>Analytics events are kept for up to a year, then deleted.</p>

          <h2>Your rights</h2>
          <p>
            You can ask what we hold about you, and ask us to correct or delete it, or to stop. Since analytics events can't
            be tied to you, there's usually nothing to find; we'll say so. Blocking scripts or using a content blocker turns
            the analytics off. You can also complain to your data protection authority.
          </p>
          <p>
            The HorizonUI package itself collects nothing: <code>@horizonloop/ui</code> sends no telemetry from your apps.
          </p>
        </main>
      )}
    </SiteChrome>
  );
}
