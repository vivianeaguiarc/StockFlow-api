import { z } from 'zod'

/**
 * E-mail normalizado: sem espaços nas pontas e em minúsculas.
 *
 * Na prática nenhum provedor diferencia maiúsculas no e-mail, então
 * "Ana@Example.com" e "ana@example.com" precisam ser a mesma conta. Gravar
 * sempre em minúsculas faz o índice único do banco valer para os dois.
 */
export function emailSchema(message: string) {
  return z.string().trim().toLowerCase().email(message)
}
