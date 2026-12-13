/**
 * Mascara um e-mail para log: mantém a primeira letra e o domínio, o
 * suficiente para investigar um ataque sem gravar o endereço completo.
 * "maria.silva@acme.com" -> "m***@acme.com"
 */
export function maskEmail(email: string): string {
  const atIndex = email.lastIndexOf('@')

  if (atIndex <= 0) {
    return '***'
  }

  return `${email[0]}***${email.slice(atIndex)}`
}
