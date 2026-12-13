import { z } from 'zod'

export const PASSWORD_MIN_LENGTH = 8

/**
 * O bcrypt só considera os primeiros 72 bytes da senha: o que vier depois é
 * ignorado, e duas senhas longas com o mesmo começo virariam a mesma senha.
 * Por isso o limite é em bytes UTF-8 (acentos e emojis ocupam mais de um).
 */
export const PASSWORD_MAX_BYTES = 72

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_BYTES, `Password must be at most ${PASSWORD_MAX_BYTES} characters`)
  .refine((password) => Buffer.byteLength(password, 'utf8') <= PASSWORD_MAX_BYTES, {
    message: `Password must be at most ${PASSWORD_MAX_BYTES} bytes`,
  })
