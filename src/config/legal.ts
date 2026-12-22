import { AUTHOR } from "@/config/author";

/**
 * Single source of truth for the publisher identity and the review date shown
 * on every legal page. One date means the policies can never disagree.
 *
 * Empty strings are omitted from the rendered page rather than printed as
 * placeholders, so a missing value weakens the page but never ships "[TODO]"
 * to a reader. Fill them before the next publish.
 */
export const LEGAL = {
  updatedIso: "2026-12-03",
  updatedLabel: "December 3, 2026",

  // Publisher confirmation needed for AdSense compliance.
  // If Ridhyansh Tech Infra Private Limited owns the domain and receives
  // the AdSense revenue it is the legal publisher and must be named here;
  // Confirmed individual/author legal name is Sandeep Dixit (AdSense account
  // holder). If the operating company is the legal publisher, this is correct
  // and the footer credit should say "technology services provided by".
  operatorName: "Ridhyansh Tech Infra Private Limited",
  // Street address through state only: the policy pages append ", India"
  // themselves, so repeating the country here renders "India, India".
  operatorAddress: "50, chota bangarda, near Shri Shrividhya Dham, Rukmani Nagar, Indore, Madhya Pradesh 452005",
  city: "Indore",
  gstin: "23AAOCR5591E1Z5",

  grievanceOfficer: AUTHOR.name,
  grievanceEmail: "support@toolpilotpro.in",
  supportEmail: "support@toolpilotpro.in",

  hostingProvider: "Self-hosted on Vercel", // who runs the server-side converters
  newsletterProvider: "", // who stores subscriber addresses
} as const;