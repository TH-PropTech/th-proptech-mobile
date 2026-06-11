export interface LoginInput {
  email: string
  password: string
}

export interface RegistrationInput {
  fullName: string
  phone: string
  email: string
  citizenId: string
  password: string
  confirmPassword: string
  acceptedTerms: boolean
}

export interface ConsultationInput {
  fullName: string
  phone: string
  interest: string
  message: string
}

type ValidationErrors<T> = Partial<Record<keyof T, string>>

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^(?:\+84|0)\d{9,10}$/
const citizenIdPattern = /^\d{9}(\d{3})?$/

export function validateLogin(
  input: LoginInput,
): ValidationErrors<LoginInput> {
  const errors: ValidationErrors<LoginInput> = {}

  if (!emailPattern.test(input.email.trim())) {
    errors.email = 'Email chưa đúng định dạng.'
  }
  if (input.password.length < 8) {
    errors.password = 'Mật khẩu cần ít nhất 8 ký tự.'
  }

  return errors
}

export function validateRegistration(
  input: RegistrationInput,
): ValidationErrors<RegistrationInput> {
  const errors: ValidationErrors<RegistrationInput> = {}

  if (input.fullName.trim().length < 2) {
    errors.fullName = 'Vui lòng nhập họ và tên.'
  }
  if (!phonePattern.test(input.phone.replace(/\s/g, ''))) {
    errors.phone = 'Số điện thoại chưa hợp lệ.'
  }
  if (!emailPattern.test(input.email.trim())) {
    errors.email = 'Email chưa đúng định dạng.'
  }
  if (!citizenIdPattern.test(input.citizenId.trim())) {
    errors.citizenId = 'CCCD cần có 9 hoặc 12 chữ số.'
  }
  if (input.password.length < 8) {
    errors.password = 'Mật khẩu cần ít nhất 8 ký tự.'
  }
  if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Mật khẩu xác nhận chưa khớp.'
  }
  if (!input.acceptedTerms) {
    errors.acceptedTerms = 'Bạn cần đồng ý điều khoản sử dụng.'
  }

  return errors
}

export function validateConsultation(
  input: ConsultationInput,
): ValidationErrors<ConsultationInput> {
  const errors: ValidationErrors<ConsultationInput> = {}

  if (input.fullName.trim().length < 2) {
    errors.fullName = 'Vui lòng nhập họ và tên.'
  }
  if (!phonePattern.test(input.phone.replace(/\s/g, ''))) {
    errors.phone = 'Số điện thoại chưa hợp lệ.'
  }
  if (!input.interest.trim()) {
    errors.interest = 'Vui lòng chọn nhu cầu tư vấn.'
  }

  return errors
}
