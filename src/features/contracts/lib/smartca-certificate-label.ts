import type { MobileSmartCaCertificate } from '../api/contracts-api'

export interface CertificateLabel {
  title: string
  detail: string
}

/** VNPT service type of the certificate integrated with TH PropTech (the other kind is `SMARTCA`). */
const INTEGRATED_SERVICE_TYPE = 'ESEAL'

export const INTEGRATED_CERTIFICATE_REQUIRED_MESSAGE =
  'Hãy chọn chứng thư tích hợp (eSeal) của TH PropTech để ký.'

export function isIntegratedCertificate(
  certificate: MobileSmartCaCertificate
): boolean {
  return certificate.serviceType?.toUpperCase() === INTEGRATED_SERVICE_TYPE
}

/** One certificate needs no choice; with several, the single integrated one is the right default. */
export function defaultCertificateSerial(
  certificates: MobileSmartCaCertificate[]
): string {
  if (certificates.length === 1) return certificates[0]?.serialNumber ?? ''
  const integrated = certificates.filter(isIntegratedCertificate)
  return integrated.length === 1 ? (integrated[0]?.serialNumber ?? '') : ''
}

/** Set when the chosen certificate is an ordinary one although an integrated one is available. */
export function certificateChoiceProblem(
  certificates: MobileSmartCaCertificate[] | null,
  serial: string
): string | null {
  if (!certificates || !serial) return null
  const chosen = certificates.find(item => item.serialNumber === serial)
  if (!chosen || isIntegratedCertificate(chosen)) return null
  return certificates.some(isIntegratedCertificate)
    ? INTEGRATED_CERTIFICATE_REQUIRED_MESSAGE
    : null
}

/** 9 digits or more is an ID/tax number; never show one in a picker. */
const LONG_NUMBER = /\d{9,}/g

/** Reads one attribute (CN, O...) from an X.509 distinguished name such as `CN=A,UID=CCCD:079...,O=B`. */
function readAttribute(dn: string | undefined, key: string): string {
  if (!dn) return ''
  const part = dn
    .split(/,(?=\s*[A-Za-z.]+=)/)
    .map(item => item.trim())
    .find(item => item.toUpperCase().startsWith(`${key}=`))
  return part ? part.slice(key.length + 1).trim() : ''
}

function cleanName(value: string): string {
  return value
    .replace(/\b(CCCD|CMND|MST|UID)\s*[:=]?\s*\S*/gi, '')
    .replace(LONG_NUMBER, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function formatDay(value: string | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`
}

/**
 * What the signer sees when choosing a certificate: the holder's name and the validity
 * window, enough to tell two certificates apart. The subject's ID numbers, the issuer
 * details and the full serial stay out of the UI; the serial is only shown by its tail.
 */
export function describeCertificate(
  certificate: MobileSmartCaCertificate
): CertificateLabel {
  const title =
    cleanName(readAttribute(certificate.subject, 'CN')) || 'Chứng thư số'
  const from = formatDay(certificate.validFrom)
  const to = formatDay(certificate.validTo)
  const validity =
    from && to ? `${from} - ${to}` : to ? `Hiệu lực đến ${to}` : ''
  const tail = certificate.serialNumber.slice(-4)
  const kind = certificate.serviceType
    ? isIntegratedCertificate(certificate)
      ? 'Chứng thư tích hợp (eSeal)'
      : 'Chứng thư thường (SmartCA)'
    : null
  // Two certificates of one person share a name, so the kind is what tells them apart.
  const detail = [kind ? title : '', validity, tail ? `Mã …${tail}` : '']
    .filter(Boolean)
    .join(' · ')
  return { title: kind ?? title, detail }
}
