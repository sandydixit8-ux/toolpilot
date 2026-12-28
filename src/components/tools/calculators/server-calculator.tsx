'use client';

import { useState } from 'react';
import { Loader2, Calculator, Download } from 'lucide-react';

interface AmortizationRow {
  month: number;
  emi: number;
  principal: number;
  interest: number;
  balance: number;
}

interface Result {
  loanAmount: number;
  annualRate: number;
  tenureMonths: number;
  emi: number;
  totalPayment: number;
  totalInterest: number;
  schedule: AmortizationRow[];
}

export function ServerCalculatorTool() {
  const [loanAmount, setLoanAmount] = useState('1000000');
  const [annualRate, setAnnualRate] = useState('8.5');
  const [tenureMonths, setTenureMonths] = useState('240');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);

  const handleCalculate = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch('/api/tools/server-calculator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loanAmount: Number(loanAmount),
          annualRate: Number(annualRate),
          tenureMonths: Number(tenureMonths),
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error?.message || 'Calculation failed');
        return;
      }
      setResult(data.data);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fmt = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const downloadCsv = () => {
    if (!result) return;
    const rows = ['Month,EMI,Principal,Interest,Balance'];
    for (const r of result.schedule) {
      rows.push(`${r.month},${r.emi},${r.principal},${r.interest},${r.balance}`);
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'amortization-schedule.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Loan Amount (₹)</label>
          <input
            type="number"
            value={loanAmount}
            onChange={(e) => setLoanAmount(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm"
            min="1"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Annual Interest Rate (%)</label>
          <input
            type="number"
            value={annualRate}
            onChange={(e) => setAnnualRate(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm"
            min="0"
            max="50"
            step="0.1"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tenure (months)</label>
          <input
            type="number"
            value={tenureMonths}
            onChange={(e) => setTenureMonths(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm"
            min="1"
            max="600"
          />
        </div>
      </div>

      <button
        onClick={handleCalculate}
        disabled={loading}
        className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
        {loading ? 'Calculating on server...' : 'Calculate on Server'}
      </button>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">Monthly EMI</p>
              <p className="text-lg font-bold text-gray-900 dark:text-gray-100">₹{fmt(result.emi)}</p>
            </div>
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">Total Payment</p>
              <p className="text-lg font-bold text-gray-900 dark:text-gray-100">₹{fmt(result.totalPayment)}</p>
            </div>
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">Total Interest</p>
              <p className="text-lg font-bold text-gray-900 dark:text-gray-100">₹{fmt(result.totalInterest)}</p>
            </div>
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">Tenure</p>
              <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{result.tenureMonths} months</p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Amortization Schedule ({result.schedule.length} months)</p>
            <button
              onClick={downloadCsv}
              className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              <Download className="h-3 w-3" /> Download CSV
            </button>
          </div>

          <div className="max-h-64 overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                <tr>
                  <th className="px-2 py-1.5 text-left">Month</th>
                  <th className="px-2 py-1.5 text-right">EMI</th>
                  <th className="px-2 py-1.5 text-right">Principal</th>
                  <th className="px-2 py-1.5 text-right">Interest</th>
                  <th className="px-2 py-1.5 text-right">Balance</th>
                </tr>
              </thead>
              <tbody>
                {result.schedule.map((row) => (
                  <tr key={row.month} className="border-t border-gray-100 dark:border-gray-800">
                    <td className="px-2 py-1">{row.month}</td>
                    <td className="px-2 py-1 text-right">{fmt(row.emi)}</td>
                    <td className="px-2 py-1 text-right">{fmt(row.principal)}</td>
                    <td className="px-2 py-1 text-right">{fmt(row.interest)}</td>
                    <td className="px-2 py-1 text-right">{fmt(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Calculation performed on the server. Results are approximate and for informational purposes only.
          </p>
        </div>
      )}
    </div>
  );
}
