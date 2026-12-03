// Same static till (tag 01 stays 11). Tag 54 is only the amount. Tag 12 is a one-time code this till rejects.
const TILL_QR =
  '000201010211260600020528760032d5e12474937143aa91dcfd3f9e409dd60108WMBLPKKA0224PK10JCMA0010101041125127520482995802PK5910Imran Shop6010Rawalpindi530358662460214+92-1041125127061103041125127070998171434863046A10'

type Field = { tag: string; value: string }

function parse(data: string): Field[] {
  const out: Field[] = []
  let i = 0
  while (i < data.length) {
    const tag = data.slice(i, i + 2)
    const len = Number(data.slice(i + 2, i + 4))
    const value = data.slice(i + 4, i + 4 + len)
    if (!/^\d{2}$/.test(tag) || value.length !== len) throw new Error('Bad payment QR')
    out.push({ tag, value })
    i += 4 + len
  }
  return out
}

function crc16(data: string): string {
  let crc = 0xffff
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

function encode(fields: Field[]): string {
  return fields.map((field) => field.tag + String(field.value.length).padStart(2, '0') + field.value).join('')
}

export function paymentQrPayload(amount: number): string {
  const value = amount.toFixed(2)
  if (!(amount > 0) || value.length > 13) throw new Error('Amount cannot be put in the QR')
  const fields = parse(TILL_QR).filter((field) => field.tag !== '63' && field.tag !== '54')
  const currencyAt = fields.findIndex((field) => field.tag === '53')
  fields.splice(currencyAt + 1, 0, { tag: '54', value })
  const body = `${encode(fields)}6304`
  return body + crc16(body)
}

export function paymentQrSelfCheck(): void {
  const original = parse(TILL_QR)
  if (crc16(TILL_QR.slice(0, -4)) !== original.at(-1)?.value) throw new Error('till qr crc')
  const sample = paymentQrPayload(125)
  const fields = parse(sample)
  if (!sample.startsWith('000201010211')) throw new Error('till qr must stay static')
  if (!sample.includes('5406125.00')) throw new Error('amount tag')
  if (crc16(sample.slice(0, -4)) !== fields.at(-1)?.value) throw new Error('sample crc')
  if (fields.find((field) => field.tag === '28')?.value !== original.find((field) => field.tag === '28')?.value) {
    throw new Error('account changed')
  }
}

if (import.meta.env?.DEV) paymentQrSelfCheck()
