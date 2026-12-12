import helmet from 'helmet'

import { env } from '../../config/env.js'

export function createHelmetMiddleware(nodeEnv: string = env.NODE_ENV) {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'script-src': ["'self'", "'unsafe-inline'"],
        'style-src': ["'self'", "'unsafe-inline'"],
        'img-src': ["'self'", 'data:', 'https:'],
        // Em produção (HTTPS) o navegador deve trocar http por https nos recursos.
        // Fora dela a API roda em http: com a diretiva, acessar por um endereço
        // que não seja localhost (IP da rede, nome do container) faz o navegador
        // pedir o CSS/JS do Swagger em https, que não existe, e a página fica em branco.
        'upgrade-insecure-requests': nodeEnv === 'production' ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
}
