import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { formatMoney } from '../lib/currency'
import { paymentQrPayload } from '../lib/paymentQr'
import { activeColorChoice, colorsFor, qrModuleColor } from '../lib/colorThemes'
import type { CurrencyOption } from '../types'

const PAYMENT_TILL_URL = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/company-assets/logo/biscuitscrumb-pay.png`
const PAYMENT_METHOD = 'QR payment'

type Step = 'amount' | 'pay'

type Props = {
  open: boolean
  balance: number
  currency: string
  currencies: CurrencyOption[]
  onClose: () => void
  onPay: (amount: number, method: string, receipt: File) => Promise<void>
}

export function PayPayableModal({
  open,
  balance,
  currency,
  currencies,
  onClose,
  onPay,
}: Props) {
  const [step, setStep] = useState<Step>('amount')
  const [mode, setMode] = useState<'full' | 'custom'>('full')
  const [customAmount, setCustomAmount] = useState('')
  const [receipt, setReceipt] = useState<File | null>(null)
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [qrUrl, setQrUrl] = useState<string | null>(null)
  const [qrInk, setQrInk] = useState('#0c3d32')

  useEffect(() => {
    if (!open) return
    setStep('amount')
    setMode('full')
    setCustomAmount(balance > 0 ? String(balance) : '')
    setReceipt(null)
    setReceiptPreview(null)
    setError(null)
    setBusy(false)
  }, [open, balance])

  useEffect(() => {
    if (!receipt) {
      setReceiptPreview(null)
      return
    }
    const url = URL.createObjectURL(receipt)
    setReceiptPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [receipt])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, busy, onClose])

  const payAmount =
    mode === 'full' ? balance : Math.max(0, Number.parseFloat(customAmount) || 0)

  useEffect(() => {
    const read = () => {
      const mode = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
      setQrInk(qrModuleColor(colorsFor(activeColorChoice(), mode).accent))
    }
    read()
    const obs = new MutationObserver(read)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme'] })
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    if (!open || step !== 'pay' || currency.toUpperCase() !== 'PKR' || !(payAmount > 0)) {
      setQrUrl(null)
      return
    }
    let cancelled = false
    QRCode.toDataURL(paymentQrPayload(payAmount), {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 520,
      color: { dark: qrInk, light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrUrl(url)
      })
      .catch(() => {
        if (!cancelled) setQrUrl(null)
      })
    return () => {
      cancelled = true
    }
  }, [open, step, currency, payAmount, qrInk])

  if (!open) return null

  const canConfirm = Boolean(receipt) && !busy
  const amountLabel = formatMoney(payAmount > 0 ? payAmount : balance, currency, currencies)

  function goPayNow() {
    setError(null)
    if (balance <= 0) {
      setError('Nothing to pay right now.')
      return
    }
    if (!(payAmount > 0)) {
      setError('Enter a valid amount.')
      return
    }
    if (payAmount > balance + 0.001) {
      setError('Amount cannot exceed your payable balance.')
      return
    }
    setStep('pay')
  }

  async function confirmPay() {
    if (!receipt) return
    setBusy(true)
    setError(null)
    try {
      await onPay(payAmount, PAYMENT_METHOD, receipt)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Payment failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div
        className={`modal pay-modal pay-modal-${step}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-modal-title"
      >
        <div className="modal-head pay-modal-head">
          <div>
            <p className="pay-kicker">{step === 'amount' ? 'Payable' : 'QR payment'}</p>
            <h2 id="pay-modal-title">{step === 'amount' ? 'Pay your balance' : 'Scan and pay'}</h2>
          </div>
          <button type="button" className="btn ghost sm" onClick={onClose} disabled={busy}>
            Close
          </button>
        </div>

        {step === 'amount' ? (
          <div className="pay-step pay-step-amount">
            <div className="pay-amount-hero">
              <span className="pay-amount-label">Due now</span>
              <strong className="pay-amount-value">{formatMoney(balance, currency, currencies)}</strong>
            </div>

            <div className="pay-mode-row pay-segment">
              <button
                type="button"
                className={`btn pay-mode-btn ${mode === 'full' ? 'primary' : 'ghost'}`}
                onClick={() => setMode('full')}
              >
                Full amount
              </button>
              <button
                type="button"
                className={`btn pay-mode-btn ${mode === 'custom' ? 'primary' : 'ghost'}`}
                onClick={() => setMode('custom')}
              >
                Custom
              </button>
            </div>

            {mode === 'custom' && (
              <label className="pay-custom-amount">
                Amount to pay
                <input
                  type="number"
                  min={0.01}
                  step="0.01"
                  max={balance}
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="0.00"
                />
              </label>
            )}

            {error && <p className="error">{error}</p>}

            <div className="modal-footer">
              <button type="button" className="btn ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="button" className="btn primary" onClick={goPayNow} disabled={balance <= 0}>
                Continue
              </button>
            </div>
          </div>
        ) : (
          <div className="pay-step pay-step-qr">
            <div className="pay-summary">
              <span>Paying</span>
              <strong>{amountLabel}</strong>
            </div>

            <div className="receipt-upload">
              {qrUrl ? (
                <div className="pay-qr-stage">
                  <div className="pay-qr-card">
                    <div className="pay-qr-plate">
                      <img src={qrUrl} alt="Payment QR" className="pay-qr" />
                    </div>
                  </div>
                </div>
              ) : (
                <img src={PAYMENT_TILL_URL} alt="BiscuitsCrumb payment code" className="pay-till" />
              )}

              <label className={`pay-receipt-field${receipt ? ' has-file' : ''}`}>
                <span className="pay-receipt-title">
                  {receipt ? 'Proof attached' : 'Upload payment proof'}
                </span>
                <span className="pay-receipt-copy">
                  {receipt ? receipt.name : 'Screenshot or image from your payment app'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setReceipt(e.target.files?.[0] ?? null)}
                />
              </label>

              {receiptPreview && (
                <img src={receiptPreview} alt="Payment proof preview" className="receipt-preview" />
              )}
            </div>

            {error && <p className="error">{error}</p>}
            <div className="modal-footer">
              <button
                type="button"
                className="btn ghost"
                disabled={busy}
                onClick={() => {
                  setError(null)
                  setReceipt(null)
                  setStep('amount')
                }}
              >
                Back
              </button>
              <button
                type="button"
                className="btn primary"
                disabled={!canConfirm}
                onClick={() => void confirmPay()}
              >
                {busy ? 'Sending…' : 'Confirm payment'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
