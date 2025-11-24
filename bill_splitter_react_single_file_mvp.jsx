import Head from 'next/head'
import { useState, useEffect } from 'react'

export default function Home() {
  // Store inputs as strings so empty inputs are allowed and controlled, but parse them safely before math
  const [total, setTotal] = useState('0')
  const [people, setPeople] = useState('2')
  const [tax, setTax] = useState('0')
  const [tip, setTip] = useState('0')
  const [shares, setShares] = useState([])
  const [customShares, setCustomShares] = useState({})
  const [rounding, setRounding] = useState(true)

  // Recalculate whenever inputs change
  useEffect(() => {
    calculate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, people, tax, tip, customShares, rounding])

  // Robust parsing helper — never throws, always returns a finite number (defaults to 0)
  function toNumberSafe(value) {
    // catch null/undefined early
    if (value === null || value === undefined) return 0

    // If it's already a number
    if (typeof value === 'number') return Number.isFinite(value) ? value : 0

    // If it's an object (like an event) try to coerce to string carefully
    try {
      let s = ''
      if (typeof value === 'string') {
        s = value
      } else if (typeof value === 'object') {
        // avoid calling .toString on weird objects that may throw — use JSON fallback
        try {
          s = String(value)
        } catch (e) {
          s = JSON.stringify(value)
        }
      } else {
        s = String(value)
      }

      if (!s) return 0
      s = s.trim()
      if (s === '') return 0

      // Remove common thousands separators (commas) before parsing
      const cleaned = s.replace(/,/g, '')
      const n = parseFloat(cleaned)
      return Number.isFinite(n) ? n : 0
    } catch (e) {
      // In any unexpected case return 0 rather than throwing
      return 0
    }
  }

  function calculate() {
    // parse the main numeric inputs safely
    const t = toNumberSafe(total)
    const taxPct = toNumberSafe(tax)
    const tipPct = toNumberSafe(tip)

    const taxAmt = t * (taxPct / 100)
    const tipAmt = t * (tipPct / 100)
    const grand = t + taxAmt + tipAmt

    // parse people count and ensure integer >= 1
    const peopleCountRaw = Math.floor(toNumberSafe(people))
    const peopleCount = Math.max(1, isFinite(peopleCountRaw) ? peopleCountRaw : 1)

    // create base shares array
    const base = Array.from({ length: peopleCount }, () => 0)
    const customKeys = Object.keys(customShares || {})

    // Sum fixed custom share amounts (safe parse)
    let fixedTotal = 0
    customKeys.forEach(k => {
      const val = toNumberSafe(customShares[k])
      fixedTotal += val
    })

    // If fixedTotal exceeds grand, we will still allocate fixed amounts and remaining slots get 0
    const remaining = Math.max(0, grand - fixedTotal)
    const remainingSlots = Math.max(0, peopleCount - customKeys.length)
    const perRemaining = remainingSlots > 0 ? remaining / remainingSlots : 0

    const computed = base.map((_, idx) => {
      if (Object.prototype.hasOwnProperty.call(customShares, String(idx))) {
        return toNumberSafe(customShares[idx])
      }
      return perRemaining
    })

    const final = computed.map(x => (rounding ? Math.round(x * 100) / 100 : x))
    setShares(final)
  }

  function setCustom(idx, val) {
    // keep custom values as strings (user-friendly) but calculation will parse them
    setCustomShares(prev => ({ ...prev, [idx]: val }))
  }

  function reset() {
    setTotal('0')
    setPeople('2')
    setTax('0')
    setTip('0')
    setCustomShares({})
    setRounding(true)
    setShares([])
  }

  function exportReport() {
    const report = {
      total: toNumberSafe(total),
      people: Math.max(1, Math.floor(toNumberSafe(people)) || 1),
      tax: toNumberSafe(tax),
      tip: toNumberSafe(tip),
      rounding,
      shares
    }
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'bill-split-report.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  // --- Development-only tests run in console to help detect edge cases quickly ---
  useEffect(() => {
    if (process && process.env && process.env.NODE_ENV === 'development') {
      console.group('Bill Splitter — dev tests')
      console.log('toNumberSafe null ->', toNumberSafe(null))
      console.log('toNumberSafe "" ->', toNumberSafe(''))
      console.log('toNumberSafe "  1,234.56 " ->', toNumberSafe('  1,234.56 '))
      console.log('toNumberSafe {} ->', toNumberSafe({}))
      console.log('toNumberSafe [] ->', toNumberSafe([]))
      console.log('Example calculate with total="100", tax="10", tip="5"')
      setTotal('100')
      setTax('10')
      setTip('5')
      setPeople('3')
      setCustomShares({})
      console.groupEnd()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <Head>
        <title>Simple Bill Splitter — Split bills easily</title>
        <meta name="description" content="Split bills quickly: tax, tip, custom shares, and exportable reports. Mobile friendly." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className="w-full max-w-3xl bg-white rounded-2xl shadow p-6">
        <h1 className="text-2xl font-semibold mb-4">Bill Splitter</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Total bill amount</label>
            <input
              type="number"
              inputMode="decimal"
              value={total}
              onChange={e => setTotal(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Number of people</label>
            <input
              type="number"
              min={1}
              value={people}
              onChange={e => setPeople(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Tax (%)</label>
            <input
              type="number"
              inputMode="decimal"
              value={tax}
              onChange={e => setTax(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Tip (%)</label>
            <input
              type="number"
              inputMode="decimal"
              value={tip}
              onChange={e => setTip(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
            />
          </div>

          <div className="md:col-span-2">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={rounding} onChange={e => setRounding(e.target.checked)} />
              Round to 2 decimals
            </label>
          </div>
        </div>

        <hr className="my-4" />

        <div>
          <h2 className="text-lg font-medium">Custom shares (optional)</h2>
          <p className="text-sm text-gray-500">Enter fixed amounts for specific people. Leave blank to auto-split remaining equally.</p>

          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            {Array.from({ length: Math.max(1, Math.floor(toNumberSafe(people)) || 1) }).map((_, i) => (
              <div key={i} className="p-3 border rounded">
                <div className="flex justify-between items-center">
                  <strong>Person {i + 1}</strong>
                  <input
                    placeholder="fixed amount?"
                    type="number"
                    inputMode="decimal"
                    value={customShares[i] || ''}
                    onChange={e => setCustom(i, e.target.value)}
                    className="w-28 rounded border p-1"
                  />
                </div>
                <div className="mt-2">
                  Share: <strong>{shares[i] !== undefined ? Number(shares[i]).toFixed(2) : '—'}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={exportReport} className="px-4 py-2 bg-blue-600 text-white rounded">Export Report</button>
          <button onClick={reset} className="px-4 py-2 border rounded">Reset</button>
        </div>

        <footer className="mt-6 text-sm text-gray-500">Made with ♥ — Simple Bill Splitter</footer>
      </main>
    </div>
  )
}
