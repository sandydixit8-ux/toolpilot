import type { FAQ } from "@/types/tool";

/**
 * Long-form guides for the tools we most want indexed.
 *
 * The catalogue already carries a short description, a five-step "how to use"
 * and a handful of FAQs. That is enough to operate a tool but not enough to
 * rank for the questions people actually type, and it reads like boilerplate
 * to a human reviewer. These guides add the part that cannot be templated:
 * what the tool really does to a file, where the numbers come from, and the
 * mistakes that make people retry.
 *
 * Rendered server-side with `renderBlogContent`, so the same markdown subset
 * as blog posts applies (h2/h3, lists, tables, links, bold). Extra FAQs are
 * merged into FAQSection so the FAQPage schema follows automatically.
 */

export interface ToolGuide {
  markdown: string;
  faqs?: FAQ[];
}

export const TOOL_GUIDES: Record<string, ToolGuide> = {
  "pdf-to-word": {
    markdown: `## What really changes when a PDF becomes a Word file

A PDF stores the position of every letter, line and image on the page. It does not store paragraphs, headings or a reading order. A Word file does. Conversion is therefore a reconstruction, not a translation, and the quality of the result depends almost entirely on how the original PDF was produced.

PDFs exported from Word, Google Docs or LibreOffice carry an invisible text layer plus hints about fonts and spacing. Those convert well: paragraphs come back, bold and italic survive, and simple tables usually rebuild as editable tables. PDFs produced by a scanner or a phone camera carry no text at all, only a photograph of the page. Some converters place that photograph on a Word page, which looks correct but cannot be typed into.

## How to tell which kind of PDF you have

Open the file in any viewer and try to select a sentence with your mouse. If the text highlights cleanly, it has a text layer and will convert into editable words. If the selection snaps around the whole page, or nothing highlights, the file is an image and needs optical character recognition (OCR) before it can become text.

Two more checks are worth doing before you convert:

- Zoom to 200 percent. Fuzzy, pixelated letters mean a low-resolution scan, and OCR will make mistakes on them.
- Look for multi-column layouts, sidebars and footnotes. Converters read left to right across the whole page, so columns often get interleaved into one long paragraph.

## Getting a clean editable file

Convert first, then fix the structure in Word rather than fighting the converter. Apply Heading 1 and Heading 2 styles to the sections the converter flattened, and use Insert > Table > Convert Text to Table when a table arrives as tab-separated lines. Re-type short headings instead of pasting them, because pasted text often carries odd font runs that break later formatting.

If the document is long, split it before converting. A 300-page report gives the converter far more chances to misplace a page, and you will spend longer repairing it than converting five 60-page sections. Use the [PDF splitter](/tools/pdf-splitter) to break it up and the [PDF merger](/tools/pdf-merger) to reassemble the edited parts.

## When conversion is the wrong tool

If you only need to read the document, keep the PDF. If you need to fill in a form, a PDF editor is faster than converting and rebuilding the fields. And if the PDF is a signed contract, converting it can strip the signature and audit trail, so keep the original and edit a copy.`,
    faqs: [
      {
        question: "Why does my converted Word file look different from the PDF?",
        answer:
          "A PDF records exact positions while Word reflows text to fit the page. Margins, line breaks and page counts can shift even when every word is correct. Complex layouts with columns, text boxes or overlapping images are the most likely to move.",
      },
      {
        question: "Can it convert a scanned PDF into editable text?",
        answer:
          "Only if the converter includes OCR. A plain scanned PDF is an image with no text layer, so the output is an image placed on a Word page. Run it through an OCR tool first, then convert the searchable PDF to Word.",
      },
      {
        question: "Will my tables and images survive the conversion?",
        answer:
          "Simple tables with clear grid lines usually rebuild as editable tables, and standalone images are carried across. Tables without borders, nested tables and charts pasted as objects often arrive as plain text or separate images that need manual repair.",
      },
      {
        question: "Is there a file size limit?",
        answer:
          "Very large PDFs are accepted but take longer. If a file is over about 20 MB, compress it first with the PDF compressor; the text layer is unaffected and conversion finishes faster.",
      },
    ],
  },

  "pdf-compressor": {
    markdown: `## Why PDF files get so large

Most of the weight in a PDF is images, not text. A single page scanned at 600 dpi can hold 20 MB of pixels, while the same page typed as text is a few kilobytes. Presentation decks add full-page background images, brochures embed high-resolution photos, and exported reports often keep every image at print resolution even though nobody will ever print them.

A compressor reduces size in three ways: it downsamples images to a lower resolution, recompresses them as JPEG at a chosen quality, and removes duplicate objects, unused fonts and metadata. Text and vector lines are left alone, which is why a well-compressed document still looks sharp on screen.

## Choosing a compression level

There is no single best setting, because the right answer depends on where the file is going.

| Level | What it does | Best for |
| --- | --- | --- |
| Low | Light downsampling, keeps near-print quality | Documents that may be printed or archived |
| Medium | Images around 150 dpi, moderate JPEG quality | Email attachments and most uploads |
| High | Aggressive downsampling and stronger JPEG | Strict size limits and screen-only reading |

Start at medium. If the result is still too big, go to high and check one image-heavy page at 100 percent zoom before you send it. If the text looks grey or the photos look blocky, step back one level.

## Common size limits worth targeting

Gmail allows attachments up to 25 MB, Outlook commonly caps at 20 MB, and many government and university portals reject anything above 5 or 10 MB. WhatsApp accepts large documents but is slow to transfer them on mobile data. Aim for under 5 MB for portals, under 10 MB for email, and under 2 MB when a form only needs to be readable.

## What compression cannot fix

If a scan was made at 150 dpi with heavy JPEG artifacts, there is no quality left to remove and the savings will be small. The same applies to PDFs that were already optimized by another tool: the images are already compressed, so the second pass mostly removes metadata. In that case the real fix is rescanning at a sensible resolution, usually 300 dpi for text.

Compression also does not reduce the number of pages. If a file is large because it is 400 pages long, splitting it or removing pages you do not need will do more than any quality setting. Everything here happens in your browser, so you can test each level on the same file and compare the reported sizes before downloading.`,
    faqs: [
      {
        question: "Which compression level should I choose for an email attachment?",
        answer:
          "Medium is the safe default. It usually brings an image-heavy document well under the 20 to 25 MB limits most email providers enforce, and text stays crisp. Drop to high only if the file is still rejected.",
      },
      {
        question: "Does compressing a PDF make the text blurry?",
        answer:
          "No. Text and vector graphics are not images, so they are not downsampled. Blurriness appears only in photographs and scanned pages, and mainly at the high setting.",
      },
      {
        question: "Why did my PDF barely get smaller?",
        answer:
          "It was probably already compressed, or it contains mostly text and vector art rather than images. Running a second pass on an optimized file removes little more than metadata.",
      },
      {
        question: "Is it safe to compress a signed or legal document?",
        answer:
          "Compression can invalidate a digital signature because it alters the file bytes. Keep the original signed copy and compress a duplicate made for sharing.",
      },
    ],
  },

  "pdf-merger": {
    markdown: `## When merging PDFs is the right move

Merging is for documents that belong together but arrived separately: an invoice plus its receipt, a contract plus appendices, ten scanned pages exported one at a time, or a portfolio assembled from files made in different apps. Sending one file instead of eleven also removes the chance that a recipient opens only the first attachment.

It is not a substitute for editing. Merging does not renumber pages inside the original documents, fix inconsistent margins, or unify fonts. If the result needs to look like one designed document, merge first and then rebuild the layout in a word processor or design tool.

## Order and page setup matter more than people expect

The most common mistake is uploading files in the order the computer listed them rather than the order a reader needs. Drag each file into position before merging: cover page, then body, then appendices, then supporting evidence. If a scanned bundle is upside down, rotate it before you merge rather than after, because rotating pages inside a finished PDF is a separate job.

Mixed page sizes are the second common problem. A4 and US Letter are close enough to read but print with different margins, and a landscape page dropped into a portrait document will appear rotated. Check the page size of each source file if the merged document is going to a printer.

## A workflow that avoids rework

1. Compress the heaviest files first. Merging does not shrink anything, so a 30 MB scan stays 30 MB after it joins the bundle.
2. Remove blank pages and cover sheets you do not need. Fewer pages means a smaller, cleaner file.
3. Merge and check the first and last page of every source document, not just the overall start and end.
4. Rename the result with a date and a person or project name so it can be found later.

Bookmarks, form fields and annotations can be lost when files are combined, because each document may define its own outline and field names. If the PDF has fillable forms, flatten or complete them before merging.

## Privacy and limits

Processing happens in your browser, so the files are never uploaded and there is nothing left on a server afterwards. The practical limit is your device's memory rather than an arbitrary cap: twenty large scanned files can exhaust a phone browser. On mobile, merge in batches of five and combine the results.`,
    faqs: [
      {
        question: "Does merging reduce the quality of the original PDFs?",
        answer:
          "No. The pages are copied as they are, so text, images and fonts keep their original quality. Only metadata and some bookmarks may be dropped.",
      },
      {
        question: "Can I merge PDFs with different page sizes?",
        answer:
          "Yes, but the pages keep their own dimensions, so A4 and Letter pages will not match when printed. Standardize page size in the source files first if the output is for print.",
      },
      {
        question: "Why are my bookmarks missing after merging?",
        answer:
          "Each PDF can carry its own outline, and combining files often keeps only one or none of them. Add bookmarks again in a PDF editor after merging if navigation matters.",
      },
      {
        question: "Is there a limit on how many files I can combine?",
        answer:
          "The tool accepts up to twenty files at once. The real constraint is your device's memory, so very large scanned bundles are easier to merge in smaller batches.",
      },
    ],
  },

  "jpg-to-pdf": {
    markdown: `## Why so many forms ask for a PDF

Portals, visa applications, insurance claims and university submissions usually accept one PDF rather than a folder of images. A PDF fixes the page order, keeps every page the same size, and cannot be reordered by accident when it is forwarded. Converting photos to PDF also makes a scanned set searchable by filename and easy to print in one job.

## Match the resolution to the destination

The image you upload is placed on the page as it is, so the resolution decides whether the print looks sharp.

| Destination | Good pixel width | Why |
| --- | --- | --- |
| On-screen submission | 1000 to 1500 px | Readable and small enough to upload |
| Home or office printing | 2000 to 2500 px | Roughly 200 to 300 dpi on A4 |
| Photo album | 3000 px or more | Keeps detail when printed large |

Do not upscale a small image to hit a number. Enlarging adds pixels but no detail, so a 600 px photo stretched to 3000 px looks softer than the original. If a form demands 300 dpi and your scan is 150 dpi, rescanning is the only real fix.

## Page size, orientation and margins

A phone photo is rarely the same shape as A4 or Letter, so the converter either fits the image inside the page with white margins or stretches it to fill. Fitting is almost always better: stretching distorts faces, documents and signatures. Set the orientation to match the majority of your images, and rotate any landscape photo before converting so it does not appear sideways.

For documents, leave a small white margin. Printers clip the outer few millimeters, and signatures or page numbers placed at the very edge can disappear.

## A checklist before you convert

- Put the pages in reading order and remove duplicates.
- Rotate sideways photos so the text reads normally.
- Crop out table edges, fingers and shadows.
- Check that every page is legible at 100 percent zoom on a phone.
- Keep the original images until the PDF opens correctly on another device.

If the PDF is too large to upload, run it through the [PDF compressor](/tools/pdf-compressor) afterwards. Compression lowers the resolution of the embedded images without touching the page order.`,
    faqs: [
      {
        question: "Can I put several photos into one PDF?",
        answer:
          "Yes. Upload them together, drag them into the order you want, and the converter places each image on its own page in that sequence.",
      },
      {
        question: "What resolution should my images be?",
        answer:
          "About 2000 px on the long edge is a good balance for printing at A4. For screen-only submissions, 1000 to 1500 px is plenty and keeps the file small.",
      },
      {
        question: "Why is my PDF file so large?",
        answer:
          "Phone cameras produce 4 to 12 MB images, and each one becomes a full page. Compress the PDF afterwards, or resize the images before converting.",
      },
      {
        question: "Does converting a JPG to PDF reduce its quality?",
        answer:
          "The image is embedded without re-encoding, so there is no additional quality loss. The only change is that the picture is now placed on a page with margins.",
      },
    ],
  },

  "image-compressor": {
    markdown: `## What compression actually removes

Compression throws away detail the eye is unlikely to notice: subtle color variations, high-frequency noise and precision in areas of flat color. It does not change the pixel dimensions. A 4000 x 3000 photo stays 4000 x 3000 after compression; it just weighs less. That distinction matters because file size and display size are separate problems with separate fixes.

JPEG is good at this because it was designed for photographs. PNG is lossless, so compressing a PNG usually means reducing its color palette, which is great for logos and screenshots but wrong for photos. WebP combines both approaches and typically lands 25 to 35 percent smaller than JPEG at the same visual quality.

## Picking a quality level

The quality slider trades file size against artifacts. For most web images, 75 to 85 is invisible at normal viewing size and cuts the file dramatically. Below about 60, flat areas start to show blocky patterns and sharp edges develop halos, especially around text.

| Use | Suggested quality | Notes |
| --- | --- | --- |
| Hero or product photo | 80 to 85 | Detail still matters when zoomed |
| Blog and card images | 70 to 80 | Fine at 1x, acceptable at 2x |
| Thumbnails and avatars | 60 to 70 | Small display size hides artifacts |
| Screenshots and logos | Use PNG or WebP | JPEG blurs crisp text |

Always compare at 100 percent zoom before you publish. A photo can look perfect in a small preview and show banding in a full-width hero.

## Compression versus resizing

If an image is 5000 px wide but displayed at 800 px, resizing does far more for load time than any quality slider. Compress after resizing, not instead of it. A common workflow is: resize to roughly twice the display width for high-density screens, then compress to 80 percent quality, then convert to WebP if the platform supports it.

## Why this affects search and revenue

Large images are usually the heaviest part of a page. Google measures how quickly the main image finishes loading, and slow images hurt both the score and the number of people who stay. Moving a hero image from 1.8 MB to 180 KB often improves that metric more than any code change, and it costs nothing but a re-upload. Since the processing happens locally in your browser, you can test several quality levels and keep the smallest version that still looks right.`,
    faqs: [
      {
        question: "Does compressing an image reduce its dimensions?",
        answer:
          "No. Compression lowers file size by discarding invisible detail; the width and height in pixels stay the same. Use the image resizer if you also need smaller dimensions.",
      },
      {
        question: "Should I compress a PNG screenshot?",
        answer:
          "PNG compression is lossless or palette-based, so savings are modest for colorful screenshots. WebP usually does better, but keep PNG if the image has transparent areas or very sharp text.",
      },
      {
        question: "Can I compress an image more than once?",
        answer:
          "Yes, but repeated lossy compression stacks artifacts. Always compress from the original file rather than re-compressing an already compressed copy.",
      },
      {
        question: "What quality setting should I use for a website?",
        answer:
          "Start at 80. It is visually indistinguishable from the original at normal viewing size for most photographs and typically cuts the file size by more than half.",
      },
    ],
  },

  "image-resizer": {
    markdown: `## Pixels, aspect ratio and why photos stretch

Every image has a width and height in pixels. Changing those numbers is resizing; changing how many bytes the file occupies is compression. Resizing down removes pixels permanently, which is why you should keep the original and save the resized copy under a new name.

Aspect ratio is the relationship between width and height. A 3000 x 2000 photo is 3:2. If you type 1080 x 1080 without unlocking the ratio, the image will be squashed. Keeping the ratio locked and entering one dimension is the safe way to resize; unlocking it is only for deliberate crops, where you accept losing part of the frame.

## Preset sizes that actually get used

| Where it goes | Pixels | Ratio |
| --- | --- | --- |
| Instagram square post | 1080 x 1080 | 1:1 |
| Instagram portrait post | 1080 x 1350 | 4:5 |
| Story or Reel cover | 1080 x 1920 | 9:16 |
| YouTube thumbnail | 1280 x 720 | 16:9 |
| LinkedIn banner | 1584 x 396 | 4:1 |
| X (Twitter) header | 1500 x 500 | 3:1 |
| US passport photo | 600 x 600 | 1:1 at 300 dpi |
| UK passport photo | 413 x 531 | 35 x 45 mm at 300 dpi |

Social platforms re-encode everything you upload, so the numbers above are guidance rather than guarantees. What matters is uploading at least the recommended size and using the right ratio, so the platform crops rather than pads.

## Upscaling does not add detail

Enlarging an image interpolates new pixels from existing ones. It can look acceptable for a soft background, but it will never recover detail that was not captured. A 600 px portrait enlarged to 3000 px is still a 600 px portrait in terms of real information, and printed large it will look blurry. If a client needs a large print, the photo has to be shot or scanned at that size.

## Resize before you compress

Resizing first makes compression more effective, because there are fewer pixels to encode. For the web, a sensible order is: crop to the right ratio, resize to about twice the display width for high-density screens, then compress. A 4000 px photo resized to 1600 px and compressed often drops from 5 MB to under 300 KB, with no visible difference at the size it is shown.`,
    faqs: [
      {
        question: "Will resizing make my image blurry?",
        answer:
          "Shrinking an image usually keeps it sharp because extra pixels are averaged away. Enlarging makes it softer because new pixels are guessed. Avoid upscaling unless the image will only be seen small.",
      },
      {
        question: "How do I resize without stretching the photo?",
        answer:
          "Keep the aspect ratio locked and change only one dimension; the other adjusts automatically. Unlock it only when you intend to crop to a new shape.",
      },
      {
        question: "What is the best size for a website image?",
        answer:
          "Roughly twice the width it will be displayed at works well for high-density screens. A full-width image shown at 1200 px is well served by a 2400 px file, then compressed.",
      },
      {
        question: "Does resizing change the file format?",
        answer:
          "No. The output keeps the source format unless you choose another one. Convert separately if you need WebP or JPEG.",
      },
    ],
  },

  "us-income-tax-calculator": {
    markdown: `## How the US brackets actually work

The United States uses marginal brackets, which means only the income inside each band is taxed at that band's rate. Moving into a higher bracket never reduces your take-home pay; it only means the dollars above the threshold are taxed more. This is the single most misunderstood part of federal tax, and it is why a raise can feel smaller than expected but can never cost you money.

For a single filer in 2025, the brackets start at 10 percent on the first 11,925 dollars of taxable income, rise to 12 percent up to 48,475, then 22 percent up to 103,350, and continue upward through 24, 32, 35 and 37 percent. Married couples filing jointly get roughly double the band widths.

## A worked example

Take a single filer with 75,000 dollars of gross income and the 2025 standard deduction of 15,000 dollars. Taxable income is 60,000 dollars.

- 10 percent on the first 11,925 dollars: 1,192.50
- 12 percent on the next 36,550 dollars: 4,386.00
- 22 percent on the remaining 11,525 dollars: 2,535.50
- Total federal income tax: 8,114.00

The effective rate is 8,114 divided by 75,000, or about 10.8 percent. The marginal rate is 22 percent, because that is the band the last dollar falls into. Both numbers are correct and they answer different questions: the marginal rate helps you plan the next dollar of income, while the effective rate tells you what share of your salary goes to federal tax.

## What this calculator leaves out

It estimates federal income tax only. It does not include state income tax, which ranges from none in Texas and Florida to over 13 percent in California, nor FICA payroll taxes, which add 7.65 percent for most employees. It also ignores credits such as the child tax credit, pre-tax deductions like a 401(k) or health insurance, and investment income taxed at capital gains rates.

That makes it a planning tool, not a filing tool. Use it to sanity-check a salary offer, estimate a quarterly payment, or see how a bonus moves you between bands. For take-home pay after payroll taxes, use the paycheck calculator, and for self-employment, remember that you also owe the employer half of FICA. Tax rules change; confirm final figures with the IRS instructions for the year you are filing.`,
    faqs: [
      {
        question: "Does a raise ever leave me with less take-home pay?",
        answer:
          "No, not from federal brackets. Only income above each threshold is taxed at the higher rate, so every extra dollar adds to your after-tax income. Benefit cliffs and credits can behave differently, but the brackets themselves cannot reduce your pay.",
      },
      {
        question: "Should I use the standard deduction or itemize?",
        answer:
          "Use whichever is larger. The 2025 standard deduction is 15,000 dollars for single filers and 30,000 dollars for married filing jointly, so itemizing only helps if mortgage interest, state taxes and charitable gifts together exceed that amount.",
      },
      {
        question: "Why is my actual tax bill different from the estimate?",
        answer:
          "The estimate covers federal income tax only. Withholding, credits, state tax, payroll tax, retirement contributions and investment income all move the final number, and the calculator does not model any of them.",
      },
      {
        question: "Does this include self-employment tax?",
        answer:
          "No. Self-employed people pay both halves of Social Security and Medicare, about 15.3 percent on net earnings up to the annual cap, on top of income tax. Use the self-employment tax calculator for that portion.",
      },
    ],
  },

  "uk-income-tax-calculator": {
    markdown: `## The personal allowance is the starting point

For 2025/26, most people in England, Wales and Northern Ireland can earn 12,570 pounds before paying any income tax. Above that, the basic rate of 20 percent applies to the next 37,700 pounds of taxable income, the higher rate of 40 percent applies above that, and the additional rate of 45 percent starts at 125,140 pounds.

The allowance is not fixed for higher earners. For every 2 pounds of income above 100,000 pounds, the allowance drops by 1 pound, and it disappears completely at 125,140 pounds. That creates a narrow band where the effective marginal rate is 60 percent: 40 percent on the income itself plus the tax on the allowance being withdrawn.

## A worked example

Someone earning 60,000 pounds gets the full 12,570 pound allowance, leaving 47,430 pounds of taxable income.

- 20 percent on the first 37,700 pounds: 7,540 pounds
- 40 percent on the remaining 9,730 pounds: 3,892 pounds
- Total income tax: 11,432 pounds

The effective rate is about 19 percent of gross salary, while the marginal rate is 40 percent. The gap surprises people: earning more does push you into the higher rate, but the higher rate only applies to the slice above the basic-rate limit.

## National Insurance is separate

This calculator shows income tax only. Employee National Insurance is charged at 8 percent on earnings between the primary threshold and the upper earnings limit, then 2 percent above that. It is not part of income tax, it is not reduced by the personal allowance, and it is not included here. Add it separately if you want a take-home figure.

## Scotland and Wales

Scotland has its own income tax bands, including a starter rate and different thresholds, so the figures above do not apply to Scottish taxpayers. Wales uses the same bands as England for 2025/26, but rates are set by the Welsh Parliament, so check before relying on them for a payroll calculation.

## What the calculator is good for

Use it to compare job offers, estimate the tax on a bonus, understand why a pay rise feels smaller than the headline number, or plan pension contributions. Contributing to a workplace pension reduces taxable income, which is why salary sacrifice can be efficient for someone in the 60 percent band. It is not a substitute for a payslip or Self Assessment return, and thresholds can change at a Budget.`,
    faqs: [
      {
        question: "Why is the effective tax rate lower than my marginal rate?",
        answer:
          "Because only income above each threshold is taxed at the higher rate. The effective rate divides total tax by total income, while the marginal rate applies to your last pound of income.",
      },
      {
        question: "What happens to my tax-free allowance above 100,000 pounds?",
        answer:
          "It falls by 1 pound for every 2 pounds earned above 100,000 pounds and reaches zero at 125,140 pounds. In that range the marginal rate works out at 60 percent on income tax alone.",
      },
      {
        question: "Does this calculator include National Insurance?",
        answer:
          "No. It shows income tax only. National Insurance is calculated separately at 8 percent on most earnings between the thresholds, then 2 percent above the upper limit.",
      },
      {
        question: "Do the same bands apply in Scotland?",
        answer:
          "No. Scotland has its own starter, basic, intermediate, higher and top rates with different thresholds. This calculator covers England, Wales and Northern Ireland.",
      },
    ],
  },

  "gst-calculator": {
    markdown: `## Forward and reverse GST

GST is calculated in one of two directions and mixing them up is the most common source of invoice errors.

Forward calculation starts with a price before tax and adds GST. For an amount of 10,000 rupees at 18 percent, the tax is 1,800 rupees and the invoice total is 11,800 rupees. Reverse calculation starts with a total that already includes tax and extracts the base price. The same 11,800 rupees divided by 1.18 gives a base of 10,000 rupees and GST of 1,800. Subtracting 18 percent from 11,800 instead would give 9,676, which is wrong because the tax is levied on the base, not on the final amount.

## CGST, SGST and IGST

For a sale inside one state, the GST is split equally between central and state governments: 18 percent becomes 9 percent CGST plus 9 percent SGST. For a sale across state lines, a single IGST of 18 percent applies instead. The total tax is identical; only the destination of the money changes.

This matters on invoices because the wrong split can make an input tax credit unclaimable. If you are registered in Maharashtra and sell to a buyer in Karnataka, the invoice should carry IGST, not CGST and SGST. If the buyer takes the goods themselves and the sale is treated as intra-state, the split applies.

## Rates and common categories

The main GST slabs are 0, 5, 12, 18 and 28 percent. Most services sit at 18 percent, many packaged foods and essentials at 5 percent, and luxury or sin goods at 28 percent plus compensation cess. Exempt goods carry no GST but also give no input credit, which is why businesses sometimes prefer a taxable rate.

| Scenario | Rate | Split |
| --- | --- | --- |
| Local sale of goods | 18% | 9% CGST + 9% SGST |
| Inter-state sale of goods | 18% | 18% IGST |
| Restaurant service | 5% | 2.5% CGST + 2.5% SGST |
| Exempt essentials | 0% | No tax, no credit |

## Rounding and records

GST is usually rounded to the nearest rupee on the invoice, and small differences between line-level and invoice-level rounding are normal. Keep the calculator output with the invoice so the tax component can be matched later. For a business filing regularly, a spreadsheet or accounting package will be more reliable than manual entry, but the calculator is useful for quoting a price, checking a supplier invoice, or understanding why a bill total does not match the listed rate.`,
    faqs: [
      {
        question: "How do I remove GST from a total that already includes it?",
        answer:
          "Divide the total by 1 plus the rate. For 18 percent, divide by 1.18. Subtracting 18 percent from the total gives the wrong base because the tax was calculated on the pre-tax amount.",
      },
      {
        question: "When should I charge IGST instead of CGST and SGST?",
        answer:
          "IGST applies to inter-state supplies, where the supplier and place of supply are in different states. Intra-state supplies use CGST plus SGST in equal halves.",
      },
      {
        question: "Is the total tax different under IGST?",
        answer:
          "No. An 18 percent supply carries 18 percent either way. The split only decides how the revenue is shared between central and state governments.",
      },
      {
        question: "Can I use this calculator for a GST return?",
        answer:
          "It is fine for checking individual invoices and quotes, but returns need invoice-level records, input credit reconciliation and filing rules. Use accounting software for the actual return.",
      },
    ],
  },

  "income-tax-calculator": {
    markdown: `## How income tax is worked out in India

Indian income tax is charged on total income at slab rates, then reduced by rebates and increased by a 4% health and education cess. For FY 2025-26 a salaried employee has two choices: the old regime with its familiar slabs and a long list of deductions, or the new regime with gentler slabs, a larger standard deduction and almost no deductions. The calculator compares both side by side using the same gross income, so you can see which one produces the smaller tax bill.

## New regime slabs

The new regime gives a standard deduction of ₹75,000 and taxes the rest in slabs: nil up to ₹4 lakh, 5% from ₹4–8 lakh, 10% from ₹8–12 lakh, 15% from ₹12–16 lakh, 20% from ₹16–20 lakh, 25% from ₹20–24 lakh, and 30% above ₹24 lakh. A resident individual with taxable income up to ₹12 lakh can claim a rebate under section 87A of up to ₹60,000, which brings the tax to zero. Because the standard deduction is applied first, a salaried person with gross income up to ₹12.75 lakh can pay no tax under the new regime.

## Old regime slabs and deductions

The old regime keeps the ₹50,000 standard deduction and slabs of 5% from ₹2.5–5 lakh, 20% from ₹5–10 lakh and 30% above ₹10 lakh. Taxable income up to ₹5 lakh gets a rebate of up to ₹12,500. What makes the old regime attractive is the deduction list: section 80C investments up to ₹1.5 lakh, 80D health insurance premiums, HRA exemption, home loan interest and more. Enter the total you can legitimately claim in the deductions field.

## A worked comparison

Take a gross salary of ₹15 lakh with ₹2 lakh of deductions available under the old regime.

| | Old regime | New regime |
| --- | --- | --- |
| Gross income | ₹15,00,000 | ₹15,00,000 |
| Standard deduction | ₹50,000 | ₹75,000 |
| Other deductions | ₹2,00,000 | Not allowed |
| Taxable income | ₹12,50,000 | ₹14,25,000 |
| Tax before cess | ₹1,87,500 | ₹93,750 |
| Cess (4%) | ₹7,500 | ₹3,750 |
| Total tax | ₹1,95,000 | ₹97,500 |

Even with ₹2 lakh of deductions, the new regime wins comfortably because its slabs are much gentler. The old regime only catches up when total deductions are large — for example, a home loan plus 80C plus HRA.

## What the estimate leaves out

The calculator covers salary income, the standard deduction, rebate, cess and the deductions you type in. It does not add surcharge on very high incomes, special-rate income such as capital gains, or interest for late filing. Treat the result as a planning estimate, not a substitute for the official utility or a tax professional. Use the [Salary Calculator](/tools/salary-calculator) to see how tax affects monthly take-home pay, and the [GST Calculator](/tools/gst-calculator) for indirect tax.`,
    faqs: [
      {
        question: "Is the new regime really zero tax up to ₹12 lakh?",
        answer:
          "Up to ₹12 lakh of taxable income for a resident individual, thanks to the section 87A rebate. Because the ₹75,000 standard deduction is subtracted first, a salaried person earning up to ₹12.75 lakh gross can have zero tax. The rebate does not apply to special-rate income such as capital gains.",
      },
      {
        question: "Do I lose all deductions in the new regime?",
        answer:
          "Most are unavailable, including 80C, 80D and HRA. The standard deduction and the employer's NPS contribution under section 80CCD(2) are among the few that remain.",
      },
      {
        question: "Which regime should I choose?",
        answer:
          "Choose the one with the lower total tax. Compare using your expected income and deductions; salaried employees can switch each year when filing.",
      },
      {
        question: "Is the 4% cess included?",
        answer:
          "Yes. Health and education cess at 4% of the tax is added after the rebate, and the effective rate shown reflects the total.",
      },
    ],
  },

  "salary-calculator": {
    markdown: `## From CTC to in-hand salary

CTC, or Cost to Company, is what the employer budgets for your role for a year. It is not what reaches your bank account. In-hand salary is CTC minus the employee-side deductions — provident fund, professional tax, ESI where it applies, and income tax. The gap is often 15–25% of CTC, which is why two offers with the same CTC can feel very different.

## How the calculator builds the number

Enter annual CTC, the share of it that is basic salary (usually 40–50%), and the tax regime. The calculator then:

1. Works out annual basic salary.
2. Deducts employee provident fund at 12% of basic, capped at the statutory wage ceiling of ₹1.8 lakh basic used in the tool.
3. Deducts ESI at 0.75% when annual CTC is within the ₹2.52 lakh ESI wage limit.
4. Deducts professional tax of ₹2,400 a year.
5. Calculates income tax on CTC after the standard deduction and professional tax, with the section 87A rebate where eligible.
6. Divides the remainder by twelve for monthly in-hand pay.

## Worked example

Take a CTC of ₹12,00,000 with basic at 50% and the new regime.

| Item | Annual amount |
| --- | --- |
| CTC | ₹12,00,000 |
| Employee PF (12% of ₹1.8 lakh) | ₹21,600 |
| Professional tax | ₹2,400 |
| Taxable income (CTC − ₹75,000 − ₹2,400) | ₹11,22,600 |
| Income tax after 87A rebate | ₹0 |
| Annual in-hand | ₹11,76,000 |
| Monthly in-hand | ₹98,000 |

Taxable income stays under ₹12 lakh, so the rebate wipes out the tax. An employee with the same CTC but a higher basic or the old regime can see a different result.

## Where your estimate may differ from your payslip

The calculator is a planning estimate and simplifies several things. PF is capped at the statutory ceiling, while many employers contribute on the full basic, which lowers in-hand a little further. Actual professional tax varies by state. Employer PF and gratuity sit inside CTC but are not part of your monthly gross. Other components such as HRA, variable pay, a joining bonus and meal benefits also change the tax. For an exact figure use your payslip; for comparing offers or checking whether a hike beats inflation, this estimate is enough.

## Comparing two offers

Run each offer through the same regime and basic percentage. The higher CTC is not always the higher in-hand pay: an offer with a large variable component or a higher basic can deduct more PF. Use the [Income Tax Calculator](/tools/income-tax-calculator) to compare regimes in detail and the [EMI Calculator](/tools/emi-calculator) to check how much of the monthly take-home a loan will absorb.`,
    faqs: [
      {
        question: "Does a higher CTC always mean higher in-hand salary?",
        answer:
          "Usually, but not always. Basic salary, variable pay, PF and the tax regime decide how much of the increase reaches your monthly pay. Compare the in-hand figures directly.",
      },
      {
        question: "Why is my PF lower than 12% of basic?",
        answer:
          "The calculator caps PF at the statutory wage ceiling of ₹1.8 lakh of basic per year. Many companies pay 12% on the full basic; if so, your PF deduction will be higher and in-hand slightly lower.",
      },
      {
        question: "Is the new tax regime zero tax up to ₹12.75 lakh?",
        answer:
          "For a resident individual, taxable income up to ₹12 lakh gets the section 87A rebate. Including the ₹75,000 standard deduction, gross salary up to ₹12.75 lakh can have zero income tax.",
      },
      {
        question: "Does the calculator include employer PF and gratuity?",
        answer:
          "It treats CTC as the total cost to the company, so employer contributions are already inside CTC. Only employee-side deductions are subtracted to arrive at in-hand pay.",
      },
    ],
  },

  "emi-calculator": {
    markdown: `## What an EMI is made of

An equated monthly installment is a fixed payment that covers both interest and principal. The bank first takes the month's interest on the outstanding balance and puts the rest toward principal. Because the balance falls slowly at first, the interest share is high in the early years and the principal share grows over time.

The formula is EMI = P x r x (1 + r)^n / ((1 + r)^n - 1), where P is the loan amount, r is the monthly interest rate (annual rate divided by 12) and n is the number of months. You do not need to compute it by hand, but understanding the inputs explains why small changes have large effects.

## A worked example

On a loan of 25 lakh rupees at 8.5 percent for 20 years, the EMI is about 21,700 rupees. Multiply by 240 months and you pay about 52.07 lakh in total, of which roughly 27 lakh is interest, slightly more than the amount borrowed.

After five years you have paid about 13 lakh, but you still owe around 22 lakh. That is not a bank error: most of each early installment went to interest. The crossover, where principal starts to exceed interest within a single payment, usually happens around the middle of the tenure.

## Tenure is the biggest lever

Stretching a loan lowers the monthly payment but raises the total cost. The same 25 lakh at 8.5 percent over 10 years costs about 31,000 rupees a month and roughly 12 lakh in interest. Over 20 years the monthly burden halves, but the interest more than doubles.

That trade-off is why the right tenure depends on cash flow rather than on the lowest possible EMI. If the payment fits comfortably, a shorter tenure saves a large amount. If it does not, a longer tenure prevents default, and you can recover some of the cost by prepaying later.

## Prepayment and the amortization schedule

A prepayment goes entirely to principal, so it removes all the future interest that principal would have generated. Prepaying early is far more valuable than prepaying near the end, when little interest remains. Many floating-rate loans allow free prepayment after a few years; fixed-rate loans may charge a penalty, so check the terms.

Use the schedule to see exactly how much of each payment is interest before you decide. If you are comparing offers, run each one with the same amount and tenure and compare total interest, not just the EMI, because a slightly lower EMI can hide a much longer repayment.`,
    faqs: [
      {
        question: "Does a longer tenure reduce the total cost of the loan?",
        answer:
          "No. It reduces the monthly payment but increases total interest, because you owe the balance for longer. A shorter tenure costs more each month and less overall.",
      },
      {
        question: "How much does prepaying early save?",
        answer:
          "Prepayment removes the interest that the repaid principal would have earned over the remaining term, so the saving is largest in the early years. Use the amortization schedule to see the remaining interest before you prepay.",
      },
      {
        question: "Why does my loan balance fall so slowly at first?",
        answer:
          "Interest is charged on the outstanding balance, which is highest at the start. In the early months most of the EMI covers interest, leaving only a small amount for principal.",
      },
      {
        question: "Can I use this for a car or personal loan?",
        answer:
          "Yes. The formula is the same for any fixed-rate installment loan. Enter the amount, rate and tenure, and compare the total interest rather than only the monthly figure.",
      },
    ],
  },

  "resume-builder": {
    markdown: `## What an ATS actually reads

An applicant tracking system parses your resume into fields: name, contact details, employers, dates, job titles, education and skills. It does not judge design. It fails when it cannot tell which text is a heading, when dates are in a graphic, or when contact details sit inside a text box or header that the parser skips.

That is why plain structure beats decoration. Use standard section names such as Experience, Education and Skills. Put dates in a consistent format, for example "Jan 2022 - Present". Keep the file as a single column with real text, not an image of text. Tables and multi-column layouts are the most common reason a well-designed resume arrives in the system with the employer names scrambled.

## A structure that survives both bots and humans

- Contact block: name, city, phone, email, LinkedIn. No photo for most private-sector roles.
- Summary: two or three lines naming your role, years of experience and one measurable strength.
- Experience: reverse chronological, each role with three to five bullets.
- Education: degree, institution, year.
- Skills: the tools and technologies named in the job description.

Write bullets that start with a verb and end with a number: "Cut invoice processing time by 30 percent by automating reconciliation in Excel" is stronger than "Responsible for invoices". Recruiters scan for outcomes, and the parser scores keyword matches, so mirror the language of the posting without inventing experience.

## Length and formatting rules

One page is right for most candidates with under about eight years of experience; two pages are acceptable for senior or technical roles with a long project history. Use a single readable font at 10 to 12 points, consistent bullet indentation, and enough white space that the page does not look like a wall. Avoid headers and footers for contact details, because some parsers ignore them.

## Before you submit

Export to PDF unless the portal explicitly asks for DOCX; PDF keeps the layout intact on any device. Open the exported file on a phone and check that no line is cut off. Then paste the text into a plain text editor: if the order is jumbled or the headings disappear, the ATS will see the same mess. Check the job description for exact keywords, and make sure your most relevant experience appears in the top third of page one, because that is what a recruiter sees first. Run the finished file through the [resume analyzer](/tools/resume-analyzer) for a second opinion.`,
    faqs: [
      {
        question: "Should I send my resume as PDF or Word?",
        answer:
          "Send PDF unless the employer asks for DOCX. PDF preserves the layout everywhere. Keep a DOCX copy ready for portals that parse Word files more reliably.",
      },
      {
        question: "How long should a resume be?",
        answer:
          "One page for most candidates with under eight years of experience. Two pages are fine for senior roles where projects and leadership need space. Never pad it to fill a page.",
      },
      {
        question: "Should I include a photo and personal details?",
        answer:
          "For most private-sector applications, no. Modern ATS screens and international recruiters expect skills and experience, and photos can create bias or parsing problems. Follow local norms only where they are clearly expected.",
      },
      {
        question: "Why did my resume disappear in the ATS?",
        answer:
          "Usually because key details were in a text box, table, header or image. Rebuild it as a single-column document with standard headings and plain text, then test by pasting it into a text editor.",
      },
    ],
  },

  "resume-analyzer": {
    markdown: `## What an ATS does with your resume

Most mid-sized and large employers use an applicant tracking system to collect applications and rank candidates. When you upload a PDF or DOCX, the ATS parses it into fields: name and contact details, work history, education, skills and dates. It then matches keywords and structure against the job description. A resume that looks good to a person can fail this step if headings are unusual, dates are inside graphics, or text sits in tables and text boxes the parser skips.

## What the analyzer checks

The Resume Analyzer reads your file in the browser and produces four things:

- An ATS compatibility score with a category breakdown covering layout, sections, dates, contact details and keyword coverage.
- A job description match when you paste the target JD. It lists the required skills you already cover and the gaps you are missing.
- Rewrite suggestions for weak verbs, clichés and achievements without numbers.
- A re-check loop so you can change one thing at a time and see the score respond.

## How to use it

1. Upload a PDF or DOCX, or paste the resume text. Parsing runs locally in your browser, so the file is not uploaded to a server.
2. Read the category breakdown first. Fix structural issues — missing headings, inconsistent dates, extra columns — before chasing keywords.
3. Paste the job description of the role you want. Add only the missing skills you can honestly claim, using the employer's wording.
4. Rewrite two or three bullets at a time. Replace "responsible for managing the team" with "led a team of six, cutting delivery time by 20%".
5. Re-run the analysis and stop when the remaining gaps are things the job asks for that you do not have.

## Getting a better score without gaming it

- Keep one column with standard headings: Experience, Education, Skills.
- Put dates in a consistent format such as Jan 2023 – Present.
- Save as PDF unless the portal asks for DOCX, and check the exported file opens cleanly.
- Put the most relevant experience on page one.
- Never add a skill you cannot discuss in an interview; a keyword match that fails the interview is worse than a missing keyword.

## What the score cannot tell you

The analyzer models common screening behaviour; every company's ATS is configured differently. A high score does not guarantee an interview, and a low score is a prompt to fix the basics, not a verdict on your career. Use it to make the resume clearer, then test the final version by pasting it into a plain text editor: if the headings and dates still read in order, the ATS will see the same structure. Use the [Resume Builder](/tools/resume-builder) to rebuild a clean file and the [Sarkari Resume Template](/tools/sarkari-resume-template) for government applications, which follow a different format.`,
    faqs: [
      {
        question: "Is my resume uploaded to a server?",
        answer:
          "No. PDF and DOCX parsing, scoring and suggestions run locally in your browser; the file never leaves your device. The job description is processed the same way.",
      },
      {
        question: "Is a score above 80 good?",
        answer:
          "There is no official pass mark because each ATS scores differently. Above 80 usually means structure and keyword alignment are strong; focus on fixing low categories rather than chasing a number.",
      },
      {
        question: "Can this guarantee an interview?",
        answer:
          "No. It checks clarity, parsing and keyword alignment. Employers still assess experience, portfolio, location and fit.",
      },
      {
        question: "Should I add every missing keyword from the job description?",
        answer:
          "No. Add only skills you actually have and can explain. Stuffing keywords looks dishonest and hurts in the interview.",
      },
    ],
  },

  "sarkari-resume-template": {
    markdown: `## What government job applications expect

Recruitment in central and state government departments — SSC, UPSC, railways, banking, police, teaching and state PSUs — usually begins with a notification that specifies the application format. It may ask for a handwritten application, a downloadable proforma, or a bio-data in a particular order with details such as date of birth, educational qualifications with board and percentage, extra-curricular activities and a declaration. There is no single universal "sarkari resume" that fits every post, so read the latest notification first and follow its instructions.

## What the template gives you

The Sarkari Resume Template is an editable bio-data you can print or save as PDF. Fill in:

- Personal details and contact information exactly as they appear in your matriculation certificate.
- Educational qualifications with board or university, year of passing and marks or percentage.
- Work experience if any — leave it blank for freshers.
- Skills and the standard declaration, then place and date for the signature.
- A photograph only if the notice asks for one and in the size it specifies.

## How to use it step by step

1. Read the recruitment notice and note the required format, fields and documents.
2. Open the template and fill in each section. Keep the font and alignment plain.
3. Preview the page and check that no field is cut off.
4. Press Print or Save as PDF. Use A4 paper and print in black and white unless colour is requested.
5. Attach self-attested copies of certificates in the order listed in the notice and tick any checklist required.

## Common mistakes to avoid

- Spelling your name or date of birth differently from the matric certificate; this is the most frequent cause of rejection at document verification.
- Writing "as per resume" instead of listing exact marks, board and year.
- Adding experience or qualifications you cannot prove.
- Ignoring the notice's own proforma because a template looked neater.
- Leaving the declaration unsigned or undated.

## Check before you send

Government offices process forms by hand as well as by computer. Use clear headings, consistent date formats and a tidy single-column layout so a clerk can find every detail quickly. Keep a digital copy of every application you send, with the fee receipt and acknowledgement number. And check the last date twice: a late form is not accepted, however good it looks. For private-sector roles use the [Resume Builder](/tools/resume-builder) instead, and run it through the [Resume Analyzer](/tools/resume-analyzer) to check ATS fit.`,
    faqs: [
      {
        question: "Is there one official government resume format?",
        answer:
          "No. Each recruiting body sets its own format in the notification. The template is a starting point; the notice always takes priority.",
      },
      {
        question: "Can I use this for private jobs?",
        answer:
          "It works, but government bio-data includes fields such as a declaration, marks and board that private recruiters rarely need. The Resume Builder is better for corporate applications.",
      },
      {
        question: "Should I attach a photo?",
        answer:
          "Only if the notification asks for one, and follow its size and background rules.",
      },
      {
        question: "How do I save the template as PDF?",
        answer:
          "Click Print / Save as PDF and choose 'Save as PDF' in the print dialog. A single page prints cleanly on A4.",
      },
    ],
  },

  "json-formatter": {
    markdown: `## JSON in one paragraph

JSON stores data as keys and values. Objects use curly braces, arrays use square brackets, strings use double quotes, and values can be strings, numbers, true, false, null, objects or arrays. It is the default format for API responses, configuration files and data exports because it is compact and every language can parse it.

Formatting, sometimes called beautifying, adds indentation and line breaks. It does not change the data. The same object can be written on one line or across twenty, and a parser sees no difference. Minifying does the reverse: it strips whitespace to make the payload smaller for transport.

## The errors that break almost every JSON file

| Symptom | Cause | Fix |
| --- | --- | --- |
| Unexpected token | Trailing comma after the last item | Remove the final comma |
| Unexpected token | Single quotes around keys or values | Use double quotes |
| Unexpected token | Unquoted key | Wrap the key in double quotes |
| Unexpected end of input | Missing closing brace or bracket | Add the missing delimiter |
| Comment not allowed | // or /* */ comment in the file | Remove comments; JSON has none |

Copying from JavaScript is a frequent source of trouble, because JavaScript allows trailing commas, single quotes and comments while JSON does not. Copying from a document editor can also insert curly quotation marks, which look like quotes but are a different character.

## Reading an API response

When an API returns a wall of minified text, format it first, then collapse the top-level object to find the field you need. Large arrays are easier to inspect one item at a time, so copy a single object into a second tab rather than scrolling through thousands of records.

Validate as well as format. A formatter that only indents will happily indent broken JSON and leave you guessing. The related [JSON validator](/tools/json-validator) points at the exact line and character where parsing fails, which is much faster than eyeballing brackets.

## Size and privacy

Minified JSON is smaller and faster to send; formatted JSON is better for reading, logs and code review. Choose based on whether a machine or a person will read it next. Because formatting runs in your browser, tokens, customer records and internal configuration never leave your machine, which matters when the payload contains credentials. Remove secrets before pasting anything into a shared document, even a local tool.`,
    faqs: [
      {
        question: "Does formatting JSON change the data?",
        answer:
          "No. It only adds indentation and line breaks. Key order, values and types are unchanged, and a parser reads both versions identically.",
      },
      {
        question: "Why does JSON not allow comments?",
        answer:
          "The JSON specification has no comment syntax. Tools that accept comments are using a relaxed variant such as JSON5 or JSONC. Standard parsers reject them, so remove comments before sending data to an API.",
      },
      {
        question: "Can the formatter fix invalid JSON?",
        answer:
          "No. It can only format input that parses. For broken files, use a validator to find the exact line and character, fix the syntax, then format.",
      },
      {
        question: "Is my JSON uploaded anywhere?",
        answer:
          "No. Formatting and validation run locally in your browser, so the content stays on your device even when it contains tokens or customer data.",
      },
    ],
  },
  "server-sizing-calculator": {
    markdown: `## What server sizing actually answers

Server sizing is the question "how much machine do I need to serve this traffic without falling over, and what will it cost?" It is not a guess about a brand of server. It is a chain of arithmetic that starts with users and ends with a monthly invoice, and every link in that chain is an assumption you can inspect.

Most sizing spreadsheets fail in one of two ways. They either start from a desired server shape ("let us use three 4-core boxes") and work backwards, or they hide the assumptions inside a macro so nobody can challenge them. Both produce a number that looks precise and cannot be defended in a budget meeting.

This calculator takes the opposite route: it derives capacity from load, shows the formula for every figure, and labels each assumption with the risk of being wrong.

## The calculation chain

The engine works through six stages, in order. Each stage feeds the next.

### 1. Traffic

Peak concurrency is either entered directly or estimated as a percentage of daily active users. Daily request volume comes from three numbers: how many users are active, how many requests each makes per minute, and how long a session lasts.

Daily requests = DAU × requests per minute × session minutes

Average requests per second is that total divided by 86,400. Peak requests per second is different: it uses concurrent users, not daily users, and multiplies by a burst factor for launches, retries and marketing spikes.

Peak RPS = concurrent users × (requests per minute ÷ 60) × burst multiplier

The gap between average and peak RPS is usually the single most expensive mistake in sizing. A site that averages two requests per second can easily see forty at the top of the hour.

### 2. Compute

CPU is sized from peak RPS and the CPU time one request consumes. That second number is not the response time a user sees; it is the fraction of a core the request actually burns. A request that takes 200 ms end to end might use 20 ms of CPU while waiting on the database for the rest.

Raw cores = peak RPS × CPU seconds per request ÷ target utilization

The result is then increased by 30% headroom so garbage collection, deploys and traffic jitter do not saturate the machine, and rounded up to whole cores.

Memory follows Little's Law. If a request stays in flight for a known time, the number of requests being processed at any instant is:

In-flight requests = peak RPS × response time in seconds

Each in-flight request is assumed to hold about 5 MB, which is typical for JSON APIs. A base allocation, a cache share and operating system overhead are added, then the total is divided by the memory utilization target.

### 3. Instances

Cores are grouped into standard instance shapes, and memory is rounded up to a standard size. Two rules override the arithmetic:

- At 99.9% availability the calculator never returns a single instance, because one restart is downtime.
- At 99.99% it requires at least three, spread across availability zones.

### 4. Storage

Database size is the current size plus a year of growth. File storage is upload size times uploads per day times retention. Logs are derived from request volume, not guessed. Backups are the data size times the number of retained copies, reduced by a compression factor.

A 30% growth buffer is added on top, and the report also projects storage at year three so you can see when a disk resize is coming.

### 5. Bandwidth

Peak bandwidth is peak RPS times payload size times eight, converted to megabits per second. Monthly transfer uses average RPS over thirty days, which is what the invoice actually bills.

### 6. Cost

Cost is built from unit prices, not from a single multiplier: vCPU-hours for compute, a per-GB rate for database memory, per-GB storage, per-GB egress, plus load balancer, monitoring and backup. Provider and region adjust the list price. The report shows a planning range of roughly 75% to 130% of the point estimate to reflect committed-use discounts and real utilization.

## Reading the result honestly

A sizing estimate is a hypothesis, not a promise. Three habits keep it useful:

1. **Load test before you buy.** Run a test at your expected peak, then at twice the peak. If the measured CPU time per request differs from the assumption by more than a factor of two, re-run the calculator with the measured value.
2. **Watch the high-risk assumptions.** CPU time per request, memory per request and the burst multiplier move the answer the most. Everything else is secondary.
3. **Size for the next twelve months, not the next five years.** Cloud capacity can be added in minutes; paying for idle capacity for years cannot be undone.

## Common mistakes

- **Using registered users as traffic.** Registered users is a database count. Daily active users is what generates load.
- **Ignoring the database.** Application servers are usually the cheap part. A database sized for the wrong working set is where latency comes from.
- **Forgetting backups and logs.** They are frequently larger than the primary data.
- **Assuming average traffic.** Every capacity plan should be built on peak, with average used only for bandwidth billing.
- **Treating 99.9% as free.** High availability means at least two of everything, and that doubles the compute line.

## What the exports are for

The PDF report is designed to be attached to a technical proposal or an infrastructure ticket. The Excel file opens as a two-column spreadsheet you can drop into a cost model. The JSON export contains the full result object, including every calculation step and assumption, so another system can consume it or you can diff two scenarios.

Nothing you type is uploaded. The engine runs in your browser, and the same code is available as a stateless API for automated planning.`,
    faqs: [
      {
        question: "What is the difference between concurrent users and daily active users?",
        answer:
          "Daily active users is everyone who uses the product in a day. Concurrent users is how many are using it at the same instant. Capacity is driven by concurrency, while bandwidth billing and storage growth are driven by daily volume.",
      },
      {
        question: "Why is CPU time per request different from response time?",
        answer:
          "Response time includes waiting: database queries, network calls and external APIs. CPU time is only the work the application server itself performs. Sizing on response time would massively over-provision.",
      },
      {
        question: "How accurate is the cost estimate?",
        answer:
          "It uses published on-demand list prices for the selected provider and region, then shows a range of roughly 75% to 130% to account for committed-use discounts, savings plans and actual utilization. Always confirm with the provider's own pricing calculator before committing budget.",
      },
      {
        question: "Do I need load testing if I use this calculator?",
        answer:
          "Yes. The calculator gives you a defensible starting point and a list of assumptions to test. A load test at your expected peak confirms or corrects the two inputs that matter most: CPU time per request and memory per request.",
      },
      {
        question: "Why does the calculator force at least two servers at 99.9% availability?",
        answer:
          "A single server cannot meet a 99.9% target because any restart, patch or hardware failure causes downtime. Two instances behind a load balancer let one fail while the other keeps serving traffic.",
      },
    ],
  },
  "resume-jd-matcher": {
    markdown: `## What the match score actually measures

The matcher compares the words in a resume with the words in a job description. It looks for exact terms and close variants, then reports the share of the description's important terms that appear in the resume. That is a keyword overlap measure, not a prediction of whether an employer will shortlist you.

Applicant tracking systems differ. Some parse only plain text, some preserve tables and columns, and some use semantic matching that goes beyond keywords. A high score therefore means your document is likely to be readable and to contain the terms the employer asked for. It does not mean a human will agree with the assessment.

## How to improve a low score honestly

Read the missing terms as questions. If the description asks for "stakeholder management" and your resume says "worked with clients", add a specific example that uses the employer's wording where it is truthful. Do not paste the whole description into a hidden section or list skills you do not have; that is exactly the kind of manipulation reviewers dislike.

Keep the layout simple. Use standard headings such as Experience, Education and Skills. Remove text boxes, columns and graphics that hold important information, because parsers may skip them. Put dates in a consistent format and spell out acronyms on first use.

## Using the result

Treat the output as a checklist for one revision. Fix the highest-impact gaps, run the check again, and stop when the remaining differences are things you cannot honestly claim. Use the [Resume Builder](/tools/resume-builder) to make the structure clean, then check the final file with the [ATS Resume Checker](/tools/resume-ats-checker).

## Mistakes that lower the result

Copying the job description into the resume as a single block of text is the most common error. It may raise the score but a recruiter will notice immediately, and semantic systems increasingly detect it. Another mistake is hiding keywords in white text or in metadata; many parsers strip both, and the practice is deceptive.

A third problem is a skills list with no evidence. A parser can match the word "Python" whether or not you have used it, but the next stage of hiring will ask for an example. Put the skill in a bullet with a task and an outcome instead. Finally, do not submit a PDF with a complex design unless the employer asks for one; a plain DOCX or simple PDF is parsed more reliably in most systems.
`,
    faqs: [
      { question: "Does a high score guarantee an interview?", answer: "No. It shows keyword and structure alignment only. Employers also assess experience, location, salary and fit." },
      { question: "Should I add every keyword from the job description?", answer: "Only the ones you can support with a real example. Adding unsupported skills is misleading and usually obvious in interview." },
    ],
  },
  "quotation-generator": {
    markdown: `## What a quotation is for

A quotation is a priced offer. It tells a client what you will deliver, how much it costs and how long the price holds. It is not an invoice and it is not a contract. Confusing the three causes payment disputes because the client believes they already agreed to a price.

## The parts that matter

Number each line item so the client can refer to a specific item when asking a question. State the quantity, unit and rate separately; a single total hides how a price was built. Describe exclusions in plain language, such as the number of revisions included or who supplies source material.

Say whether tax is included and which jurisdiction applies. Add a valid-until date rather than assuming a price lasts forever. Keep the exact version the client accepted, because that is the document an invoice should match.

## From quotation to invoice

When the client accepts, confirm the scope in writing and start work. Bill against the accepted line items, not a new interpretation of them. If the scope changes, issue a revised quotation before doing the extra work.

Use the [Quotation Generator](/tools/quotation-generator) to produce a structured first draft, then read it as the client would. A quotation that is easy to approve gets paid faster than one that needs five clarification emails.

## Mistakes to avoid

Using vague descriptions such as "design work" makes it impossible for a client to judge the price. Write the deliverable and the number of items instead. Quoting a single lump sum without a validity date invites the client to return months later expecting the same price.

Another common problem is missing assumptions. If the quote depends on the client providing files, access or feedback within a certain time, say so. Otherwise delays become your problem. Do not use the quotation to hide a cost: state shipping, taxes and optional items openly.

Keep a numbering scheme for revisions, such as v1 and v2, and send the latest version with a clear subject line. When a client asks for changes, issue a revised quotation rather than editing the original silently. That habit protects both sides.
`,
    faqs: [
      { question: "Is a quotation legally binding?", answer: "It depends on the wording and local law. State clearly that it is an offer and when that offer becomes binding." },
      { question: "Can I convert a quotation into an invoice?", answer: "Yes, after acceptance. Use the accepted version and its line items as the basis for the invoice." },
    ],
  },
  "compound-interest-calculator": {
    markdown: `## The formula behind the result

Compound interest applies interest to the original principal and to interest already earned. The standard formula is A = P x (1 + r/n)^(n x t), where P is principal, r is the annual rate as a decimal, n is the number of compounding periods per year and t is time in years. The interest earned is A minus P.

## Why frequency changes the answer

More frequent compounding earns interest on interest sooner. Monthly compounding gives a higher final amount than yearly compounding at the same nominal rate. Always compare offers using the effective annual rate, because two products with the same quoted rate can differ once frequency is included.

## Assumptions to check

The calculator assumes a constant rate and regular compounding for the full term. Real deposits may change rates, add or withdraw money mid-term, or apply tax. Rounding also differs between institutions, so a small difference from a bank statement is normal.

For a simple comparison, also run the same numbers through the [Simple Interest Calculator](/tools/simple-interest-calculator). The gap between the two results shows the effect of compounding. For recurring monthly investments, use the [SIP Calculator](/tools/sip-calculator) instead.

## Reading the output carefully

Look at the interest component, not only the final amount. A long term can make interest larger than the principal, which is useful to see before you commit. Change one input at a time so you can tell which assumption drives the difference.

If the product advertises an effective annual yield, compare that figure with the calculator's effective rate rather than the nominal rate. Fees charged separately are not included here, so subtract them yourself before comparing offers. A higher quoted rate with a high fee can be worse than a lower rate with none.

Write down the compounding frequency next to the rate you compared, so the figure remains meaningful when you revisit the decision months later.
`,
    faqs: [
      { question: "What does n mean in the formula?", answer: "It is the number of times interest is compounded each year: 1 for yearly, 4 for quarterly and 12 for monthly." },
      { question: "Does the calculator include tax?", answer: "No. It shows the gross amount. Apply the tax rules that apply to your jurisdiction and instrument separately." },
    ],
  },
  "ai-text-summarizer": {
    markdown: `## What a good summary does

A summary keeps the claims, numbers and conclusions of the original while removing repetition and supporting detail. It should be readable on its own, without the reader needing to open the source. That means keeping names, dates and figures exactly as they appear.

## Choosing the length

A short summary forces you to keep only the main claim. A longer one can include a few supporting points. Neither is automatically better: choose the length based on what the reader needs to decide. If the source is a contract or a medical document, no machine summary should replace reading the original.

## Review before you publish

Check every number and proper noun against the source. Watch for sentences that sound plausible but combine two different ideas from far apart in the text. If the summary introduces a word that never appeared in the source, remove it.

Use the [AI Text Summarizer](/tools/ai-text-summarizer) to create a draft, then edit it yourself. A summary with a named author and a review date is more trustworthy than an unattributed blob of text.

## When not to summarise

Do not summarise a document whose exact wording matters: contracts, medical records, safety instructions and legal notices. A summary necessarily drops qualifiers, and a dropped "not" or "unless" changes the meaning completely. In those cases, quote the relevant passage instead.

Also avoid using a summary as the sole source for a decision. Keep the original linked next to it so a reader can verify any claim. If you publish a summary of someone else's work, attribute it and link to the source.

A useful habit is to keep the summary beside the original while editing. After each sentence, check that the source still supports it and that no qualification was lost. Read the final draft once without looking at the original, then verify it again.
`,
    faqs: [
      { question: "Can AI summarise a scanned PDF?", answer: "Not directly. Extract the text first, for example with an OCR tool, then paste the text into the summarizer." },
      { question: "Is a summary accurate enough for legal use?", answer: "No. Use it to get oriented, then read the original document before relying on it." },
    ],
  },
  "ai-resume-summary-generator": {
    markdown: `## What a professional summary should say

A summary is a short paragraph near the top of a resume. It states the role you are targeting, the number of years of relevant experience, two or three concrete strengths and the kind of outcome you have delivered. It is not a list of adjectives and it should not repeat the whole resume.

## Tailoring without inventing

Read the job description and note the skills it repeats. If you have those skills, name them using words close to the employer's wording. If you do not, leave them out. A summary that claims skills you cannot discuss in an interview does more harm than a shorter, accurate one.

Keep numbers truthful. "Five years building reporting tools" is useful; "world-class expert" is not. Where a result depends on a team, describe your contribution plainly.

## After generating a draft

Replace every placeholder with a real value, remove any sentence that does not add information, and read the paragraph aloud. If it sounds like everyone else's summary, add one specific detail from your own work. Use the [AI Resume Summary Generator](/tools/ai-resume-summary-generator) as a starting point and the [Resume Builder](/tools/resume-builder) to place it correctly.

## A final self-check

Read the summary and then look away. Can you name the role, the experience level and one concrete strength? If not, rewrite it. Ask a colleague to read only the first two lines of the resume and tell you what job they think you want; if they guess wrong, the summary is too generic.

Keep one version for each role you apply to. Changing a single word about the target job is fine; inventing a different career history is not. Store the versions with the job title in the file name so you never send the wrong one.

Finally, check that the summary does not repeat the skills section word for word. The two parts should work together: the summary states the position, and the skills section lists the evidence.
`,
    faqs: [
      { question: "How long should a resume summary be?", answer: "Two to four lines are usually enough. Recruiters scan the top of a resume quickly." },
      { question: "Should a fresher include a summary?", answer: "Yes, if it is specific: degree, projects and the role being targeted. Avoid claiming years of experience." },
    ],
  },
  "text-translator": {
    markdown: `## What the translator does with your text

The translator sends the text you paste to a machine translation service. The primary provider is Google's translation endpoint, with MyMemory used as a fallback when the primary service is unavailable. It accepts 20 languages and rejects empty input, identical source and target languages, and text beyond the published length limit.

## Why short, complete sentences translate better

Machine translation works on context. A fragment such as "please do the needful" has no clear subject or object in another language, so the result can be misleading. Put the subject, action and object in one short sentence. Keep names, dates, numbers and currency values unchanged, and translate the surrounding sentence around them.

Idioms and culturally specific references rarely survive. If the sentence contains a proverb, rewrite the meaning in plain language before translating. For legal, medical or financial text, use the result only to understand the gist and have a qualified person confirm the final wording.

## Checking the output

Read the translation aloud. Check that negation, tense and questions survived. Compare proper nouns and numbers with the original. If two providers give different results, treat that as a signal to simplify the source sentence rather than picking the more confident-looking answer.

Use the [Text Translator](/tools/text-translator) for language translation and the [Transliteration tool](/tools/transliteration) when you only need to change script, for example Roman Hindi to Devanagari.

## Common mistakes

Pasting an entire web page into the input is rarely useful. Navigation labels, buttons and footers are not sentences, and they confuse the translation. Copy only the body text you actually need. Another mistake is translating one paragraph at a time without keeping a glossary of names and terms; the same name can then appear in three different forms across the document.

If a translation will be published, keep a short review note: who checked it, which languages were involved, and the date. That makes the next update much easier.
`,
    faqs: [
      { question: "Is the translation stored?", answer: "The text is sent to the translation provider to produce the result. The site does not keep a copy of the text you translate." },
      { question: "Why can't I translate English to English?", answer: "That request is rejected because it cannot produce a translation. Choose two different supported languages." },
    ],
  },
  "qr-code-generator": {
    markdown: `## What a QR code actually stores

A QR code is a two-dimensional barcode that encodes text, a URL or contact data. Generating it does not create a tracking link; it simply draws the same data in a scannable pattern. If you need to change the destination later, print a short redirect URL rather than the final address, because printed codes cannot be edited.

## Error correction and why it matters

QR codes include redundancy so that damaged or partially covered codes still scan. The four levels are L, M, Q and H, from least to most redundancy. Higher redundancy tolerates more damage but makes the pattern denser. For a small code on a business card, M is usually a sensible starting point; for a code that will be printed on packaging or scanned at a distance, test Q or H.

## Getting a reliable scan

Keep a clear quiet zone around the code — at least four module widths on every side. Use dark modules on a light background with strong contrast; avoid inverted colours unless your scanner is known to handle them. Print at a size appropriate for the scanning distance, then test with a phone before committing to a large print run.

QR codes are not encryption. Anyone who scans the code sees the data. Do not embed passwords or personal identifiers in a code that will be displayed publicly.

Generate a test code with the [QR Code Generator](/tools/qr-code-generator) and scan it from the final surface before printing.

## Where codes go wrong

The most common failure is too little contrast. A grey code on a coloured background may scan in perfect light and fail in a shop window. The second is a quiet zone that has been cropped by a design tool. The third is scaling a small code up from a low-resolution image, which makes the modules fuzzy rather than sharper.

If the code will be scanned from a screen, check it at the brightness and angle people will actually use. If it will be printed, ask for a proof and scan that proof — not the file on your monitor.
`,
    faqs: [
      { question: "Do QR codes expire?", answer: "A static code never expires. If it points to a URL you later remove, the code still works but the link does not." },
      { question: "Can I put a logo in the middle?", answer: "A small overlay can work if error correction is high enough, but always test the printed result." },
    ],
  },
  "gpa-to-percentage": {
    markdown: `## Why there is no single conversion rule

A GPA is a grade-point average on a scale chosen by the institution, while a percentage is a mark out of 100. There is no universal conversion: a 4.0 scale, a 10-point scale and a 5-point scale all need different treatment, and some universities publish their own formula.

## Common approaches

For a 10-point CGPA, many Indian institutions use the CBSE-style multiplier of 9.5, so 8.0 CGPA becomes 76%. For a 4.0 GPA, multiplying by 25 converts the scale directly, so 3.6 becomes 90%. These are conventions, not laws. Always check the formula printed by your board or university before submitting a converted mark.

## What to check before relying on the result

Confirm the scale of the original grade: the same number can mean very different things on different scales. Check whether the institution rounds up, down or to the nearest integer. If the result is needed for an application, quote both the original grade and the conversion formula so the reviewer can verify it.

Use the [GPA to Percentage](/tools/gpa-to-percentage) converter for a quick estimate, then confirm it against the rules of the institution that will receive it. For CGPA on a 10-point scale, the [CGPA to Percentage](/tools/cgpa-to-percentage) tool uses the more common Indian convention.

## Keeping the result defensible

Write down three things beside any converted number: the original grade, the scale it came from, and the formula used. If a reviewer questions the percentage, those three facts let you explain it in seconds. A bare converted number invites disagreement because nobody can see where it came from.

Do not round intermediate steps. Convert the full value first, then apply the rounding rule of the receiving institution. A result rounded twice can differ by a whole mark, which matters at a cutoff. Keep the unrounded value in your notes until the final submission is complete.
`,
    faqs: [
      { question: "Is 9.5 the official multiplier everywhere?", answer: "No. It is a widely used convention associated with CBSE-style grading. Your institution's rule takes precedence." },
      { question: "Can I convert a percentage back to GPA?", answer: "Only by choosing a scale and dividing accordingly. The reverse result is an estimate unless your institution publishes the inverse formula." },
    ],
  },
  "pdf-to-jpg": {
    markdown: `## What conversion changes

A PDF page can contain text, vector shapes and images. Converting it to JPG renders the page as a single bitmap image. The text is no longer selectable or editable, and the file size depends on the chosen resolution and JPEG quality.

## Choosing resolution

Resolution is measured in dots per inch. Around 150 DPI is usually enough for on-screen reading and sharing. Print work often needs 300 DPI. Higher values create larger files and take longer to render, so choose based on where the image will be used rather than taking the maximum.

## Getting clean pages

Check the page order before converting, because the output files are numbered in that order. Look for pages with transparency or very light text — a white background usually produces a cleaner result. If the PDF contains forms or annotations, confirm whether they are visible in the rendered output, since some tools only draw the page content.

Conversion does not add information. A low-resolution scan stays low resolution, and a password-protected PDF must be opened first. Keep the original PDF as the master file.

Render pages with the [PDF to JPG](/tools/pdf-to-jpg) tool, then check one page at full size before downloading all of them.

## Organising the output

Give the images a predictable name so they stay in order when you upload them elsewhere. If the document has a cover and sixty pages, a numbering gap will be obvious later but difficult to repair. Count the files after conversion and compare with the page count in the original PDF.

If you only need some pages, extract them first instead of converting everything. That keeps the image set small and avoids sharing pages you did not intend to send. Check the extracted pages before converting, because a wrong page number is easy to miss until the images are already uploaded.
`,
    faqs: [
      { question: "Can I edit text in the JPG afterwards?", answer: "No. You would need OCR to turn the image back into text." },
      { question: "Why is one page blank?", answer: "Pages that contain only form fields or annotations may render empty. Check the source PDF in a viewer first." },
    ],
  },
  "notice-period-calculator": {
    markdown: `## Calendar days versus working days

A notice period can be stated in calendar days, working days or months. Calendar days include weekends and holidays. Working days exclude them, and months depend on the date in the starting month. Mixing the two is the most common cause of a wrong last working day.

## How to read your contract

Check the exact wording first. If the contract says "30 days' notice", confirm whether company policy counts working days. Look for a clause about public holidays and whether the notice period ends on the day before the start date of the new job. When in doubt, get the date confirmed in writing by HR.

## Worked approach

Start from the day after the notice is given, count the agreed number of days, and then check the result against weekends and holidays. If the last day falls on a non-working day, ask whether the notice ends on the previous working day or the next one. Keep the calculation and the written confirmation together.

Use the [Notice Period Calculator](/tools/notice-period-calculator) to get a starting date, then verify it against your contract and company policy.

## A short checklist before you resign

Confirm the length and unit of notice, the date it begins, and how non-working days are treated. Check whether pending leave is paid out or must be taken during the notice period. Ask what happens if your last day falls on a holiday. Keep a copy of the resignation email with its timestamp.

Finally, check the handover obligations in the contract. A correct last working date is only useful if the exit paperwork is also complete. Keep the calculator result with the HR confirmation so both sides refer to the same date. If the company later revises the date, update the written record rather than relying on memory.
`,
    faqs: [
      { question: "Does the notice period include weekends?", answer: "Only if it is stated in calendar days. Working-day notice excludes weekends and usually public holidays." },
      { question: "Can I serve notice and take leave at the same time?", answer: "That depends on company policy and local law. Get written approval." },
    ],
  },
  "jpg-to-png": {
    markdown: `## JPG and PNG store images differently

JPG uses lossy compression, which discards some colour detail to reduce file size. PNG uses lossless compression and supports transparency. Converting JPG to PNG cannot restore detail that was already discarded when the JPG was created; it only avoids adding further loss.

## When the conversion helps

Use PNG when you need a transparent background, crisp text or sharp edges around shapes. Use JPG for photographs where a smaller file matters more than perfect edges. Check the result at full size: a converted photograph often becomes much larger with no visible improvement.

## Practical checks

Keep the original JPG as the master. Decide what should happen to any white area that becomes transparent. Compare file sizes before publishing, especially on a website where image weight affects loading time. For a screenshot with text, PNG usually preserves the letter edges better.

Convert a file with the [JPG to PNG](/tools/jpg-to-png) tool, then inspect the result on the background where it will actually be used.

## Comparing before you publish

Open both files at the same zoom level and look at a text edge and a smooth gradient. The PNG should not add new blur, but it will often be much larger. If the image is for a webpage, compare the file sizes after compression and keep the smaller one unless transparency or sharp edges are required.

For a logo, keep the PNG as the master and export a JPG only for contexts that cannot display transparency. That avoids repeatedly converting a JPG and compounding small losses. Name the master file clearly so nobody edits the export by mistake later. A single clear naming rule saves time when the same asset is reused across several pages. Record which format is the master so a future editor does not convert in the wrong direction.
`,
    faqs: [
      { question: "Will PNG make a blurry JPG sharp?", answer: "No. Lost detail cannot be recovered by changing format." },
      { question: "Can JPG contain transparency?", answer: "No. Converting to PNG cannot invent transparency that was never in the source." },
    ],
  },
  "ai-email-generator": {
    markdown: `## What a generated email should do

A professional email has one job per message: request a decision, share an update or confirm a next step. A generator can produce a starting paragraph, but the sender must supply the facts — names, dates, numbers and the exact ask. Without those details, the output reads like a template and gets ignored.

## Writing the input

Describe the recipient, your relationship and the outcome you want in three short sentences. Add any constraints such as a deadline or a tone (formal, brief, friendly). Do not paste confidential or personal data into the tool; write placeholders and replace them locally before sending.

## Review checklist

Check every proper noun, date and number. Remove sentences that repeat the same point. Confirm the subject line matches the body, and that the final line says what should happen next. Read the message aloud: if it sounds unlike you, rewrite it in your own words. Generated text is a draft, not a finished communication.

Use the [AI Email Generator](/tools/ai-email-generator) for a first version, then edit it before sending.

## A quick quality test

Before sending, imagine the recipient forwarding your email to a colleague with no extra context. Will they understand what is being asked and by when? If not, add the missing detail. Check that the subject line could not belong to any other email in the thread, and that the first sentence gives the reason for writing rather than a greeting that wastes space.

Keep a folder of emails that worked well in the past. Reusing their structure is more reliable than starting from a generic draft each time. Check spelling of names manually — autocorrect is especially bad with uncommon surnames and company names. Check the recipient address one last time before sending. Keep the subject short enough to read on a phone.
`,
    faqs: [
      { question: "Can AI send the email for me?", answer: "No. The tool produces text only. You review and send it yourself." },
      { question: "Is the text stored?", answer: "The tool returns the generated text in your browser. Do not paste sensitive information." },
    ],
  },
  "boq-calculator": {
    markdown: `## What a Bill of Quantities contains

A Bill of Quantities (BOQ) lists work items, their units, quantities and rates. It turns a drawing or scope into a priced document that can be compared across contractors. Each line should describe the work precisely enough that two estimators would measure the same quantity.

## How to build a reliable BOQ

Group items by trade or construction stage. Use consistent units — square metres for plaster, cubic metres for concrete, numbers for fittings. Measure from one drawing revision and record that revision on the BOQ. Add wastage as a stated percentage rather than hiding it inside a rate.

Rates are local and time-sensitive. Do not copy a rate from another city or an old project without adjusting it. Where the tool asks for a rate, enter the rate you obtained from a current supplier quote or rate schedule and record its date.

## Common errors

The most common error is mixing supply-only and supply-and-fix rates in one line. The second is double-counting an item that appears in two trades. The third is omitting preliminaries such as scaffolding, transport and waste disposal, which can be a significant share of a small project.

Use the [BOQ Calculator](/tools/boq-calculator) to total quantities and rates, then have a qualified estimator review the document before it is issued.

## Keeping revisions under control

Issue each BOQ with a version number and date. When a drawing changes, update only the affected items and mark the change explicitly; silently editing quantities makes it impossible to compare contractor bids fairly. Keep the superseded version in the project record so a later dispute can be resolved from evidence rather than memory. Record who approved each change and on what date. Keep the measurement sheets with the BOQ so quantities can be checked independently. Include the revision number on every page.
`,
    faqs: [
      { question: "Does the tool provide market rates?", answer: "No. You supply the rates; the calculator totals the BOQ." },
      { question: "Can I use it for tenders?", answer: "It produces a structured estimate. A professional should check measurements and compliance before tender issue." },
    ],
  },
  "sip-calculator": {
    markdown: `## What the SIP maturity number assumes

A Systematic Investment Plan calculator compounds a fixed monthly contribution at a constant annual rate for a chosen number of years. The result is a projection, not a promise. It assumes every instalment is made on time and that the rate does not change.

## What the result excludes

The displayed maturity value normally excludes entry or exit loads, fund management fees, taxes and inflation. A higher quoted return does not necessarily produce a higher real outcome if costs or tax change. Check the fund's factsheet for the applicable charge and use the post-cost return when comparing options.

## Using scenarios instead of one number

Run the same contribution at three rates — conservative, expected and optimistic. The spread matters more than any single figure because it shows how sensitive the plan is to an assumption you cannot control. Also check what happens if contributions stop for a year.

## A worked shape

A monthly contribution of ₹5,000 for ten years at a 12% annual rate compounded monthly produces a maturity in the range often quoted around ₹11.6 lakh under the constant-rate assumption. Change the rate or the duration and the result moves sharply; that is the point of the exercise.

Use the [SIP Calculator](/tools/sip-calculator) for the projection and the [Compound Interest Calculator](/tools/compound-interest-calculator) to see the underlying formula.

## Reading the result responsibly

Write the assumed rate next to the maturity figure every time you share it. A number without its assumption invites the reader to treat a scenario as a promise. If the projection is for a goal, work backwards: divide the target by the result for a unit contribution to see how much monthly saving the goal requires, then check whether that amount is realistic. Revisit the assumption annually; a rate that looked reasonable when you started may no longer match the fund or your risk tolerance.
`,
    faqs: [
      { question: "Are returns guaranteed?", answer: "No. Market-linked returns vary. The tool shows a scenario based on your assumed rate." },
      { question: "Does it include tax?", answer: "No. Apply the tax rules that apply to your jurisdiction and instrument separately." },
    ],
  },
  "discount-calculator": {
    markdown: `## The arithmetic of a discount

A discount percentage reduces a list price. Discount amount = list price × discount rate. Final price = list price − discount amount. A 25% discount on ₹2,000 removes ₹500 and leaves ₹1,500. The calculation is simple; the mistakes come from applying the percentage to the wrong base.

## Markup and margin are different

A 25% margin is not the same as a 25% markup. Margin is a share of the selling price; markup is a share of cost. If a product costs ₹750 and sells for ₹1,000, the gross margin is 25% of the selling price but the markup on cost is about 33.3%. Mixing the two leads to prices that quietly erode profit.

## Where discounts go wrong

Applying two successive discounts is not the same as adding them. A 20% discount followed by 10% leaves 72% of the original price, not 70%. Round only at the end; rounding each step can change the final figure. Check whether tax is applied before or after the discount, since jurisdictions differ.

## Using the result

Show the list price, discount amount and final price together so a customer can verify the number. Keep the assumptions — currency, tax treatment and validity date — beside the quote.

Use the [Discount Calculator](/tools/discount-calculator) for the arithmetic and the [Markup Calculator](/tools/markup-calculator) to check the seller's side.

## Recording the decision

Keep a short note of the list price, discount, final price and validity date for every quote you issue. When a customer asks why a price changed, the note answers it without rebuilding the calculation. It also helps you see which discount levels actually close deals rather than simply reducing revenue. Review the notes quarterly and retire offers that no longer produce results. Keep the calculation simple enough that a customer can reproduce it from the line items shown.
`,
    faqs: [
      { question: "Is 25% off the same as paying 75%?", answer: "Yes for a single discount. It is not the same as two successive discounts added together." },
      { question: "Does the tool include tax?", answer: "No. It computes the discounted price only. Add tax according to your jurisdiction." },
    ],
  },
  "png-to-jpg": {
    markdown: `## Why convert PNG to JPG

PNG is lossless and supports transparency, which makes it suitable for logos, screenshots and graphics with sharp edges. JPG uses lossy compression and is usually smaller for photographs. Converting a PNG to JPG reduces file size for photo-like images but removes transparency and can soften text.

## Before you convert

Decide what should replace transparent pixels — usually white or a brand background colour. Check the image at full size afterwards: thin lines and small text are the first things to degrade. Keep the PNG as the master file so a later edit does not start from a compressed copy.

## Choosing quality

Higher JPEG quality keeps more detail but creates a larger file. Start at a high setting, then reduce only until the size target is met. Very low settings produce blocking artefacts around text edges, which look worse than a moderately larger file.

## When to stay with PNG

If the image needs transparency, crisp lettering or editable flat colours, keep PNG. Many modern sites also accept WebP; compare formats before committing to one.

Convert a test copy with the [PNG to JPG](/tools/png-to-jpg) tool and inspect it on the actual background where it will appear.

## Naming and storage

Keep the converted file beside the master with a clear suffix, so nobody accidentally edits the compressed version as the source. If several sizes are needed, generate each from the PNG master rather than converting an existing JPG again; repeated lossy passes degrade the image even when the file looks unchanged at a glance. Compare file sizes before publishing; a smaller file is only better if the image still looks right. If the original PNG came from a screenshot, consider trimming empty space first — a smaller canvas often saves more than changing format. Check the dimensions before export so you do not upscale a small image by accident.
`,
    faqs: [
      { question: "Will JPG make my image smaller?", answer: "Usually for photographs. A simple flat-colour PNG may already be smaller." },
      { question: "Can transparency be kept?", answer: "No. JPG does not support an alpha channel. Choose a background colour first." },
    ],
  },
  "time-calculator": {
    markdown: `## Adding and subtracting time

Time calculations use base 60, not base 100. Adding 90 minutes to 14:40 gives 16:10, not 15:130. When the minutes exceed 59, carry one hour; when they go below zero, borrow an hour. Durations spanning midnight require a day boundary as well.

## Time zones and daylight saving

A clock time without a zone is ambiguous. 09:00 in London and 09:00 in Mumbai are different instants. For events across regions, store an absolute instant and convert for display. Around daylight-saving changes, some local times do not exist or occur twice; use a time-zone-aware library rather than manual arithmetic.

## Common mistakes

Mixing a duration with a clock time is the most frequent error. "2 hours" is a duration; "14:00" is a point in time. Another mistake is treating a 24-hour clock as decimal: 16:30 is not 16.3 hours. Round only the final display value, not the intermediate steps.

## Worked example

Start at 08:45, add 2 hours 30 minutes, then subtract 45 minutes. 08:45 + 2:30 = 11:15; 11:15 − 0:45 = 10:30. Carrying and borrowing keep the result correct.

Use the [Time Calculator](/tools/time-calculator) for the arithmetic and the [Date Calculator](/tools/date-calculator) when days and months are involved.

## Scheduling across days

When a calculation crosses midnight, write both the clock time and the date in the result. "23:30 + 90 minutes" is 01:00, but 01:00 of the following day. Dropping the date is a small omission that causes missed meetings and incorrect shift records, so make the day boundary explicit in any note you keep. When planning shifts, also record the time zone if the team works across regions. Double-check the result once by counting forward from the start time; a second method catches most carry errors. For a long list of shifts, keep a running total in minutes and convert to clock time only at the end.
`,
    faqs: [
      { question: "Does the tool handle time zones?", answer: "It performs clock arithmetic. For cross-region scheduling, use a time-zone-aware calendar." },
      { question: "What about 24-hour shifts?", answer: "Treat the day boundary explicitly so the date changes correctly." },
    ],
  },
  "percentage-calculator": {
    markdown: `## The three common percentage questions

Most percentage tasks are one of three forms: find a percentage of a number, find the percentage change between two numbers, or find the difference between two numbers as a share of their average. Each uses a different denominator, which is why results are often confusing.

## Formulas

**Percent of a value:** result = value × percentage ÷ 100. Twenty percent of 500 is 100.
**Percentage change:** (new − old) ÷ |old| × 100. A rise from 200 to 250 is 25%.
**Percentage difference:** |a − b| ÷ ((a + b) ÷ 2) × 100. This is used when neither value is a clear baseline.

## Choosing the right denominator

Percentage change needs an original value. If you say "prices rose 20%" you must mean relative to a stated starting price. Percentage difference is symmetric and is useful when comparing two estimates, but it can mislead if one number is clearly the reference.

## Rounding and signs

Keep full precision until the final step. Rounding an intermediate 12.46% to 12% before using it can change the answer. A negative result means a decrease; show the sign rather than hiding it.

Use the [Percentage Calculator](/tools/percentage-calculator) for all three forms and the [Discount Calculator](/tools/discount-calculator) when applying a percentage to a price.

## Presenting the result

State both the raw numbers and the final percentage. "Revenue went from ₹40 lakh to ₹50 lakh, an increase of 25%" is far clearer than "revenue grew 25%". Include the period and the unit so the figure remains meaningful when read months later. If the base is small, a large percentage can represent a tiny absolute change, so show both before drawing a conclusion. Round the displayed percentage to one decimal place unless the audience needs more precision; extra digits suggest an accuracy the inputs may not have.
`,
    faqs: [
      { question: "Why do two calculators give different percentage differences?", answer: "One may use the original value as denominator while the other uses the average." },
      { question: "Can the denominator be zero?", answer: "No. Division by zero is undefined; the tool reports an error rather than a misleading number." },
    ],
  },
  "gst-invoice-generator": {
    markdown: `## What a GST invoice must show

A tax invoice records a supply and the tax charged on it. It normally identifies the seller and buyer, a sequential invoice number and date, a description of the goods or services, quantities, rates, taxable value and the applicable tax components. The exact required fields depend on jurisdiction and on whether the parties are registered.

## Rates are inputs, not defaults

Tax rates differ by category and can change. Do not assume a single standard rate for every line. The generator asks you to enter the applicable rate for each item, so the responsibility for selecting the correct rate stays with the issuer. Record the date on which you checked the rate.

## Common errors

Using the same invoice number twice, omitting the buyer's identifying details, and mixing taxable and exempt items on one line are frequent problems. Rounding each tax line separately can make the total differ from the tax computed on the full taxable value; choose one rounding rule and apply it consistently.

## Before issuing

Check the sequential numbering, the date, the tax components and the final total. Keep a copy of the issued invoice and any credit or debit note linked to it.

Use the [GST Invoice Generator](/tools/gst-invoice-generator) for the structure, then verify the tax treatment with a qualified adviser for your jurisdiction.

## Keeping records

Number invoices sequentially without gaps; missing numbers raise questions during an audit. Store the issued PDF together with the order or delivery note that proves the supply. If you issue a credit note against an invoice, link it to the original number rather than creating a fresh sequence. Review the format whenever the tax authority publishes a change. Keep a dated copy of the rules you relied on so the treatment can be explained later. Check that the invoice number, date and taxable value appear clearly on the final PDF, since these are the first fields a reviewer looks for.
`,
    faqs: [
      { question: "Does the tool set the tax rate?", answer: "No. You enter the rate that applies to your supply." },
      { question: "Is a generated invoice legally valid?", answer: "It depends on local law and the details you enter. Have your accountant review the format." },
    ],
  },
  "construction-cost-calculator": {
    markdown: `## How a construction estimate is built

An estimate starts with quantities: area, volumes, counts and durations. Each quantity is multiplied by a current unit rate, then preliminary costs, contingencies and taxes are added. The result is a range, not a single guaranteed number, because rates and site conditions vary.

## Keeping the estimate auditable

Use one drawing revision for all measurements and record it. Separate materials, labour, equipment and preliminaries so a reviewer can see where a change occurred. Write down the source and date of every rate. A rate copied from an old project without a date is not evidence.

## Where estimates fail

The biggest failure is omitting site-specific work: excavation conditions, access constraints, temporary services and waste disposal. The second is treating a contingency as a hidden percentage rather than a stated risk allowance. The third is ignoring design changes, which invalidate quantities silently.

## Scenario planning

Prepare a base estimate, a conservative case and an optimistic case. Compare them with a recent project of similar scope as a sanity check. If the three numbers are far apart, collect better quantities before committing budget.

Use the [Construction Cost Calculator](/tools/construction-cost-calculator) for a first pass and the [BOQ Calculator](/tools/boq-calculator) for line-item detail. A qualified estimator should review anything used for a contract.

## Reviewing after completion

Compare the final cost with the base estimate and record the reasons for each variance. Was a quantity wrong, did a rate change, or did the scope grow? That record becomes the most useful input for the next estimate, because it replaces guesswork with project-specific evidence. Record both planned and actual quantities so the next estimate starts from measured reality rather than a rounded memory. Note which assumptions changed, because a rate rise and a scope increase need different management responses. Keep the estimate and the final account in the same folder for the next project review.
`,
    faqs: [
      { question: "Does the tool provide current market rates?", answer: "No. You supply local rates from current quotes or schedules." },
      { question: "Can this replace a professional estimate?", answer: "No. It is a structured first-pass model for comparing scenarios." },
    ],
  },
  "url-encoder": {
    markdown: `## Why URLs need encoding

A URL can carry only a limited set of characters safely. Spaces, non-ASCII letters and characters such as "&" or "?" have special meanings. Encoding replaces unsafe characters with a percent sign followed by two hexadecimal digits — a space becomes %20.

## Encoding a value, not a whole URL

Encode the **value** of a query parameter before joining it to the URL, not the entire URL. If you encode the whole string, the separators "?" and "&" are also encoded and the link breaks. For example, encode "a b&c" to "a%20b%26c", then place it after "?q=".

## Decoding safely

Decoding converts percent-escapes back to characters. Treat decoded text as untrusted input: do not inject it into HTML without escaping, and do not assume it is a valid URL. A double-encoded value will need two passes, which usually signals an upstream bug.

## Common mistakes

Using "+" where "%20" is expected, encoding an already-encoded string, and forgetting that different parts of a URL have different rules. Path segments, query values and fragments are not interchangeable.

Use the [URL Encoder](/tools/url-encoder) and [URL Decoder](/tools/url-decoder) to check a value before putting it into a link or an API request.

## Testing the result

Paste the finished URL into a browser address bar and check that the receiving page shows the intended value. Log or display the decoded parameter in your application during testing so you can see exactly what arrived. A link that looks correct but delivers a mangled value is usually an encoding bug at the source, not a server problem. Test with values containing spaces, ampersands and non-ASCII characters before shipping the feature. Document which layer performs the encoding so the next developer does not encode the same value twice. Add a test case with a plus sign, since it is a frequent source of confusion.
`,
    faqs: [
      { question: "Is %20 the same as +?", answer: "In query strings many servers treat them alike, but %20 is the literal space escape and is safer." },
      { question: "Can I encode a full URL?", answer: "Encode each component separately instead; encoding separators breaks the URL." },
    ],
  },
  "pdf-splitter": {
    markdown: `## When to split a PDF

Splitting extracts a page range into a new file. It is useful before sending only relevant pages, reducing a large upload, or repairing a document with a bad page in the middle. Splitting does not improve the quality of the pages; it copies them.

## Choosing a page range

Ranges are inclusive and use the page numbering shown in the document viewer. Enter "1-3, 5, 7-9" to keep pages one, two, three, five and seven through nine. Check the total page count first, because a request for page 20 in a 12-page file cannot be satisfied.

## What to check afterwards

Open the output and count the pages. Check that the order matches the range you requested and that rotated pages kept their orientation. If the source has form fields or annotations, confirm whether they survived the split — some tools copy only the visible page content.

## Privacy note

The split runs in your browser where possible, so the file does not need to be uploaded. Keep the original as the master and give the output a meaningful name that includes the range.

Use the [PDF Splitter](/tools/pdf-splitter) for the extraction and the [PDF Merger](/tools/pdf-merger) to reassemble edited parts later.

## Naming the output

Include the source document name and the page range in the output filename. "report-pages-1-3.pdf" is easier to find months later than "split.pdf". If several people work on the same document, add a date or version so nobody overwrites an earlier extraction. Check the extracted file in a viewer before sending it, because a wrong range is easy to miss in a file list. Keep the split output read-only if it will be shared widely, so a quick edit does not create an untracked version. Compare the file size with the source as a sanity check that pages were copied, not re-rendered.
`,
    faqs: [
      { question: "Does splitting reduce quality?", answer: "No. Pages are copied, not re-rendered." },
      { question: "Can I extract non-consecutive pages?", answer: "Yes. Use a comma-separated list of pages and ranges." },
    ],
  },
  "pdf-page-extractor": {
    markdown: `## Extracting selected pages

Page extraction creates a new PDF from specific pages of an existing document. Unlike a split by range, extraction is usually used for a short list of non-consecutive pages — for example pages 2, 7 and 11 from a report.

## Entering page numbers

Use the page numbers shown by your PDF viewer, starting at one. Separate entries with commas. Check the source document's total page count before extracting, and remember that a cover page may or may not be counted differently by different viewers.

## Verifying the result

Open the extracted file and compare each page with the source. Check page order, orientation and any annotations that matter. If the output is for a formal submission, confirm that the required pages are complete and that no blank page was inserted.

## Why extraction helps

Sending a 200-page report when only three pages are relevant wastes the recipient's time and may expose information you did not intend to share. Extraction keeps the review focused. It is not a redaction tool — text on a kept page remains fully readable.

Use the [PDF Page Extractor](/tools/pdf-page-extractor) for a small page list and the [PDF Splitter](/tools/pdf-splitter) for continuous ranges.

## Record the source

Keep a note of the original filename and the exact pages extracted. When someone asks where a figure came from, the note plus the source PDF answers it. If the source is revised, re-extract rather than editing the extracted copy by hand. Verify the page count after extraction to confirm the requested list was applied exactly. If several people need different page sets, keep one master PDF and produce each set from it instead of extracting from an already-extracted file. Mark the extracted copy with the date so its origin stays clear in shared folders. Check the first and last page visually after extraction.
`,
    faqs: [
      { question: "Does extraction delete content from the original?", answer: "No. The original file is unchanged; a new file is created." },
      { question: "Can it remove confidential text on a page?", answer: "No. Use a proper redaction tool for that." },
    ],
  },
  "date-calculator": {
    markdown: `## What a date calculation actually involves

A date calculator answers two different kinds of questions. The first is a duration: how many days, weeks or months between two dates. The second is a projected date: what date falls 90 days after a given start. Mixing the two produces confident-looking but wrong answers.

## Inclusive and exclusive counting

If a contract says "30 days from 1 January", the result depends on whether 1 January is counted. Business convention usually excludes the start day and lands on 31 January; inclusive counting lands on 30 January. State the convention beside the result. Courts and agencies may define it differently, so a written agreement should say exactly which day is the first.

## Months are not fixed-length units

Adding one month to 31 January cannot produce 31 February. Implementations either clamp to the last day of the target month or carry the extra days forward. Both are defensible, but they give different results. Check which rule your tool uses before relying on a monthly deadline. Leap years add a similar edge case for 29 February.

## Working days and holidays

Calendar days include weekends and public holidays; working days exclude them. A 15-working-day notice period is not the same as a 15-calendar-day one. Apply the holiday list of the relevant jurisdiction, not a generic weekend rule, because public holidays differ by country and state.

Use the [Date Calculator](/tools/date-calculator) for durations and the [Age Calculator](/tools/age-calculator) when the result must be expressed in years, months and days.

## Recording the result

Write both dates in the same format, preferably ISO 8601 (YYYY-MM-DD), so a reader in another country does not confuse 03/04 with 4 March or 3 April. Keep the counting convention next to the answer: "exclusive start, inclusive end" removes the most common dispute. For recurring deadlines, store the rule rather than the computed date, then regenerate the date for each period. A rule survives daylight saving and calendar changes; a hard-coded date does not.
`,
    faqs: [
      { question: "Are both end dates included?", answer: "The tool states its counting rule. For legal deadlines, confirm the rule in the governing document." },
      { question: "Does it know public holidays?", answer: "Calendar-day mode does not. Use working-day mode with the correct jurisdiction in mind." },
    ],
  },
  "salary-calculator-career": {
    markdown: `## What a salary estimate includes

A salary calculator turns an annual package into a monthly take-home estimate. The gap between the two is made of statutory deductions, tax and voluntary contributions. A useful estimate lists each component so the reader can see where the money went.

## Common components

Start with gross salary. Subtract the employee's share of provident fund or pension contributions, professional tax where applicable, and income tax based on the chosen regime. Health insurance and other premiums may be deducted at source. The remaining amount is the approximate net pay.

## Regime choice changes the answer

Under India's tax system, the old regime allows many deductions while the new regime uses lower rates with fewer deductions. A salary tool should let you compare both rather than assuming one. The correct choice depends on your actual 80C, 80D, HRA and home-loan deductions — not on a rule of thumb.

## Assumptions to record

Write down the financial year, the regime, whether the standard deduction was applied, and the monthly or annual basis of every figure. Tax rates and rebate limits change; an undated result is hard to defend later. Rounding should happen at the end, not on each component.

Use the [Salary Calculator](/tools/salary-calculator) for take-home pay and the [Income Tax Calculator](/tools/income-tax-calculator) to compare regimes with your own deductions.

## Comparing offers

Two salary numbers are not comparable until you know what they include. Check whether the figure is cost to company or gross pay, whether variable pay is guaranteed, and what statutory deductions the employer assumes. A slightly lower package with a smaller tax burden can leave more in the bank. Recompute both offers with the same assumptions and the same financial year before deciding. Keep the calculation with the offer letter for reference. Update it if the variable pay assumptions change.
`,
    faqs: [
      { question: "Is the result my exact net pay?", answer: "It is an estimate. Payroll may include employer-specific components and timing differences." },
      { question: "Does it include professional tax?", answer: "Only if you enter it. Rates vary by state in India." },
    ],
  },
  "markup-calculator": {
    markdown: `## Markup and margin are not the same number

Markup is a percentage of cost. Margin is a percentage of selling price. A product that costs ₹750 and sells for ₹1,000 has a markup of about 33.3% on cost and a gross margin of 25% of the selling price. Both describe the same ₹250 difference, but only one is correct in a given sentence.

## Choosing the right one

Use markup when you are building a price from a known cost. Use margin when you are reporting profitability against revenue. Many pricing mistakes come from applying a margin percentage to cost — a 25% margin requires a selling price of ₹1,000 for a ₹750 cost, not ₹937.50.

## Worked example

Target margin 25%, cost ₹750. Selling price = cost ÷ (1 − margin) = 750 ÷ 0.75 = ₹1,000. Gross profit is ₹250, which is 25% of the selling price. If you instead add 25% of cost you get ₹937.50, and the actual margin is only 20%.

## Check before quoting

Confirm whether your audience means markup or margin when they say "25%". Record the base in the quote: "25% margin on selling price" removes ambiguity. Include taxes and shipping separately so the profit calculation is not distorted.

Use the [Markup Calculator](/tools/markup-calculator) to build a price and the [Profit Margin Calculator](/tools/profit-margin-calculator) to check the result.

## Checking a quote

Before issuing a quote, compute the margin from the final selling price, not from the cost. Include freight, packaging and any commission in the cost if you must absorb them. If a customer asks for a discount, work out the new margin before agreeing — a small discount can erase most of the profit on a thin-margin item. Record the approved margin floor so sales do not have to guess. Review it when input costs move.
`,
    faqs: [
      { question: "How do I convert markup to margin?", answer: "Divide the markup by one plus the markup expressed as a decimal." },
      { question: "Which figure should I report to investors?", answer: "Gross margin as a share of revenue is the usual convention." },
    ],
  },
  "pdf-rotator": {
    markdown: `## Why pages appear sideways

A PDF stores each page with a rotation attribute. A page can look correct in one viewer and sideways in another if the viewer ignores that attribute. Rotating changes the attribute or the page content depending on the tool, so it is worth checking the result in more than one viewer.

## Choosing an angle

Ninety degrees fixes a page scanned in the wrong orientation. One hundred and eighty degrees is usually needed for a document fed through the scanner upside down. A custom angle is rarely appropriate for text pages, because even a small tilt makes reading uncomfortable.

## Order of operations

Rotate before merging or extracting pages. If a page is rotated after extraction, the extraction may have copied the unrotated content. Check the page order and orientation after every step, especially when a mix of portrait and landscape pages is involved.

## Keeping the original

Rotation is a content change when saved to a new file. Keep the source PDF as the master and give the output a clear name such as "report-rotated.pdf". If the document has form fields or signatures, confirm they remain in place after rotation.

Use the [PDF Rotator](/tools/pdf-rotator) for the adjustment and the [PDF Splitter](/tools/pdf-splitter) if only a few pages need it.

## Before distributing

Open the rotated file in the viewer your recipients are most likely to use. Check a page with a table and a page with an image, since orientation problems are often most visible there. If the document will be printed, export a proof and confirm the page is upright on paper, not only on screen. Keep the unrotated master for future edits. Record which pages were rotated so the change can be undone precisely if needed. Verify the page count is unchanged after saving. Check a page with embedded links as well.
`,
    faqs: [
      { question: "Does rotation affect text?", answer: "It changes orientation, not wording. Searchable text should remain searchable." },
      { question: "Can I rotate only one page?", answer: "Extract that page first, rotate the copy, then merge it back." },
    ],
  },
  "json-validator": {
    markdown: `## What valid JSON requires

JSON is a strict format. Keys and string values use double quotes, objects use curly braces, arrays use square brackets, and elements are separated by commas. A trailing comma after the last item is invalid, even though many JavaScript object literals allow it. A single quote around a key is also invalid.

## Reading an error message

A validator usually reports the line and column where parsing stopped. The actual mistake is often just before that point: a missing comma, an unclosed bracket or an extra quote. Fix the earliest reported error first, then validate again — later errors are frequently consequences of the first one.

## JSON versus JavaScript

JSON cannot contain comments, functions, undefined values or trailing commas. Dates and numbers are plain values; a date is just a string unless your application parses it. Large integers may lose precision in JavaScript, so check values above the safe integer limit when working with identifiers.

## Before using the result

Validate data at the boundary of an application, not only in a development tool. Surface the error to the user in plain language instead of showing a raw parser stack. Keep a representative valid and invalid sample in your test suite.

Use the [JSON Validator](/tools/json-validator) to check a snippet and the [JSON Formatter](/tools/json-formatter) to read it comfortably afterwards.

## Working with APIs

When an API rejects a payload, validate the exact string you sent, not the object you think you sent. Serialisation often changes dates, numbers or key order. Check the content type header as well: a valid JSON body sent as plain text will still be rejected. Log the raw request during debugging, then remove the log before release so sensitive values are not retained. Validate again after serialisation, not only before it. Keep a minimal valid example beside the schema for future reference.
`,
    faqs: [
      { question: "Why does my JSON fail in one tool but work in another?", answer: "Some tools accept comments or trailing commas. Strict JSON does not." },
      { question: "Can JSON store numbers larger than 2^53?", answer: "They are parsed as numbers in JavaScript and may lose precision. Store them as strings." },
    ],
  },
  "lorem-ipsum-generator": {
    markdown: `## What placeholder text is for

Placeholder text lets a designer judge spacing, line length and rhythm without waiting for final copy. Lorem ipsum is a scrambled passage derived from Latin by Cicero. It has no useful meaning, which is exactly why reviewers focus on layout rather than reading.

## When to use it

Use it in wireframes, template previews and demos where the final words are not ready. Generate roughly the length the real content will have; a single short word cannot reveal how a paragraph wraps. Test headings and list items separately from body text because their line lengths differ.

## When not to use it

Never ship placeholder text to production. It offers no value to readers, weakens search visibility and makes a site look unfinished. For accessibility testing, use real sentences so screen-reader behaviour is realistic. For multilingual layouts, use sample strings of similar length to the target language.

## Alternatives

If the real copy exists but is short, use it. A short, meaningful sentence is more useful than a long block of filler. For tables and forms, use structured sample data that resembles the eventual values.

Generate sample paragraphs with the [Lorem Ipsum Generator](/tools/lorem-ipsum-generator), then remove every placeholder before the page is published.

## Design checks worth doing

Test a paragraph at the real font size and column width, not at a zoom level that hides wrapping problems. Check how the text behaves in dark mode and at 200% zoom. If a layout only works with short placeholder words, it will fail with real content — replace the sample early with a sentence from the intended copy. Keep the final copy length as the reference for future templates. Remove every placeholder from the published page before review. Check headings and list items too, not only body paragraphs. Leave no lorem text in navigation labels.
`,
    faqs: [
      { question: "Is lorem ipsum bad for SEO?", answer: "A page whose main content is placeholder text offers little value to readers or search engines." },
      { question: "Can I customise the length?", answer: "Yes. Choose paragraphs or words so the sample fits the space you are designing." },
    ],
  },
  "interview-question-generator": {
    markdown: `## How to practise with generated questions

A question generator gives you a broad list, not a prediction of the interview. Its value is in revealing gaps: topics you cannot answer in a clear, specific way. Use it to build a practice plan rather than to memorise scripts.

## Building a question set

Start with the job description and note the skills it repeats. Ask for questions across three buckets: behavioural ("tell me about a time"), technical ("how would you approach") and role context ("why this position"). Keep the set to a manageable size and rotate through it over several days.

## Practising the answer

Answer aloud in about two minutes. Structure the response with a short context, the action you took and the result. If you cannot name a result, choose a different example. Record yourself once and listen for filler words and vague claims.

## What not to do

Do not memorise a perfect answer word for word; interviews are conversations and a rehearsed monologue sounds brittle. Do not invent achievements. If a question exposes a genuine gap, prepare an honest answer about how you would learn the skill.

Use the [Interview Question Generator](/tools/interview-question-generator) to build the list and the [AI Cover Letter Generator](/tools/ai-cover-letter-generator) to connect your examples to the role.

## After each practice round

Write down the questions you could not answer and turn them into a short learning list. Practise the same question again a few days later; if the second answer is clearer, the gap is closing. Research the company's recent work before the interview so you can ask a question that cannot be answered by reading the job description. Good questions are part of the assessment. Keep a short note of what you asked so you do not repeat it in a second round. Prepare one question about the team's current challenges.
`,
    faqs: [
      { question: "Will these be the actual interview questions?", answer: "No. They are practice prompts based on common patterns and the role you enter." },
      { question: "How many should I practise?", answer: "Enough to cover the common questions and your likely technical area with real examples." },
    ],
  },
  "ai-paraphraser": {
    markdown: `## What paraphrasing changes

Paraphrasing restates an idea in different words while keeping the meaning. It is useful for clarity, tone and avoiding accidental repetition. It is not a way to make copied work look original — the underlying idea and structure still belong to the source.

## Choosing a style

A formal style suits reports and client emails. A casual style suits internal messages and social posts. A creative style can help with headlines but often changes nuance, so check the result carefully. Run the same paragraph through two styles and compare which one preserves your intent.

## Review before using the text

Check proper nouns, numbers and negations first; these are the details most likely to change. Read the output aloud. If a sentence now says something you did not mean, rewrite it yourself. For academic or professional work, follow the institution's rules on AI assistance and cite the original source where required.

## Avoiding repetitive output

Paraphrase short passages rather than whole documents. Long inputs produce inconsistent tone. Keep a small glossary of terms that must not change so brand names and technical terms stay stable across versions.

Use the [AI Paraphraser](/tools/ai-paraphraser) for a draft, then edit it in your own voice.

## Keeping a consistent voice

If several people write for the same publication, agree on a small style sheet with preferred terms and a tone example. Feed the same short sample to the tool each time so the output starts from a consistent baseline. A single clear voice is more valuable than variety for its own sake, especially in support and documentation content. Re-read the result beside the original once before publishing anything. Discard a draft that changes your meaning, however fluent it sounds. Keep the version that preserves your own phrasing best. Check the opening and closing sentences most carefully.
`,
    faqs: [
      { question: "Is paraphrased text automatically original?", answer: "No. Originality depends on the idea and added value, not just different words." },
      { question: "Can I use it for academic work?", answer: "Only within your institution's rules, with proper attribution and your own review." },
    ],
  },
  "age-calculator": {
    markdown: `## How exact age is calculated

Age in completed years is the number of birthdays that have passed. Months are counted from the most recent birthday, and days from the most recent monthly anniversary. Because months have different lengths, the calculation must borrow days from the previous month when the birth day is later than the reference day.

## Leap-day edge cases

A person born on 29 February does not have a calendar birthday in non-leap years. Different systems treat the anniversary as 28 February or 1 March. There is no universal answer; use the rule required by the organisation asking for the age.

## Time zones and dates

A birth time close to midnight can shift the birth date between time zones. For official records, use the date on the certificate rather than a converted instant. Total days lived are approximate without an exact birth time; report them as a day count, not an exact duration.

## Common mistakes

Counting only years ignores the months and days that many forms require. Treating "29 February to 28 February" as a full year is another frequent error. Round down to the last completed unit, never up.

Use the [Age Calculator](/tools/age-calculator) for the breakdown and the [Date Calculator](/tools/date-calculator) for plain day differences.

## Forms and records

When a form asks for age, give the completed years, not a rounded figure. Attach the reference date if the form is about eligibility on a specific day. Schools, insurers and government schemes often use different cut-off rules, so the same person can be eligible in one context and not another. Keep the birth date from the official record rather than a remembered approximation. Check the reference date printed on any form before calculating. Store the result with that date so it remains verifiable later. Recalculate if the reference date changes.
`,
    faqs: [
      { question: "Why do two tools show different ages?", answer: "They may use different leap-day rules or time-zone assumptions." },
      { question: "Is the day count exact?", answer: "Only to the day. Without a birth time, an exact hour-level duration is not knowable." },
    ],
  },
  "uuid-generator": {
    markdown: `## What a UUID identifies

A UUID is a 128-bit identifier written as eight hexadecimal groups. It lets systems create records independently without coordinating a central counter. That is why UUIDs are common in distributed databases, API request IDs and client-generated records.

## Choosing a version

Version 4 UUIDs are randomly generated and are the default choice for most applications. Version 1 embeds a timestamp and machine identifier, which preserves creation order but can reveal more information. Version 5 derives an identifier from a name and namespace, so the same input always yields the same UUID.

## Security limits

A UUID is an identifier, not a secret. It does not replace a password, reset token or API key. Random version 4 values are hard to guess, but they are often visible in URLs and logs, so authorisation must still be enforced on the server.

## Practical checks

Use the same text form everywhere — uppercase and lowercase are both valid, but mixed storage causes duplicate-looking records. Do not shorten a UUID unless every system agrees on the shorter encoding. Store it as a string or native UUID type, never as a floating-point number.

Generate a test identifier with the [UUID Generator](/tools/uuid-generator).

## In logs and databases

Include a UUID in log lines when you need to follow one request across services, but do not treat it as an authentication credential. Index the column if you query by it often. If you expose UUIDs in public URLs, remember that they can be collected and correlated; keep sensitive records behind authorisation checks. Rotate identifiers only when the system design requires it, and update every reference together. Test that generated values are accepted by every consumer. Validate the format before storing it in production records. Treat generated values as opaque strings everywhere. Never parse them as numbers or integers.
`,
    faqs: [
      { question: "Can two UUIDs collide?", answer: "A version 4 UUID has 122 random bits, so collisions are astronomically unlikely in ordinary systems." },
      { question: "Should I use a UUID as a password reset token?", answer: "No. Use a dedicated high-entropy token with expiry and one-time use." },
    ],
  },
  "ai-cover-letter-generator": {
    markdown: `## What a cover letter must do

A cover letter connects your experience to a specific role. It is not a repeat of the resume and it should not describe the company in words copied from its homepage. One clear paragraph about why this role fits your work is more useful than three generic paragraphs.

## Writing the input

Provide the job title, company, your current or most recent role, and two concrete examples with results. Add the tone you want — formal for traditional industries, direct for startups. Do not paste confidential details or personal data about other people into the tool.

## Review before sending

Check the company name, role title and every number. Replace any sentence that could apply to any company with a specific reference from the job description. Keep the letter to one page. If a claim sounds impressive but you cannot discuss it in an interview, remove it.

## Common mistakes

Using the same letter for ten applications, opening with "I am writing to apply", and ending without a next step are the most common problems. Close with a simple line about being available to discuss the role.

Use the [AI Cover Letter Generator](/tools/ai-cover-letter-generator) for a first draft and the [Interview Question Generator](/tools/interview-question-generator) to prepare for the conversation that follows.

## Keeping applications organised

Save a separate version for each role with the company and date in the file name. Note which examples you used so you can expand them in an interview. After a rejection, ask for feedback where it is offered and update the letter rather than reusing the same text unchanged for the next application. Keep each version dated so you can see how your examples improved. Review the final PDF before uploading it to a portal. Confirm the file name matches the role and company.
`,
    faqs: [
      { question: "Can the tool apply on my behalf?", answer: "No. It produces text only; you review and send it." },
      { question: "How long should the letter be?", answer: "One page with a specific opening, two examples and a clear close." },
    ],
  },
  "simple-interest-calculator": {
    markdown: `## The simple interest formula

Simple interest is calculated only on the original principal. The formula is SI = P × r × t, where P is principal, r is the annual rate as a decimal and t is time in years. The final amount is P + SI. A deposit of ₹10,000 at 10% for two years earns ₹2,000 and returns ₹12,000.

## Units matter

The rate and the time period must use the same unit. If the rate is annual, convert months to years by dividing by 12 and days by the day-count convention in use. Mixing a monthly rate with years is a common source of large errors.

## When simple interest applies

Short-term instruments and some loans quote simple interest. Long-term deposits usually compound, where interest is earned on previous interest. Comparing a simple-interest quote with a compounding quote requires converting both to an effective annual rate.

## Assumptions to record

Note whether the calculation uses a 365- or 360-day year, whether tax is included, and whether the rate is fixed. Rounding should happen once, at the end. A result shown without these assumptions cannot be reproduced reliably.

Use the [Simple Interest Calculator](/tools/simple-interest-calculator) for the arithmetic and the [Compound Interest Calculator](/tools/compound-interest-calculator) to see how much compounding changes the outcome.

## Comparing quotes

Ask the lender or issuer whether the quoted rate is simple or compounded and over what period. Two offers with the same headline rate can differ materially when interest is added to the principal each month. Write the day-count convention into your comparison sheet so a 360-day quote is not silently compared with a 365-day one. Show the interest amount separately from the principal in the final comparison. Keep the assumed rate visible beside both figures. Recompute when the term changes, not just when the rate changes. Keep the day-count rule in the note.
`,
    faqs: [
      { question: "Is simple interest better than compound?", answer: "For a borrower it can be cheaper; for a saver it usually earns less. It depends on the rate and term." },
      { question: "Does the tool include tax?", answer: "No. Apply the tax rules for your jurisdiction and instrument separately." },
    ],
  },
  "unit-converter": {
    markdown: `## Why unit conversion fails

Most conversion errors are not arithmetic mistakes. They come from converting the wrong quantity: length to area, mass to weight, or a temperature difference to an absolute temperature. A converter can only apply a factor you give it; it cannot know which physical quantity you meant.

## Common families

Length uses a single factor (1 inch = 2.54 cm exactly). Area and volume use the square or cube of that factor, which is why 1 square inch is 6.4516 square centimetres, not 2.54. Mass and weight are different physical quantities, although everyday language treats them as the same; a kilogram measures mass, a newton measures force.

## Temperature is different

Celsius and Fahrenheit have different zero points, so a simple multiplier is wrong. Convert a temperature with the offset formula, but convert a *difference* in temperature without the offset. A rise of 10 °C is a rise of 18 °F, while 10 °C as a temperature is 50 °F.

## Checking the result

Write the source unit, target unit and factor beside the answer. Check that the magnitude makes sense: a person's height in millimetres should be a four-digit number, not three. Round only at the end, and keep extra precision for scientific work.

Use the [Unit Converter](/tools/unit-converter) for straightforward factors and the [Percentage Calculator](/tools/percentage-calculator) when the relationship is a share rather than a physical unit.

## In practice

Keep a small table of the factors you use most often, together with their source. For engineering work, state whether a measurement is at a stated temperature and pressure, because volume depends on both. When a result will be used by someone in another country, write the unit in full rather than an abbreviation that may mean something else locally. Keep the conversion factor next to the result so the step can be checked later.
`,
    faqs: [
      { question: "Is 1 kg the same as 1 litre?", answer: "Only for water near a specific temperature and pressure. In general, mass and volume need density to relate them." },
      { question: "Why do area conversions use squared factors?", answer: "Area has two dimensions, so the length factor is applied twice." },
    ],
  },
  "json-minifier": {
    markdown: `## What minification changes

Minifying JSON removes whitespace and optional formatting while keeping the same data. It does not encrypt or compress the values in a meaningful way; it only reduces the number of characters. The result is harder for a human to read but often cheaper to transmit.

## What must stay the same

A minifier must preserve key order where the consumer relies on it, keep number precision, and escape strings correctly. Removing a trailing comma is valid JSON cleanup; changing 1.0 to 1 may matter to a consumer that inspects types. Be careful with very large integers in JavaScript, which can lose precision when parsed.

## When to minify

Minify at the point of delivery, such as an API response or a build artifact, and keep a formatted source for humans. Do not minify a configuration file that people edit by hand — a single-line file is difficult to review in a version-control diff.

## Verifying the output

Parse the minified text and compare it with the original object. Check string values containing quotes, backslashes and non-ASCII characters. Keep a formatted copy beside the minified one so a future change does not have to be made on one long line.

Use the [JSON Minifier](/tools/json-minifier) for the compact version and the [JSON Formatter](/tools/json-formatter) to restore readability.

## Before you rely on it

Measure the size before and after, not just the character count. Whitespace removal can help a network response, but it will not fix a payload that contains unnecessary fields. Check that number formatting survives the round trip: a value written as 1.0 may be serialized as 1, which is valid but not always equivalent for strict consumers. Keep the minified copy generated from a single source so the two never drift apart. Include a parse check in the build step; a minifier that changes meaning should fail the release.
`,
    faqs: [
      { question: "Does minification make JSON secure?", answer: "No. It changes size and formatting only." },
      { question: "Will minifying break my API?", answer: "Only if the consumer depended on whitespace or on a number's textual form." },
    ],
  },
  "job-description-analyzer": {
    markdown: `## What a job description analysis can tell you

A job description analyser extracts recurring skills, responsibilities and qualifications from a posting. It helps you see what the employer emphasises, which is useful when tailoring a resume. It cannot tell you whether you will be hired, and it cannot read the informal criteria that never made it into the text.

## Reading the signals

Count which skills appear more than once. Repeated terms usually matter more than a single mention in a long list. Separate "must have" from "nice to have" by reading the surrounding wording — "experience with" is weaker than "required". Note the seniority words, because they set the level of example you should prepare.

## Using the result honestly

Map each repeated skill to a real example from your work. If you cannot find an example, do not add the skill to your resume. A keyword match without evidence is fragile in an interview and can look misleading in an ATS review.

## What to ignore

Generic benefits, company culture paragraphs and boilerplate about equal opportunity are not skill signals. Do not let a long list of tools push your resume into keyword stuffing; two or three well-supported skills are stronger than twenty unsupported ones.

Use the [Job Description Analyzer](/tools/job-description-analyzer) to find the emphasis, then the [Resume JD Matcher](/tools/resume-jd-matcher) to check your document.

## A short checklist

Save the posting with the date, because descriptions change when a role is reposted. Mark the three requirements you can evidence and the two you cannot. Prepare a short answer for each gap — how you would learn the skill — rather than adding it to your resume. Re-read the posting the morning of the interview; the emphasis you noticed first is usually still the right focus. Keep the analysis beside your resume draft so every claim can be traced back to the posting.
`,
    faqs: [
      { question: "Does this predict an interview?", answer: "No. It highlights language and emphasis in the posting only." },
      { question: "Should I copy every keyword?", answer: "No. Use the terms you can support with a specific example." },
    ],
  },
  "profit-margin-calculator": {
    markdown: `## The three margins people confuse

Gross margin is gross profit divided by revenue. Operating margin subtracts operating expenses; net margin subtracts interest and tax as well. A calculator that asks only for cost and selling price gives gross margin, not the final profit share a business reports.

## Formula and example

Gross margin = (selling price − cost) ÷ selling price × 100. A product that sells for ₹1,000 and costs ₹700 leaves ₹300, which is a 30% gross margin. The markup on cost is about 42.9%, a different figure that answers a different question.

## Why the base matters

Dividing by cost instead of revenue produces a larger-looking percentage that is not a margin. When comparing with industry figures, check which base the source used. Mixing the two can make a healthy business look unprofitable or the reverse.

## Using the result

Track margin by product line, not just in aggregate, because a high-margin item can hide several loss-making ones. Include directly attributable shipping and commission in the cost where appropriate. Show the assumptions next to the percentage.

Use the [Profit Margin Calculator](/tools/profit-margin-calculator) for the figure and the [Markup Calculator](/tools/markup-calculator) when setting a price from cost.

## Reviewing the number

Check the time period: a margin from a single good month is not the same as an annual figure. Include returns, refunds and discounts in the effective selling price, otherwise the margin looks better than the cash result. Compare with published figures only when the industry uses the same definition of cost. Keep a note of any cost you deliberately excluded so the percentage can be explained in a review. Check returns and refunds as well as discounts; all three reduce the effective revenue. Record the period covered by every margin figure you publish. Add the currency and the exchange-rate date for cross-border sales.
`,
    faqs: [
      { question: "Is a 30% margin good?", answer: "It depends on the industry and on operating costs. Gross margin alone does not determine profitability." },
      { question: "Does it include tax?", answer: "No. Apply tax rules separately for your jurisdiction." },
    ],
  },
  "roi-calculator": {
    markdown: `## What ROI measures

Return on investment compares the gain from an investment with its cost. The basic formula is (gain − cost) ÷ cost × 100. An investment of ₹1,00,000 returning ₹1,50,000 has a total ROI of 50%. The figure says nothing about *when* the return arrived.

## Adding time

A 50% return in one year and a 50% return over ten years are very different. Annualised ROI smooths the result across the holding period, which makes unequal durations comparable. The calculation uses compounding, so the annualised figure is not simply total ROI divided by years.

## What to include in the cost

Include fees, commissions and other directly attributable expenses, not just the purchase price. Excluding a fee inflates the return. If the investment produced intermediate cash flows, list them with dates rather than folding them into a single final value.

## Reading the result carefully

ROI does not measure risk, liquidity or tax treatment. A high ROI on an illiquid investment may be less useful than a lower one that can be exited quickly. Show the holding period and the cost basis beside the percentage.

Use the [ROI Calculator](/tools/roi-calculator) for the arithmetic and the [Compound Interest Calculator](/tools/compound-interest-calculator) to understand the annualisation step.

## When comparing options

Put every investment on the same time horizon before comparing percentages. Add fees to the cost side and record the date of each cash flow. If two options have similar ROI but very different risk or exit flexibility, show both figures side by side rather than choosing on the headline number alone. Record the date of the calculation; returns quoted months later may use different assumptions. Show the holding period next to the percentage in every report. Include fees in the cost before comparing two opportunities. Keep the calculation with the decision record and its review date.
`,
    faqs: [
      { question: "Is ROI the same as profit percentage?", answer: "It uses the investment cost as the denominator, not revenue." },
      { question: "Does ROI include taxes?", answer: "No. Apply the tax rules for your jurisdiction and instrument." },
    ],
  },
  "webp-converter": {
    markdown: `## Why WebP exists

WebP is an image format designed for the web. It can use lossy or lossless compression and supports transparency, so it can often replace both JPEG and PNG in a webpage. Browser support is broad in modern browsers, but older software may not display it.

## Choosing a mode

Use lossy WebP for photographs, with a quality setting that balances size and visible detail. Use lossless WebP for logos, diagrams and screenshots with sharp text. Transparency works in both modes, but a transparent photograph-like image is usually better in lossless mode.

## Conversion checks

Keep the original file as the master. Compare the WebP with the source at the same zoom level, especially around text edges and gradients. Check the alpha channel on the actual page background. If the converter offers a quality slider, export two versions and choose the smaller one that still looks correct.

## Fallback planning

If the site supports a wide range of visitors, provide a JPEG or PNG fallback using a picture element. Test the page in at least one older browser. Record the export settings with the asset so a teammate can reproduce it.

Convert a test copy with the [WebP Converter](/tools/webp-converter) before replacing the production asset.

## Measuring the benefit

Compare the total transferred bytes for the page, not only one image. A smaller hero image is useful, but a gallery of twenty images matters more. Check loading on a throttled connection and on a phone screen, where artefacts are less visible than on a large monitor. Compare the total page weight before and after, not only the single exported file. Test one page with several images and one with a transparent overlay before switching formats site-wide. Keep a JPEG fallback where older browsers matter. Check the fallback actually loads in a browser you do not use every day.
`,
    faqs: [
      { question: "Is WebP always smaller?", answer: "Usually for photographs. A simple flat-colour PNG can already be very small." },
      { question: "Does WebP support transparency?", answer: "Yes, in both lossy and lossless modes." },
    ],
  },
  "image-quality-optimizer": {
    markdown: `## What image optimisation means

Optimisation is a trade between visual quality and file size. It is not a single "best quality" setting. The right choice depends on the image content, where it appears and how visitors will see it.

## Lossy and lossless

Lossy formats discard detail permanently but can produce much smaller files. Lossless formats keep every pixel and are useful for text, logos and diagrams. A photograph with a high quality setting may look identical to the original at normal viewing size while being far smaller.

## Practical workflow

Keep an untouched master. Export a web-sized copy at the dimensions actually used on the page — serving a 4000-pixel image into a 600-pixel slot wastes bandwidth. Compare two quality settings and keep the smaller one without visible artefacts. Check transparent areas and text edges.

## Measuring the result

Look at file size and at how the image appears on a real screen at 100% zoom. A tool that reports a percentage saving is only useful if the image still looks right. Record the export settings beside the asset.

Use the [Image Quality Optimizer](/tools/image-quality-optimizer) to generate variants, then choose one deliberately.

## A short checklist

Note the output dimensions, format and quality setting with the final asset. Re-export from the master when the design changes rather than re-saving an already compressed copy. Check how the image looks at the size it will actually be displayed, because artefacts hidden by downscaling can appear when a visitor zooms in. Keep the settings in the asset record so a future export is reproducible. Check the file size after upload too, since some platforms recompress images on their own. Keep the original master in a location that is not overwritten by exports. Compare the final file on the page, not in a preview thumbnail or a design tool.
`,
    faqs: [
      { question: "Will optimisation make an image sharper?", answer: "No. It can only reduce size while preserving existing detail." },
      { question: "Which format should I choose?", answer: "JPEG or WebP for photographs; PNG or lossless WebP for crisp graphics and transparency." },
    ],
  },
  "bmi-calculator": {
    markdown: `## What BMI measures

Body Mass Index is weight in kilograms divided by height in metres squared. It is a population-level screening ratio, not a diagnosis. It cannot distinguish muscle from fat, and it does not account for age, pregnancy or medical conditions.

## Interpreting the number

A BMI between 18.5 and below 25 is commonly described as the normal range for adults. Below 18.5 is underweight, 25 to below 30 overweight, and 30 or above obese. These are conventional bands, not individual health advice.

## Common errors

Entering height in centimetres without converting to metres produces a number off by a factor of 10,000. Mixing pounds and metres produces another large error. Check the unit labels before calculating, and round the result to one decimal place.

## Using the result

Treat BMI as one signal among many. For a personal health decision, consult a qualified professional who can consider waist measurement, blood pressure and history. Keep the calculator output as a starting point for that conversation, not a conclusion.

Use the [BMI Calculator](/tools/bmi-calculator) for the arithmetic and read the Disclaimer for the limits of the result.

## Before you rely on it

Check that the height value was entered in the unit the tool expects. Many errors come from typing centimetres into a field labelled metres. Record the date of the measurement, because weight changes and an old result should not be compared with a current one. For children, BMI percentiles are used rather than adult bands; this calculator is for adults. Enter the height and weight from the same measurement session rather than mixing records from different dates. Write the result to one decimal place; extra digits imply a precision the input does not have. Keep the category label with the number when you share it. Recalculate if the height or weight measurement is repeated.
`,
    faqs: [
      { question: "Is BMI accurate for athletes?", answer: "Often not, because muscle mass weighs more than fat for the same volume." },
      { question: "Which height unit should I enter?", answer: "Check the tool label: metric mode expects centimetres and converts internally." },
    ],
  },
  "regex-tester": {
    markdown: `## What a regex tester helps with

A regular expression describes a pattern in text. A tester lets you try the pattern against sample strings and see which parts match before using it in code. It is the fastest way to catch a pattern that matches too much or too little.

## Building a pattern safely

Start with the literal characters you know must appear. Add character classes such as \\d for digits, then quantifiers such as + and *, and anchors ^ and $ for the start and end of a line. Escape metacharacters when you mean the literal character: a dot in an email address must be written as \\..

## Common traps

A greedy quantifier such as .* will usually consume more than you expect; restrict it to a character class. Flags change behaviour: g finds all matches, i ignores case, and m changes how anchors treat lines. A pattern that works in one language may differ slightly in another.

## Testing properly

Include both matching and non-matching examples. Test empty strings, very long strings and strings with unexpected characters. A pattern that only passes on your first example is not tested.

Use the [Regex Tester](/tools/regex-tester) to iterate, then add the final cases to your project's test suite.

## In the codebase

Name the pattern with a comment explaining what it is meant to match and what it deliberately excludes. A regex without that note is hard to change safely. Prefer a simpler pattern plus a validation step in code over one enormous expression that only its author can read. Add three sample strings beside it: one match, one non-match and one edge case. Re-test them after every change to the pattern, not only when a bug is reported. Store the flags with the pattern so a future reader knows how it was run.
`,
    faqs: [
      { question: "Why does my pattern match the whole line?", answer: "A greedy quantifier is probably consuming everything. Use a narrower character class." },
      { question: "Are regex rules the same everywhere?", answer: "The basics are shared, but advanced features and escape handling vary by language." },
    ],
  },
  "break-even-calculator": {
    markdown: `## What break-even means

Break-even is the point where total revenue equals total cost. Below it the business loses money; above it each additional unit contributes to profit. The calculation needs fixed costs, the selling price per unit and the variable cost per unit.

## Formula

Break-even units = fixed costs ÷ (selling price per unit − variable cost per unit). The denominator is the contribution margin per unit. If fixed costs are ₹1,00,000, the price is ₹50 and variable cost is ₹30, the contribution is ₹20 and the break-even volume is 5,000 units.

## Assumptions to check

Fixed costs should include every cost that does not change with volume in the period being modelled. Variable costs should include materials, packaging and any per-unit commission. If the selling price changes with volume, a single break-even number is misleading — use a range.

## Using the result

Compare the break-even volume with realistic demand and with your production capacity. A high break-even point relative to the market is a signal to revisit pricing or cost structure, not a reason to ignore the calculation. Add a safety margin for uncertainty.

Use the [Break-even Calculator](/tools/break-even-calculator) for the arithmetic and the [Profit Margin Calculator](/tools/profit-margin-calculator) to check the margin.

## Testing the assumption

Change one input at a time to see which one moves the result most. A small rise in variable cost may matter more than a large rise in rent. Track actual volume against the break-even point each month; a business that never moves past it needs a structural change, not a better forecast. Keep the original assumptions so a later review can show which one was wrong. Update the fixed-cost list when the business adds a new recurring expense. Recalculate after any price change, since the contribution margin drives the result. Show the unit count beside the break-even value in reports.
`,
    faqs: [
      { question: "What if variable cost changes with volume?", answer: "The simple model no longer applies. Use several scenarios at different cost levels." },
      { question: "Does break-even include taxes?", answer: "Only if you include them in fixed or variable costs. State the treatment." },
    ],
  },
  "project-cost-calculator": {
    markdown: `## Building a project cost estimate

A project cost estimate is a structured list of work packages, each with quantities and rates. It differs from a simple total because every line can be questioned and revised. The quality of the estimate comes from the clarity of the scope, not from the precision of the arithmetic.

## The main components

List direct costs — materials, labour and equipment — separately from indirect costs such as site offices, transport and supervision. Add a contingency for identified risks and state the percentage you chose. Keep taxes as a separate line so the base cost remains visible.

## Rates and dates

A rate without a date is not useful. Record where each rate came from — a supplier quote, a published schedule or a recent project — and when it was checked. Do not apply a rate from another city without adjusting for local conditions.

## Reviewing the estimate

Compare the result with a similar completed project as a sanity check. Run a conservative and an optimistic case. Record the reasons for variances after completion; that record is the best input for the next estimate.

Use the [Project Cost Calculator](/tools/project-cost-calculator) for a first-pass total and the [BOQ Calculator](/tools/boq-calculator) for line-item detail. A professional should review anything used for a contract.

## Keeping the model useful

Store the assumption register with the estimate and update it at each review. When a rate changes, mark which lines used the old rate so the variance can be explained. A model that cannot explain its own changes will not be trusted for the next decision. Keep the dated rate source with the line it supports, not in a separate folder. Mark preliminaries and contingencies separately so they can be challenged on their own. Keep the drawing revision number on every page of the estimate.
`,
    faqs: [
      { question: "Does the tool provide market rates?", answer: "No. You supply local rates from current quotes or published schedules." },
      { question: "Can this replace a professional estimate?", answer: "No. It is a structured model for comparing scenarios." },
    ],
  },
  "url-decoder": {
    markdown: `## What decoding does

URL decoding converts percent-escaped characters back into their original form. A space written as %20 becomes a space, and %26 becomes an ampersand. This is the reverse of encoding and is needed when you read a value out of a link or an API request.

## Decode values, not whole URLs

Decode the parameter value, not the complete URL. If you decode the whole string, the separators ? and & become ordinary characters and the structure is lost. Split the URL into its parts first, then decode each value.

## Treat decoded text as untrusted

Decoded input can contain HTML, scripts or unexpected control characters. Escape it before displaying it in a page and validate it before using it in a database query. Never assume a decoded value is a safe URL or a valid number.

## Common problems

A value that has been encoded twice needs two decoding passes — usually a sign of an upstream bug. A plus sign in a query string may represent a space, while %2B represents a literal plus. Check which convention the sender used.

Use the [URL Decoder](/tools/url-decoder) to inspect a value and the [URL Encoder](/tools/url-encoder) to rebuild it correctly.

## A short checklist

Decode one value at a time and inspect the result before using it. Log the raw and decoded forms during debugging, then remove the log before release. Add a test case with a percent sign, an ampersand and a non-ASCII character; those three catch most encoding mistakes. Decode one parameter at a time when a URL contains several values. Keep the original string in the ticket if you report a problem so the encoding can be reproduced. Verify the decoded value against the source system before changing data. Keep the raw value in the request log only during debugging, then remove it.
`,
    faqs: [
      { question: "Is %20 the same as +?", answer: "Many servers treat them alike in query strings, but they are different escapes." },
      { question: "Can decoding break a URL?", answer: "Decoding the separators as well as the values will break it." },
    ],
  },
  "timestamp-converter": {
    markdown: `## What a timestamp represents

A Unix timestamp counts seconds since 1970-01-01 00:00:00 UTC. It names an instant, so the same value is valid everywhere; only the displayed local time changes with time zone. JavaScript often uses milliseconds, which is a 13-digit number where seconds would be 10 digits.

## Avoiding common errors

Check the digit count before converting. A millisecond value treated as seconds produces a date tens of thousands of years in the future. Negative timestamps are valid for dates before 1970, but some systems handle them inconsistently. For timestamps used in APIs, record whether the field is seconds or milliseconds in the documentation.

## Time zones and display

Converting to a local time requires a time zone, not just an offset, because daylight saving changes the offset during the year. For recurring events, store an IANA zone name such as Asia/Kolkata rather than a fixed +05:30. For a single instant, either form is acceptable if the date is recorded.

## Working with logs

Include both the timestamp and a human-readable UTC date in log records during debugging. That makes it obvious whether a value was stored in seconds or milliseconds. Keep the unit in the field name where possible, for example created_at_ms.

Use the [Timestamp Converter](/tools/timestamp-converter) to inspect a value and the [Date Calculator](/tools/date-calculator) for differences between dates.

## When precision matters

Logs, billing records and analytics events often need both an instant and a local date. Store the instant as a timestamp and derive the display date at read time. If you export data for someone in another country, include the unit in the column name so they do not have to guess whether the value is seconds or milliseconds. A small amount of documentation here prevents an entire analysis from being wrong by three orders of magnitude. Test one known date in both units before importing a new dataset.
`,
    faqs: [
      { question: "How do I tell seconds from milliseconds?", answer: "Ten digits usually means seconds and thirteen usually means milliseconds in current dates." },
      { question: "Is a timestamp time-zone dependent?", answer: "No. It is an instant; only the formatted display depends on the zone." },
    ],
  },
  "image-rotator": {
    markdown: `## Why image rotation matters

A photo taken on a phone often carries an orientation tag. Some viewers honour the tag and others ignore it, so the same file can appear upright in one place and sideways in another. Rotating and saving the image bakes the orientation into the pixels, removing the ambiguity.

## Choosing the angle

Ninety degrees fixes a landscape photo held in portrait. One hundred and eighty degrees fixes an upside-down scan. Arbitrary angles are rarely useful for documents because even a small tilt makes text harder to read. Apply the correction once, from the original file.

## Flips are not rotations

A horizontal flip mirrors the image; a vertical flip turns it upside down. These are useful for selfies and mirrored screenshots, but they change the meaning of text and logos. Check the result before using a flipped image in a document.

## Before sharing

Open the saved image in a different viewer from the one used to rotate it. Check dimensions: a 90-degree rotation swaps width and height. Keep the original as the master so a later correction does not start from an already edited copy.

Use the [Image Rotator](/tools/image-rotator) for the correction and the [Image Cropper](/tools/image-cropper) if edges also need trimming.

## Before you replace the original

Save the corrected file with a new name that includes the rotation, so nobody has to guess which version is final. Check the dimensions and the orientation tag in a second viewer. If the image is a screenshot, read any text in it after rotation to confirm it is upright; people often notice the picture before they notice the words. Keep the orientation tag consistent with the saved pixels so future viewers do not rotate it again. Check the file in email as well as in a photo viewer before sharing it widely.
`,
    faqs: [
      { question: "Does rotation reduce quality?", answer: "Saving in a lossy format can add small losses. Keep the original master." },
      { question: "Why does my photo look sideways only sometimes?", answer: "The viewer may be ignoring the orientation tag stored in the file." },
    ],
  },
  "image-cropper": {
    markdown: `## What cropping changes

Cropping removes pixels outside a chosen rectangle. It changes the composition and the aspect ratio but does not add detail. A good crop makes the subject clear at the size where the image will actually be displayed.

## Choosing an aspect ratio

A square suits profile pictures, 16:9 suits banners and thumbnails, and 4:3 suits many presentations. Choose the ratio before framing the subject, so you are not forced to cut off important content at the end. Leave a little breathing room around faces and text.

## Working at the right resolution

Crop from the highest-resolution master you have, then resize for the final destination. Cropping a small thumbnail and enlarging it produces a soft result. Note the pixel dimensions of the output; a social thumbnail of 600 by 315 pixels is very different from a print image.

## Checking the result

View the crop at its real display size, not zoomed in. Check that no text, logo or hand is cut at the edge. Keep the original untouched and give the output a name that includes its purpose and ratio.

Use the [Image Cropper](/tools/image-cropper) for the frame and the [Image Resizer](/tools/image-resizer) for final dimensions.

## A short review checklist

Look at the crop at the size it will be published, not at full zoom. Check that faces, product edges and text are not touching the boundary. Keep a copy of the original selection coordinates so the same crop can be reproduced from the master if the design changes later. A saved ratio without coordinates is only half a record. Check the crop on a phone, where a face near the edge is more obvious than on a wide monitor. Keep a second version with slightly more margin for reuse in other placements and export formats, and record both sets of coordinates.
`,
    faqs: [
      { question: "Can cropping make an image sharper?", answer: "No. It removes content; it does not add detail." },
      { question: "Which ratio should I use?", answer: "Match the destination: square for avatars, 16:9 for video thumbnails." },
    ],
  },
  "pdf-page-counter": {
    markdown: `## Why page counts differ

Two viewers can show different page counts for the same PDF if one counts hidden pages, form pages or booklet spreads differently. The number that matters is the one used by the system that will process the file — a printer, an e-signature platform or a submission portal.

## Checking a PDF before processing

Open the file and scroll to the last page. Confirm the printed page number if one exists, because a cover or appendix may not be numbered. If the document has sections with separate numbering, the total physical page count is still what most tools use.

## When the count matters

Page counts determine printing cost, binding, extraction ranges and compression settings. A wrong count can cause a split to miss the final page or a submission to exceed a limit. Record the count before and after any edit so a change is visible.

## Keeping files consistent

Give each version a clear name with its date and page count. Keep the original PDF as the master. If a page is inserted later, recount before reusing an old range.

Use the [PDF Page Counter](/tools/pdf-page-counter) for a quick check and the [PDF Splitter](/tools/pdf-splitter) when you need a subset of pages.

## Keeping a record

Write the filename, count and date in your project notes before sending a document for printing or signature. If the file is revised, recount it rather than assuming the number stayed the same. A single inserted page changes every range that follows it and can invalidate an extraction list prepared earlier. Recount after every merge or split, not only before the first one. Write the count and the check date into the filename if the file is shared widely. Keep the tool and the time you used for the count in the project notes.
`,
    faqs: [
      { question: "Does the tool upload my PDF?", answer: "Page counting runs in the browser, so the file does not need to be uploaded." },
      { question: "Why does my viewer show a different number?", answer: "Booklet view or hidden pages can change what a viewer displays." },
    ],
  },
  "pdf-to-excel": {
    markdown: `## What converts and what does not

Converting a PDF to a spreadsheet is reliable when the PDF contains a real table with a text layer. It is unreliable when the table is an image, when columns are separated only by spacing, or when the table spans pages in an unusual layout. The output is a starting point, not a finished workbook.

## Preparing the source

Check whether you can select the table text with a mouse. If you cannot, the page is an image and needs OCR first. Use a PDF with a clear grid and consistent column widths. Avoid merged cells and rotated headers where possible.

## Checking the output

Open the spreadsheet and compare the first and last rows with the source. Check number formats: dates can become text, and thousands separators can be lost. Look for columns that were split in the wrong place, a common result when the PDF used spacing rather than lines.

## Keeping the workbook usable

Name the sheets after the tables, freeze the header row, and keep a copy of the source PDF with the workbook. Document any cells you corrected manually so a later conversion can be compared fairly.

Use the [PDF to Excel](/tools/pdf-to-excel) tool for the first pass, then review the sheet before using it for analysis.

## Working with multiple tables

Convert one table at a time when a PDF contains several, then place each on its own sheet. This makes it much easier to spot a misplaced column than working in one large grid. Name each sheet after the table heading and record the source page number in a cell, so a reader can trace any value back to the original document. Keep the PDF alongside the workbook when you share it with a colleague. Mark cells you corrected manually so a reviewer knows they were not converted automatically.
`,
    faqs: [
      { question: "Can scanned tables be converted?", answer: "Only after OCR, and the result still needs careful checking." },
      { question: "Will formulas be preserved?", answer: "No. A PDF stores values, not spreadsheet formulas." },
    ],
  },
  "image-to-text": {
    markdown: `## What OCR can and cannot do

Optical character recognition turns text in an image into editable characters. It works best on clear, well-lit printed text with high contrast. It struggles with handwriting, low-resolution scans, decorative fonts and text over busy backgrounds.

## Improving the source

Capture the page squarely, avoid shadows, and use enough resolution that letters have several pixels of height. Crop to the text area before running OCR. If the image is a screenshot, keep the original resolution rather than scaling it down.

## Reviewing the result

Check numbers, proper nouns and punctuation first — these are the most common OCR errors. A zero and the letter O, or the digit one and the letter l, are often confused. Compare the extracted text with the image line by line before using it in a document.

## Privacy and next steps

Most browser-based OCR runs locally, so the image does not need to be uploaded. Do not rely on OCR for legal or medical records without human verification. Keep the source image attached to the extracted text for later checking.

Use the [Image to Text](/tools/image-to-text) tool to extract a first draft, then edit it yourself.

## After extraction

Save the text with the image filename and the date of extraction. If the text will be published, have a person read it against the image once more — a single misread digit in a price or date can change the meaning completely. For long documents, work in sections so a correction in one page does not force you to review the whole file again. Keep the extracted text as a draft, not an authoritative copy. Note the image resolution, since a higher-resolution capture often reduces errors on the next pass. Keep the source image for comparison and record which recognition settings and language you used.
`,
    faqs: [
      { question: "Is OCR accurate enough without review?", answer: "No. Always check numbers and names against the image." },
      { question: "Does the tool support handwriting?", answer: "Recognition is unreliable for handwriting; treat the output as a rough draft." },
    ],
  },
  "gratuity-calculator": {
    markdown: `## What gratuity is

Gratuity is a lump-sum payment linked to completed service. In India, the Payment of Gratuity Act sets a formula for eligible employees: gratuity = last drawn wage × number of completed years × 15 ÷ 26. The wage base and eligibility rules are defined by law and can change.

## The 15/26 formula

The 15 represents fifteen days of wages for each completed year, and 26 is the working days in a month used by the Act. A part of a year is generally not counted unless the relevant rule says otherwise. Check the exact wording of the Act and any state rules before relying on the number.

## Inputs to verify

Use the last drawn wage as defined by the Act, not simply the take-home pay. Confirm whether allowances count in your case. Record the joining date, the exit date and the completed years as separate inputs so the calculation can be audited.

## Limits and caveats

A statutory ceiling may apply, and it can be revised. Employees not covered by the Act may have different terms under a contract or scheme. Tax treatment depends on the jurisdiction and the recipient's circumstances; the calculator does not apply it.

Use the [Gratuity Calculator](/tools/gratuity-calculator) for the arithmetic and confirm eligibility and limits with an official source or adviser.

## Keeping the calculation auditable

Record the joining date, last drawn wage, completed years and the statutory limit used, each on its own line. If the employer uses a scheme more generous than the Act, calculate both and keep the higher figure with its source. Note the date on which you checked the rule, because the ceiling can be revised by notification. Keep the calculation with the exit documents so it can be reviewed later. State whether the individual was covered by the Act in that period.
`,
    faqs: [
      { question: "Are partial years counted?", answer: "Generally only completed years count under the Act. Check the current statutory wording." },
      { question: "Does the tool include tax?", answer: "No. Tax treatment depends on your jurisdiction and circumstances." },
    ],
  },
  "us-self-employment-tax-calculator": {
    markdown: `## What self-employment tax covers

In the United States, self-employment tax consists of Social Security and Medicare taxes on net earnings from self-employment. The commonly quoted rate is 15.3%, made up of 12.4% for Social Security and 2.9% for Medicare. An additional Medicare tax may apply at higher income levels.

## The wage base matters

The Social Security portion applies only up to an annual wage base, which changes each year. For 2026 the IRS states that the maximum self-employment income subject to the Social Security portion is $184,500. Earnings above that figure are not subject to that portion, but Medicare has no wage base limit.

## Calculating the taxable amount

Start with net profit, not gross revenue. The Schedule SE instructions describe how to adjust net earnings, including a factor that accounts for the employer-equivalent portion. Record each adjustment rather than applying the headline rate to gross income.

## Assumptions to record

Note the tax year, the wage base, whether you also have wages from an employer, and whether an additional Medicare tax applies. Confirm figures on irs.gov before filing. The calculator is a planning tool, not tax advice.

Use the [US Self-Employment Tax Calculator](/tools/us-self-employment-tax-calculator) for a first estimate and the [US Income Tax Calculator](/tools/us-income-tax-calculator) for the broader picture.

## Keeping records

Keep the Schedule SE worksheet with your income tax records and write the tax year on it. If you have both wages and self-employment profit, note how the wage base was applied to each. An estimate made in June can change by year end, so recalculate after closing the books rather than relying on the earlier figure. Keep both versions with their dates. Note any change in filing status that occurred during the year and its effective date. Keep the IRS page and its access date with the worksheet and the tax year.
`,
    faqs: [
      { question: "Is 15.3% applied to all income?", answer: "No. The Social Security portion stops at the annual wage base." },
      { question: "Does this include income tax?", answer: "No. It covers Social Security and Medicare only." },
    ],
  },
  "uk-national-insurance-calculator": {
    markdown: `## What National Insurance depends on

UK National Insurance contributions depend on employment status and earnings. Class 1 applies to most employees, Class 2 and Class 4 to self-employed people. Rates and thresholds are set for each tax year, which runs from 6 April to 5 April.

## 2026 to 2027 figures

GOV.UK states that for 2026/27 most employees pay Class 1 at 8% on weekly pay from £242 to £967 and 2% above that. Self-employed Class 4 is 6% on profits over £12,570 up to £50,270 and 2% above £50,270. Class 2 is £3.65 a week where payable. These figures can change each April.

## Common mistakes

Using last year's thresholds is the most common error. Another is applying the employee rate to a director's drawings or to self-employed profit. PAYE, pension contributions and salary sacrifice change the taxable amount, so the headline salary is not the contribution base.

## Recording the result

Write the tax year beside each calculation and cite the GOV.UK page. If you are employed and self-employed at the same time, HMRC will determine how the contributions combine. Use the calculator for planning, not as a filing result.

Use the [UK National Insurance Calculator](/tools/uk-national-insurance-calculator) and the [UK Income Tax Calculator](/tools/uk-income-tax-calculator) together.

## Keeping records

Write the tax year, employment status and the GOV.UK source date beside the result. If you change jobs or start self-employment mid-year, recalculate each period separately rather than applying one annual figure to the whole year. Keep the calculation with the self-assessment notes so the basis can be explained later. Cite the GOV.UK page you used, not a summary from a social post. Recheck the figures after each April if you rely on them all year, not only at filing time. Keep the older calculation for comparison and note what changed in the figures and rates.
`,
    faqs: [
      { question: "Do rates change every year?", answer: "Yes. Always check the tax year shown on the tool." },
      { question: "Does this replace an HMRC calculation?", answer: "No. It is a planning estimate; HMRC's figures are authoritative." },
    ],
  },
  "character-counter": {
    markdown: `## Why counts differ

A character count depends on what you include. Spaces, line breaks and punctuation all count as characters in most tools. Some editors report a separate count excluding spaces, which is useful when a platform has a strict limit on visible characters.

## Words, characters and bytes

A word is usually a run of characters separated by whitespace, but hyphenated words and URLs are counted differently by different systems. Characters are not the same as bytes: a non-ASCII character can occupy several bytes in UTF-8. A platform limit expressed in bytes will be reached sooner than one expressed in characters.

## Practical uses

Use character counts for social posts, meta descriptions, form field limits and code comments. Check the rule of the destination platform: some count emoji as two characters, others as one. Keep a short note of the counting convention when a limit matters commercially.

## Verifying the result

Paste a short sample with a line break and an emoji into the tool and check that the reported count matches your expectation. If it does not, the tool may be counting bytes or excluding whitespace.

Use the [Character Counter](/tools/character-counter) together with the [Word Counter](/tools/word-counter) for text checks.

## When limits are contractual

If a platform charges by message segment, find out how it counts a line break and an emoji before writing to the limit. Save the exact text that produced the final count, because a later edit of one character can push a message into another segment. For meta descriptions, check the rendered result in search results rather than trusting the counter alone. Keep the platform rule in your style guide beside the limit. Recount after the final approval, not only after the first draft of the message. Save the approved version with its exact count, platform name and date.
`,
    faqs: [
      { question: "Do spaces count?", answer: "Usually yes. Check whether the tool also reports a count without spaces." },
      { question: "Are emoji one character?", answer: "It depends on the platform's counting rule; some count them as two." },
    ],
  },
  "password-generator": {
    markdown: `## What makes a password strong

Password strength comes mainly from length and randomness, not from a few symbols. A long passphrase of ordinary words can be stronger than a short string with substitutions that attackers already expect. A generator removes human bias, which is the usual weakness in passwords people invent themselves.

## Choosing the settings

Use at least 16 characters for important accounts where the service allows it. Include letters, digits and symbols if the site requires them, but do not let a rigid composition rule shorten the password. Check that the destination accepts every character the generator can produce; some older systems reject symbols or spaces.

## Storing the result

Do not write a generated password in a shared document or send it over ordinary email. Use a password manager and keep the recovery codes in a separate secure place. If the service offers two-factor authentication, enable it — a strong password alone does not protect against phishing or a leaked database.

## Testing safely

Generate one password and inspect it locally. Confirm the character classes and the length. Never reuse a password across services, even if the first site seems unimportant; credential stuffing relies on that habit.

Use the [Password Generator](/tools/password-generator) to create a value, then store it in a manager you trust.

## When a password must be typed by hand

If a password has to be entered on a television, a games console or a phone without a password manager, a long passphrase of four or five uncommon words is often more practical than a random string of symbols. The goal is a value that is both hard to guess and possible to type correctly. Avoid substituting zeros for the letter O in a pattern you have used before; that trick is widely known. Change a password immediately if it may have appeared in a breach or a shared screenshot.
`,
    faqs: [
      { question: "Are generated passwords stored?", answer: "They are generated in your browser. Do not paste them into untrusted pages." },
      { question: "How long should a password be?", answer: "Use the longest value the service accepts; 16 characters or more is a good baseline." },
    ],
  },
  "color-picker": {
    markdown: `## Colour formats and when to use them

A colour can be written as HEX, RGB or HSL. HEX is compact and common in stylesheets. RGB writes the red, green and blue channels directly. HSL describes hue, saturation and lightness, which is often easier when you need lighter or darker variants of the same base colour.

## Choosing a palette

Start with one base colour and a neutral text colour. Derive two lighter shades for backgrounds and hover states, then add one accent for the primary action. Keep the number of distinct roles small so the design stays consistent when other people edit it.

## Checking contrast

Colour choice is not only aesthetic. For normal-size text, WCAG 2.2 AA requires a contrast ratio of at least 4.5:1 against its background; large text needs at least 3:1. Contrast is calculated from relative luminance, so two colours that look different can still fail. Do not rely on colour alone to communicate status — pair it with text or an icon.

## Testing the result

Check the palette in both light and dark themes and on an actual phone screen. Colour associations differ by culture, so treat common psychology tables as starting points rather than rules.

Use the [Color Picker](/tools/color-picker) to inspect HEX, RGB and HSL values side by side.

## Naming colours by role

Instead of naming a colour "blue-500" in a design file, name it by the job it does: "link", "surface", "border", "accent". This survives a rebrand, because the token stays the same while the value changes. Keep a small table that records each role, its light and dark values, and the contrast result. A teammate can then change a colour without accidentally breaking readability across the product. Test the dark theme with the same roles; a colour that works on white often fails on navy.
`,
    faqs: [
      { question: "Which format should I copy?", answer: "HEX for stylesheets, RGB for design tools, HSL when adjusting lightness." },
      { question: "Does the picker check accessibility?", answer: "Use the contrast figures above as the standard and verify final pairings." },
    ],
  },
  "html-preview": {
    markdown: `## Why preview HTML before publishing

An HTML preview renders a fragment as a browser would, without putting it on a live page. It catches broken structure, missing tags and unexpected line breaks before a reader sees them. It is a quick check, not a full cross-browser test.

## What to look for

Check that headings follow a sensible order, links have descriptive text, and images include an alt attribute. Lists should be marked up as lists rather than lines separated by dashes. Forms need labels associated with their inputs. If the fragment is an email, remember that email clients support only a subset of CSS.

## Common surprises

Pasting from a word processor can introduce hidden styling and smart quotes. Self-closing tags written for XML may not behave as expected in HTML. An unclosed div can swallow the rest of the page, so check the structure from the top when the layout collapses.

## A safe workflow

Start with a small fragment, confirm it renders, then add complexity. Keep the source and the rendered result side by side while editing. Undo the last change first when something breaks — that is faster than rewriting the whole fragment.

Use the [HTML Preview](/tools/html-preview) tool for the check, then test in the target environment before publishing.

## Keeping snippets maintainable

Store the fragment in a file with a clear name rather than in a chat message. Add a comment at the top describing where it will be used and which CSS it depends on. When the layout changes, re-check the snippet rather than assuming the preview from last month still applies. Small fragments have a way of being copied into places their author never expected. Add a date and a source link to the comment so an old snippet is not reused by mistake. Recheck after every editor update.
`,
    faqs: [
      { question: "Does preview replace browser testing?", answer: "No. It checks structure; final testing should happen in the real target environment." },
      { question: "Can I preview email HTML?", answer: "Basic structure yes, but use an email-specific tool before sending." },
    ],
  },
  "markdown-preview": {
    markdown: `## Why Markdown needs a preview

Markdown is plain text with lightweight formatting rules. Those rules have dialects: tables, task lists and strikethrough work in some renderers and not others. A preview shows how a fragment will render in the tool's supported subset before you paste it into a CMS or repository.

## Structure to check

Use one H1 for the page title and H2, H3 beneath it in order. Put a blank line before and after lists, tables and code fences; without it, the block may be absorbed into the paragraph above. Escape metacharacters such as an asterisk or a dot when you mean the literal character.

## Code and tables

Fenced code blocks use three backticks and can include a language name for highlighting. Tables use pipes and a separator row and are a GitHub-flavoured extension. Check that every row has the same number of columns.

## Before publishing

Verify links, image alt text and the final heading order. Keep the raw Markdown in version control so a change can be reviewed as a diff. A preview is a rendering aid, not a substitute for reading the text.

Use the [Markdown Preview](/tools/markdown-preview) tool while writing and the [Lorem Ipsum Generator](/tools/lorem-ipsum-generator) only for layout samples that will be removed.

## Checking links and references

Preview the final document and click a few links in the rendered output, especially those pointing to anchors within the same page. Heading slugs are generated from the text, so renaming a heading silently breaks an internal link. Keep a short list of the links that matter most and check them again after a major edit. Verify the rendered heading text matches the source, since a typo in a heading changes both the display and the anchor. Check the reading order on a narrow screen as well as on a desktop.
`,
    faqs: [
      { question: "Why does my table not render?", answer: "The renderer may not support GitHub-flavoured tables, or the separator row is missing." },
      { question: "Does Markdown work offline?", answer: "Yes. It is plain text and can be written in any text editor." },
    ],
  },
  "base64-encoder-decoder": {
    markdown: `## What Base64 is for

Base64 represents binary data using 64 printable characters. It is an encoding, not encryption: anyone can decode it. Its purpose is to move bytes through systems that only handle text, such as an email body or a JSON field.

## Encoding text safely

Text with non-ASCII characters must be converted to bytes first, usually with UTF-8. Encoding the raw characters with a different rule produces a value that decodes into garbled text. Check the round trip: encode, decode, and compare with the original string.

## Common mistakes

Padding with "=" matters for some decoders. A value with whitespace or line breaks may be rejected by strict systems. Decoding arbitrary text that is not valid Base64 should produce an error, not a new string — treat such errors as input problems.

## When not to use it

Do not use Base64 to hide secrets or to make a value shorter. It makes data about one third larger. For signatures, use a proper hash or HMAC; for confidential data, use encryption.

Use the [Base64 Encoder](/tools/base64-encoder) and [Base64 Decoder](/tools/base64-decoder) for a quick round trip.

## In APIs and data URLs

A data URL carries Base64 after a prefix that states the media type. Check that the prefix matches the bytes, or the browser will refuse to display the content. For large files in an API payload, Base64 adds roughly a third to the size; consider sending the file as a separate binary part instead. Validate the decoded length against an expected maximum before storing the result, so malformed input cannot consume unbounded memory. Reject values whose characters fall outside the expected alphabet rather than silently ignoring them. Log the input length and character set, not the input itself, when diagnosing a failure. Compare with a known-good sample before changing any code or settings.
`,
    faqs: [
      { question: "Is Base64 secure?", answer: "No. It is reversible by design and provides no confidentiality." },
      { question: "Why does my decoded text look wrong?", answer: "The original was probably encoded from a different character set, often not UTF-8." },
    ],
  },
  "business-name-generator": {
    markdown: `## What makes a name usable

A good business name is short enough to say clearly over the phone, easy to spell after hearing it once, and distinct in its category. Before committing, check search results, domain availability and trademarks in the markets where you will trade. A generator gives you candidates, not clearance.

## A practical workflow

Write down five words describing the product, the customer and the feeling you want. Combine them into candidates rather than waiting for inspiration. Say each one aloud and ask someone to spell it back. Names that need a long explanation tend to be forgotten.

## Checking the result

Search the exact phrase plus your country. Look for an existing company with a similar name in the same sector. Check the domain and the main social handles, even if you do not plan to use them immediately. Read the name in lowercase as well as capitalised.

## Legal caution

Availability of a domain does not mean the name is registered or free of trademark conflicts. Have a professional search before printing packaging or signing a lease.

Use the [Business Name Generator](/tools/business-name-generator) for a starting list, then apply the checks above.

## Testing with real people

Say the name to five people who have not seen it written down, then ask them to spell it. If most of them cannot, choose a simpler form. Check how the name sounds in the languages of your target markets; a harmless phrase in one language can be awkward in another. Keep the shortlist for a week before deciding — names that feel exciting on day one often feel different later. Say the final name in a sentence, not just on its own, to hear how it sits in normal speech. Check how it looks in a lowercase domain and an email address.
`,
    faqs: [
      { question: "Does the tool check trademarks?", answer: "No. It generates candidates only; you must check legal availability." },
      { question: "Should the name include a keyword?", answer: "It can help understanding, but clarity and distinctiveness matter more." },
    ],
  },
  "transliteration": {
    markdown: `## Transliteration is not translation

Transliteration converts script, not meaning. "namaste" written in Roman letters becomes a Devanagari spelling; the word still means the same thing. Translation changes language and meaning. Mixing the two produces sentences that look translated but carry the original grammar.

## When to use it

Use transliteration for names, places and phrases that should stay in the same language but need a different script. Use a translator for sentences that must be understood in another language. For Hindi-English mixed text, decide which parts are names and which need translation before processing.

## Checking the output

Devanagari conjuncts can be split incorrectly by a rough conversion. Check proper nouns and any word whose spelling changes meaning. Keep the original text beside the result so a reader can compare. A long passage is better handled a sentence at a time.

## Practical limits

Input length is limited because a very long string is harder to review. If the result looks wrong, simplify the source and convert in smaller pieces rather than editing the output by hand.

Use the [Transliteration tool](/tools/transliteration) for script conversion and the [Text Translator](/tools/text-translator) for language translation.

## A practical workflow

Decide which parts of the text are names and which are ordinary words. Convert names one at a time, then translate the sentences around them. Keep a small glossary of spellings you have agreed on, especially for people and places that appear repeatedly. When publishing, show the original script alongside the converted form on first use so readers can connect them. Re-check the glossary after each update, because a corrected spelling should be applied everywhere at once. Test the result with a native reader if the text will be published; automatic conversion can be technically correct yet unnatural. Keep the agreed spelling of each name in the glossary and update it together.
`,
    faqs: [
      { question: "Can transliteration replace a translator?", answer: "No. It changes script, not language." },
      { question: "Why is the output wrong for a name?", answer: "Names often need a spelling choice that automatic conversion cannot infer." },
    ],
  },
  "m4a-to-mp3": {
    markdown: `## What the conversion changes

M4A is a container commonly used for AAC audio. MP3 is an older, widely supported format. Converting between them changes the encoding, so the result is not bit-identical to the source. Choose a sensible bitrate for the destination rather than the highest number available.

## Choosing a bitrate

For speech, a moderate bitrate is usually enough and keeps the file small. For music, a higher setting preserves more detail but increases size. Compare a short sample at two settings before converting a long recording; the difference is often easier to hear on headphones.

## Privacy and processing

The conversion runs in the browser using bundled audio tooling, so the file does not need to be uploaded. Large files can take time on older devices. Keep the original M4A as the master and give the output a name that includes the bitrate.

## Checking the result

Play the first and last ten seconds of the MP3. Check that the duration matches the source and that there is no clipping at the start. If the source has metadata, confirm what survived the conversion.

Use the [M4A to MP3](/tools/m4a-to-mp3) converter for the file and the [WAV to MP3](/tools/wav-to-mp3) tool for uncompressed sources.

## Before publishing a recording

Check that the destination actually requires MP3; many platforms accept M4A and would re-encode it anyway, causing a second generation of loss. If you must convert, do it once from the original. Keep a log of the source filename, bitrate and conversion date so a future quality complaint can be traced. For a series of recordings, use identical settings so episodes sound consistent. Check the output plays on the oldest device your audience is likely to use. Confirm the file extension matches the actual codec before publishing to avoid player errors. Keep the original filename in the log.
`,
    faqs: [
      { question: "Does conversion improve audio quality?", answer: "No. It re-encodes the audio and can lose a little detail." },
      { question: "Is my file uploaded?", answer: "The conversion runs in your browser; the file does not need to leave the device." },
    ],
  },
  "wav-to-mp3": {
    markdown: `## Why convert WAV to MP3

WAV files store uncompressed audio and can be very large. MP3 compresses the audio, which makes it practical for sharing, podcasts and web pages. The trade is a small loss of detail, usually inaudible at a sensible bitrate.

## Preparing the source

Check the sample rate and channel count of the WAV. Downsampling a 48 kHz recording to 44.1 kHz saves space but changes the audio slightly. For speech, mono can halve the file size with little downside; for music, keep stereo.

## Choosing settings

A moderate constant bitrate suits spoken word. Music benefits from a higher setting or variable bitrate if the tool offers it. Convert a short sample and listen before processing a long recording. Keep the WAV master — once compressed, lost detail cannot be restored.

## Checking the result

Compare the duration with the source and listen to the beginning and end. Watch for clipping, which appears as a crackle at the start. Check metadata such as title and artist if it matters for your player.

Use the [WAV to MP3](/tools/wav-to-mp3) converter and the [M4A to MP3](/tools/m4a-to-mp3) tool for compressed sources.

## Preserving the master

Keep the WAV on durable storage even after publishing the MP3. It is the only version from which a better future format can be made. Record the sample rate, bit depth and channel count in the project notes so a re-export can match the original intent. If the recording contains a single spoken voice, compare a mono export with the stereo version; the size saving is often substantial with no practical downside. Keep the mono and stereo settings documented so the next episode matches. Listen on a phone speaker as well as headphones before release, then note the result, the export settings and the date the final file was made.
`,
    faqs: [
      { question: "Will MP3 sound the same as WAV?", answer: "Not exactly. It is lossy, though a good bitrate is usually indistinguishable on normal playback." },
      { question: "Does the tool upload my audio?", answer: "Conversion runs in the browser; the file does not need to leave your device." },
    ],
  },
};
