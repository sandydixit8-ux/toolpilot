import { NextRequest, NextResponse } from "next/server";

interface AmortizationRow {
  month: number;
  emi: number;
  principal: number;
  interest: number;
  balance: number;
}

interface CalculationResult {
  loanAmount: number;
  annualRate: number;
  tenureMonths: number;
  monthlyRate: number;
  emi: number;
  totalPayment: number;
  totalInterest: number;
  schedule: AmortizationRow[];
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const loanAmount = Number(body.loanAmount);
    const annualRate = Number(body.annualRate);
    const tenureMonths = Number(body.tenureMonths);

    if (!loanAmount || loanAmount <= 0) {
      return NextResponse.json({ success: false, error: { code: "INVALID_INPUT", message: "Loan amount must be greater than 0" } }, { status: 400 });
    }
    if (annualRate < 0 || annualRate > 50) {
      return NextResponse.json({ success: false, error: { code: "INVALID_INPUT", message: "Annual interest rate must be between 0 and 50" } }, { status: 400 });
    }
    if (!tenureMonths || tenureMonths <= 0 || tenureMonths > 600) {
      return NextResponse.json({ success: false, error: { code: "INVALID_INPUT", message: "Tenure must be between 1 and 600 months" } }, { status: 400 });
    }

    const monthlyRate = annualRate / 12 / 100;
    let emi: number;
    if (monthlyRate === 0) {
      emi = loanAmount / tenureMonths;
    } else {
      emi = (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) / (Math.pow(1 + monthlyRate, tenureMonths) - 1);
    }

    const schedule: AmortizationRow[] = [];
    let balance = loanAmount;
    let totalInterest = 0;

    for (let month = 1; month <= tenureMonths; month++) {
      const interest = balance * monthlyRate;
      const principal = emi - interest;
      balance = Math.max(0, balance - principal);
      totalInterest += interest;
      schedule.push({
        month,
        emi: Math.round(emi * 100) / 100,
        principal: Math.round(principal * 100) / 100,
        interest: Math.round(interest * 100) / 100,
        balance: Math.round(balance * 100) / 100,
      });
    }

    const result: CalculationResult = {
      loanAmount,
      annualRate,
      tenureMonths,
      monthlyRate: Math.round(monthlyRate * 10000) / 10000,
      emi: Math.round(emi * 100) / 100,
      totalPayment: Math.round(emi * tenureMonths * 100) / 100,
      totalInterest: Math.round(totalInterest * 100) / 100,
      schedule,
    };

    return NextResponse.json({ success: true, data: result });
  } catch {
    return NextResponse.json({ success: false, error: { code: "SERVER_ERROR", message: "Calculation failed" } }, { status: 500 });
  }
}
