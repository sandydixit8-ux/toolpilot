import type { Metadata } from "next";
import { SITE_URL } from "@/lib/constants";
import { LEGAL } from "@/config/legal";
import { CookieSettingsButton } from "@/components/ui/cookie-consent";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "Every cookie and storage key ToolPilot uses, who sets it, why, and how long it lasts — plus how to change or withdraw your choice at any time.",
  alternates: { canonical: `${SITE_URL}/cookies` },
};

export default function CookiePolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 prose dark:prose-invert">
      <h1>Cookie Policy</h1>
      <p>
        <em>
          Last updated: <time dateTime={LEGAL.updatedIso}>{LEGAL.updatedLabel}</time>
        </em>
      </p>

      <h2>What cookies are</h2>
      <p>
        A cookie is a small text file a website stores in your browser. Related technologies — local
        storage, pixels, SDK storage — work the same way for our purposes, and this policy covers them
        too.
      </p>

      <h2>Your choice</h2>
      <p>
        On your first visit we show a consent banner with separate choices for analytics, advertising,
        affiliate tracking and marketing. <strong>Before you choose, essential storage is set for your
        theme, login security and the consent message itself.</strong> These are listed in the first
        table below. You can change or withdraw your choice at any time:
      </p>
      <p>
        <CookieSettingsButton className="font-medium text-blue-600 hover:underline dark:text-blue-400">
          Open privacy settings
        </CookieSettingsButton>{" "}
        — available in the footer of every page. Your choice is remembered until you clear your browser
        storage.
      </p>
      <p>
        If you refuse, Google Analytics, Microsoft Clarity, Google AdSense and the Impact affiliate
        script are not loaded at all. Our own page-view and tool-usage counters also wait for the
        analytics purpose, so they do not run before your choice. The tools keep working.
      </p>
      <p>
        We keep an append-only consent log recording the notice version, the purposes you granted or
        refused, the time and the method (banner or consent platform). It uses a pseudonymous identifier
        and does not store your IP address. You can request a copy of your consent history through the
        privacy contact below.
      </p>
      <p>
        For visitors in the European Economic Area, the UK and Switzerland, the message is served by{" "}
        <strong>Google Funding Choices</strong>, a Google-certified consent management platform, because
        advertising to those regions requires one. It records the same choice, and this page describes
        the same cookies either way.
      </p>

      <h2>Storage we set ourselves</h2>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Type</th>
            <th>Purpose</th>
            <th>Lifetime</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>toolpilot-cookie-consent</code>
            </td>
            <td>local storage</td>
            <td>Records your cookie choice so we do not ask again</td>
            <td>Until you clear it</td>
          </tr>
          <tr>
            <td>
              <code>theme</code>
            </td>
            <td>local storage</td>
            <td>Remembers light or dark mode</td>
            <td>Until you clear it</td>
          </tr>
          <tr>
            <td>
              <code>converter-warmed-at</code>
            </td>
            <td>local storage</td>
            <td>Performance warm-up for the document converter (essential)</td>
            <td>10 minutes</td>
          </tr>
          <tr>
            <td>
              <code>FCCDCF</code>, <code>FCNEC</code>
            </td>
            <td>cookies set by Google Funding Choices</td>
            <td>Delivers the consent message and stores the consent-provider state before your choice</td>
            <td>Set by Google; see Google&apos;s notice</td>
          </tr>
          <tr>
            <td>
              <code>__Host-authjs.csrf-token</code>, <code>__Secure-authjs.callback-url</code>
            </td>
            <td>session cookies</td>
            <td>Login security and CSRF protection (essential)</td>
            <td>Session</td>
          </tr>
          <tr>
            <td>
              <code>tp-consent-id</code>
            </td>
            <td>local storage</td>
            <td>Random pseudonymous identifier used only to log consent choices</td>
            <td>Until you clear it</td>
          </tr>
        </tbody>
      </table>

      <h2>Cookies set by Google (analytics)</h2>
      <p>
        After you accept, we measure usage with Google Analytics 4. It records pages viewed, referring
        site, approximate country and device type.
      </p>
      <table>
        <thead>
          <tr>
            <th>Cookie</th>
            <th>Purpose</th>
            <th>Lifetime</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>_ga</code>
            </td>
            <td>Distinguishes browsers for aggregate statistics</td>
            <td>2 years</td>
          </tr>
          <tr>
            <td>
              <code>_ga_&lt;container-id&gt;</code>
            </td>
            <td>Keeps session state for GA4</td>
            <td>2 years</td>
          </tr>
        </tbody>
      </table>

      <h2>Cookies set by Google (advertising)</h2>
      <p>
        We serve ads with Google AdSense. Google and its partners may set cookies to select, deliver and
        measure ads, and to limit how often you see the same ad. These are only set after you accept.
      </p>
      <table>
        <thead>
          <tr>
            <th>Cookie</th>
            <th>Purpose</th>
            <th>Lifetime</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>IDE</code>
            </td>
            <td>DoubleClick: ad delivery, frequency capping, conversion measurement</td>
            <td>13 months</td>
          </tr>
          <tr>
            <td>
              <code>test_cookie</code>
            </td>
            <td>Checks whether your browser accepts cookies</td>
            <td>15 minutes</td>
          </tr>
          <tr>
            <td>
              <code>NID</code>
            </td>
            <td>Remembers preferences such as language and region for Google properties</td>
            <td>6 months</td>
          </tr>
          <tr>
            <td>
              <code>__gads</code>
            </td>
            <td>Measures ad impressions and interactions</td>
            <td>13 months</td>
          </tr>
          <tr>
            <td>
              <code>__gpi</code>
            </td>
            <td>Ad personalisation and frequency capping</td>
            <td>13 months</td>
          </tr>
          <tr>
            <td>
              <code>_gcl_au</code>
            </td>
            <td>Google Ads conversion linker</td>
            <td>90 days</td>
          </tr>
        </tbody>
      </table>

      <h2>Cookies set by Microsoft (session insight)</h2>
      <p>
        Microsoft Clarity records anonymised session replays and heatmaps. Form fields are masked. It is
        only loaded after you accept.
      </p>
      <table>
        <thead>
          <tr>
            <th>Cookie</th>
            <th>Purpose</th>
            <th>Lifetime</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>_clck</code>
            </td>
            <td>Identifies a browser for Microsoft Clarity</td>
            <td>1 year</td>
          </tr>
          <tr>
            <td>
              <code>_clsk</code>
            </td>
            <td>Groups page views into one session replay</td>
            <td>1 day</td>
          </tr>
          <tr>
            <td>
              <code>MUID</code>
            </td>
            <td>Microsoft user identifier</td>
            <td>13 months</td>
          </tr>
        </tbody>
      </table>

      <h2>Third-party cookies we do not control</h2>
      <p>
        We take part in affiliate programmes, and after you accept cookies our affiliate network
        (Impact.com) is loaded so that a merchant can credit a referral if you click through to them.
        Those cookies are set by the merchant or the network, not by us, and are governed by that
        company&apos;s policy. We never pass your files or tool inputs to them.
      </p>

      <h2>Managing cookies yourself</h2>
      <ul>
        <li>
          <strong>Browser settings</strong> — every major browser lets you block or delete cookies;
          blocking local storage will reset your theme preference.
        </li>
        <li>
          <strong>Google Ads Settings</strong> —{" "}
          <a href="https://www.google.com/settings/ads" rel="noopener noreferrer" target="_blank">
            google.com/settings/ads
          </a>
        </li>
        <li>
          <strong>About Ads</strong> —{" "}
          <a href="https://www.aboutads.info/choices/" rel="noopener noreferrer" target="_blank">
            aboutads.info/choices
          </a>
        </li>
        <li>
          <strong>Your Online Choices (EU)</strong> —{" "}
          <a href="https://www.youronlinechoices.eu/" rel="noopener noreferrer" target="_blank">
            youronlinechoices.eu
          </a>
        </li>
        <li>
          <strong>Clarity opt-out</strong> —{" "}
          <a href="https://choice.microsoft.com" rel="noopener noreferrer" target="_blank">
            choice.microsoft.com
          </a>
        </li>
      </ul>

      <h2>Do we sell data?</h2>
      <p>
        No. We do not sell personal information for money. Because personalised advertising may count as
        &quot;sharing&quot; under the CPRA in California, we treat it as such and honour opt-out
        requests through the consent banner.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about cookies: <a href={`mailto:${LEGAL.grievanceEmail}`}>{LEGAL.grievanceEmail}</a>.
      </p>
    </div>
  );
}
