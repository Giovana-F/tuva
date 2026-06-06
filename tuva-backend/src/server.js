require('dotenv').config() // <-- O primeiro de tudo!

const Fastify = require('fastify')
const cors = require('@fastify/cors')
const jwt = require('@fastify/jwt')

const authRoutes = require('./routes/auth')
const quizRoutes = require('./routes/quiz')
const sessaoRoutes = require('./routes/sessao')
const relatorioRoutes = require('./routes/relatorio')

// Importa a função limpa do arquivo de socket que organizamos
const inicializarSocket = require('./socket') 

const app = Fastify({ logger: true })

// ── Plugins ──
app.register(cors, {
  origin: ["https://tuva-frontend.vercel.app", "http://localhost:3000"],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
})
app.register(jwt, {
  secret: process.env.JWT_SECRET || 'chave_secreta_padrao_para_evitar_erro_no_deploy'
})

// ── Rotas ──
app.register(authRoutes, { prefix: '/auth' })
app.register(quizRoutes, { prefix: '/quiz' })
app.register(sessaoRoutes, { prefix: '/sessao' })
app.register(relatorioRoutes, { prefix: '/relatorio' })

// ── Configuração do Socket.io integrado ao Fastify ──
app.ready(err => {
  if (err) {
    app.log.error(err)
    process.exit(1)
  }

  // Passa o servidor HTTP interno do Fastify para o Socket.js gerenciar na mesma porta!
  inicializarSocket(app.server) 
  app.log.info('🔌 Módulo Socket.io integrado com sucesso ao Fastify')
})

// ── Iniciar servidor ──
const PORT = process.env.PORT ? Number(process.env.PORT) : 3001

app.listen({ port: PORT, host: '0.0.0.0' }, (err) => {
  if (err) {
    app.log.error(err)
    process.exit(1)
  }
  console.log(`✅ Servidor Tuva rodando na porta ${PORT}`)
})