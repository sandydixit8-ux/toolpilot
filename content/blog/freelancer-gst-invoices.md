---
title: "How to Create GST-Compliant Invoices as a Freelancer in India (FY 2026-27)"
slug: "freelancer-gst-invoices"
excerpt: "As a freelancer, you must charge GST once your turnover crosses the threshold and issue a tax invoice with your GSTIN, HSN/SAC code and the correct CGST/SGST or IGST split. This guide walks through every required field and a ready-to-use invoice format."
seoTitle: "How to Create GST-Compliant Invoices as a Freelancer"
seoDescription: "GST compliant invoice for freelancer India FY 2026-27. Step-by-step template with HSN/SAC codes, CGST SGST IGST breakdown, and common mistakes to avoid."
category: "Business Tools"
author: "Sandeep Dixit"
order: 5
faqs:
  - question: "Do I need to charge GST if my turnover is below ₹20 lakh?"
    answer: "No. Service providers with turnover below ₹20 lakh (₹10 lakh in special category states) are generally exempt from GST registration. You can mark invoices as GST not applicable, but you cannot charge GST or claim input tax credit until you register."
  - question: "Can I raise invoices without a GSTIN?"
    answer: "Yes, if your turnover is below the registration threshold. However, you cannot charge GST, and business clients cannot claim input tax credit. Many freelancers register voluntarily to work with larger B2B clients."
  - question: "What if my client deducts TCS on my invoices?"
    answer: "If your client is an e-commerce operator, they may deduct TCS under Section 52 of the CGST Act. You receive the net amount, and the TCS credit appears in your electronic cash ledger for future GST payments."
  - question: "How long should I keep copies of my invoices?"
    answer: "GST records must generally be retained for 72 months (six years) from the due date of the annual return for that year. Digital PDF copies count as valid records, and keeping a cloud backup protects against loss."
---

Once you are registered under GST as a freelancer, consultant or sole proprietor, every invoice for a taxable service should be a proper tax invoice. It needs a unique invoice number and date, your GSTIN, your client's details, the right HSN or SAC code, the taxable value and the correct tax split: CGST and SGST for a same-state client, or IGST for a client in another state. This guide lists the required fields, shows worked examples and explains how to create one with ToolPilot Pro's [Invoice Generator](/tools/invoice-generator), which runs locally in your browser.

## 1. What Makes a GST Invoice Valid?

A valid tax invoice lets your client claim input tax credit (ITC) and lets the department match it with your GSTR-1. Under GST law, a tax invoice should carry these details.

- **Invoice number:** A unique, consecutive serial number of up to 16 characters, using only letters, digits, slash or hyphen. A financial-year format such as `INV-2026-001` is easy to track.
- **Invoice date:** The date the invoice is issued.
- **Supplier details:** Legal name, trade name if any, address, state and GSTIN.
- **Recipient details:** Name and address. For B2B, add the client's GSTIN and state code; for B2C, "Unregistered" with the delivery state is acceptable.
- **HSN or SAC code:** The classification code. HSN for goods runs from 2 to 8 digits; SAC for services is usually 6 digits, such as 9983 for accounting and tax consultancy.
- **Description of service:** A clear scope, such as "GST compliance consultancy for Q4 2026".
- **Taxable value:** The value before GST, after any trade discount shown separately.
- **Tax rate and amount:** CGST and SGST shown separately for an intra-state supply, or IGST for an inter-state supply, with the rate and amount for each line or a rate-wise summary.
- **Total:** The invoice total in figures and in words.
- **Signature and declaration:** A physical or digital signature of the supplier or authorised person, along with the declaration.
- **Reverse charge:** Whether tax is payable on reverse charge (Yes or No).

A registered freelancer charges GST on B2C supplies as well as B2B supplies. Only a composition dealer or a supplier of exempt goods and services issues a bill of supply instead of a tax invoice.

### Choosing an Invoice Number Format

| Format | Example | Pros | Cons |
|---|---|---|---|
| **FY-based** | `INV-2026-001` | Clear link to the financial year, easy to audit | Series resets each year |
| **Incremental** | `001`, `002` | Simple and timeless | No year reference |
| **Client-based** | `CLIENTA-001` | Easy to find a client's invoices | Not a clean primary series on its own |

Use one series, keep it consecutive and avoid gaps. A financial-year series such as `INV-2026-001` is the safest choice for a freelancer.

## 2. CGST and SGST vs IGST on Freelancer Invoices

Which tax you charge depends on where you and your client are located, not where the work is performed. For most services, the place of supply is the location of the recipient.

### Same-State Client (Intra-State Supply)

If you and your client are in the same state, split the applicable rate equally between CGST and SGST. At 18% GST, charge 9% CGST and 9% SGST. A freelance graphic designer in Pune, Maharashtra, billing a client in Nashik, Maharashtra, falls in this category.

| Field | What applies |
|---|---|
| GST type | CGST + SGST |
| Rate at 18% GST | 9% CGST + 9% SGST |
| Who receives it | Centre receives CGST, Maharashtra receives SGST |
| Total GST on ₹40,000 | ₹3,600 CGST + ₹3,600 SGST = ₹7,200 |

### Different-State Client (Inter-State Supply)

If you and your client are in different states, charge only IGST. At 18%, the invoice shows a single line of IGST at 18%. A Delhi consultant billing a client in Bengaluru, Karnataka, charges IGST. The Centre collects IGST and apportions it to the destination state.

| Field | What applies |
|---|---|
| GST type | IGST only |
| Rate at 18% GST | 18% IGST |
| Who receives it | Centre, then apportioned to the destination state |
| Total GST on ₹40,000 | ₹7,200 IGST |

### When Reverse Charge Applies

Reverse charge is not decided by whether the supply is intra-state or inter-state. It applies only to specific notified supplies, such as goods transport agency services, legal services from advocates, sponsorship and certain director services. When it applies, the supplier does not charge GST and the recipient pays it. Mark the invoice "Tax payable on reverse charge".

## 3. Step-by-Step: Build the Invoice

Use this sequence each time you raise a tax invoice so the invoice stays consistent with your returns.

1. **Confirm the place of supply:** Compare your state with the client's state, which appears in the first two digits of their GSTIN. Same state means CGST and SGST; different state means IGST.
2. **Verify client details:** Check the GSTIN, legal name, address and state on the GST portal. For a B2C client, record the name and delivery state.
3. **Pick the SAC code and rate:** Most IT, management and professional consulting services carry 18% GST; accounting and tax consultancy commonly uses SAC 9983. Check the current rate schedule for your exact service.
4. **Calculate the taxable value and split the tax:** Take your fee after any discount, then for 18% GST multiply by 9% for CGST and 9% for SGST, or by 18% for IGST. Use ToolPilot Pro's [GST Calculator](/tools/gst-calculator) to check the figures before you send the invoice.
5. **Complete the invoice:** Write the total in words and figures, add the declaration and signature, and mark whether tax is payable on reverse charge.
6. **Record and retain:** Report the invoice in GSTR-1 by the 11th of the following month for monthly filers, or the quarterly date under QRMP. Keep records for 72 months, or six years, from the due date of the annual return for that year.

### Sample Invoice Layout

| Field | Example |
|---|---|
| Title | Tax Invoice |
| Supplier GSTIN | 27AAAAA0000A1Z5 |
| Supplier name and address | ABC and Associates, 123 MG Road, Pune, Maharashtra 411001 |
| Invoice number and date | INV-2026-001 dated 05/12/2026 |
| Customer GSTIN | 27BBBBB0000B1Z2 |
| Customer name and address | XYZ Enterprises, 45 GST Road, Nashik, Maharashtra 422001 |
| SAC code | 9983, accounting and tax consultancy |
| Taxable value | ₹40,000 |
| CGST at 9% | ₹3,600 |
| SGST at 9% | ₹3,600 |
| Grand total | ₹47,200 (Rupees Forty-Seven Thousand Two Hundred Only) |

## 4. Worked Example: Freelance Consultancy Invoice

Anand Kumar is a GST-registered freelance consultant in Pune, Maharashtra. His turnover in FY 2025-26 was ₹22 lakh, above the ₹20 lakh threshold for services. His client, XYZ Pvt Ltd in Mumbai, is also GST-registered. The work is quarterly GST compliance consultancy for Q4, October to December 2026, and the invoice date is 01/12/2026.

Both parties are in Maharashtra, so this is an intra-state supply and CGST and SGST apply at 18%.

- **Step 1, SAC code:** 9983 for accounting and tax consultancy.
- **Step 2, taxable value:** ₹40,000 quarterly retainer with no discount.
- **Step 3, GST split:** CGST at 9% is ₹3,600; SGST at 9% is ₹3,600; total GST is ₹7,200.
- **Step 4, grand total:** ₹40,000 plus ₹7,200 equals ₹47,200.
- **Step 5, invoice details:** Supplier GSTIN 27AKKPK1234A1Z5, customer GSTIN 27ABCDE1234F1Z3, invoice INV-2026-001 dated 01/12/2026, SAC 9983, total ₹47,200.
- **Step 6, after issuing:** Email the PDF to the client, report the invoice in GSTR-1 for December 2026 (due 11 January 2027 for a monthly filer), and keep a copy for 72 months. The client claims ITC of ₹7,200 in GSTR-3B.

## 5. Common GST Invoice Mistakes Freelancers Make

| Mistake | What can go wrong | How to fix |
|---|---|---|
| Charging IGST on a same-state client | Wrong tax head; interest at 18% per annum and penalty under Section 73 or 74 | Use CGST and SGST when the states match |
| Omitting the client's GSTIN on a B2B invoice | The client's ITC can be blocked and GSTR-2B shows a mismatch | Add the correct GSTIN and verify it on the portal |
| Missing or wrong SAC code | Incomplete invoice and avoidable scrutiny | Use the right SAC and a clear description |
| Choosing the wrong GST rate | Short payment and interest | Check the 0%, 5%, 12%, 18% and 28% schedule for your service |
| Arithmetic errors | Total mismatch between invoice and return | Recheck taxable value plus CGST plus SGST, or plus IGST |
| Not reporting the invoice in GSTR-1 | The client sees a mismatch and your return is incomplete | File GSTR-1 by the due date for the invoice month |

## 6. Free Invoice Generators vs Paid Software

| Feature | Free tools | Paid software |
|---|---|---|
| Cost | Free | Monthly or annual subscription |
| GST split | Manual entry or built-in calculation | Usually automated from the rate you select |
| HSN and SAC handling | You enter the code | Often suggests codes from a database |
| PDF download | Usually yes | Yes, often with branding |

For a freelancer with a steady client base, a free generator covers most needs. ToolPilot Pro's [Invoice Generator](/tools/invoice-generator) runs in your browser with local browser processing, so your details are not sent to a server, and you can download a PDF invoice with the tax split you have checked. Verify the final PDF against the checklist above and confirm the client's GSTIN on the GST portal.

## 7. GST Threshold and Registration for Freelancers

A service provider generally needs to register for GST once aggregate turnover crosses ₹20 lakh in a financial year, or ₹10 lakh in special-category states. Aggregate turnover includes taxable, exempt and export supplies, so count all clients, not just one project. Below the threshold, you can issue a normal invoice without GST, but must not call it a tax invoice or charge GST. Many freelancers register voluntarily because larger B2B clients want an input tax credit invoice.

The composition scheme for services allows a flat 6% on turnover up to ₹50 lakh, but it denies input tax credit and does not allow inter-state supplies. For goods, the composition limit is ₹1.5 crore, or ₹75 lakh in special-category states. If you cross the threshold, register promptly and charge GST from the date you become liable.
