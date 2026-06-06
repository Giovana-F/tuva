const { autenticar } = require('../middlewares/autenticar')
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function sessaoRoutes(app) {

  // ── 1. Buscar por PIN - DEVE VIR ANTES de /:id ──
  app.get('/pin/:pin', async (request, reply) => {
    try {
      const { pin } = request.params

      const sessao = await prisma.sessao.findUnique({
        where: { pin: String(pin) },
        include: {
          quiz: {
            select: { titulo: true, perguntas: true }
          },
          
        }
      })

      if (!sessao) {
        return reply.status(404).send({ erro: 'PIN inválido. Verifique o código.' })
      }

      if (sessao.status === 'ENCERRADA') {
        return reply.status(400).send({ erro: 'Essa sessão já foi encerrada pelo professor.' })
      }

      return reply.send({ sessao })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro interno ao buscar a sessão.' })
    }
  })

  // ── 2. Buscar por ID ──
  app.get('/:id', { preHandler: autenticar }, async (request, reply) => {
    try {
      const { id } = request.params

      const sessao = await prisma.sessao.findUnique({
        where: { id },
        include: {
          quiz: {
            select: { titulo: true, perguntas: true }
          },
          participacoes: true
        }
      })

      if (!sessao) {
        return reply.status(404).send({ erro: 'Sessão não encontrada.' })
      }

      return reply.send({ sessao })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao buscar sessão.' })
    }
  })

  // ── 3. Criar sessão ──
  app.post('/', { preHandler: autenticar }, async (request, reply) => {
    try {
      const { quizId } = request.body

      const pin = String(Math.floor(100000 + Math.random() * 900000))

      const sessao = await prisma.sessao.create({
        data: { quizId, pin, status: 'AGUARDANDO' }
      })

      return reply.status(201).send({ sessao })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao criar sessão.' })
    }
  })

  // ── 4. Encerrar sessão ──
  app.patch('/:id/encerrar', { preHandler: autenticar }, async (request, reply) => {
    try {
      const { id } = request.params

      const sessao = await prisma.sessao.update({
        where: { id },
        data: { status: 'ENCERRADA' }
      })

      return reply.send({ mensagem: 'Sessão encerrada com sucesso!', sessao })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao encerrar a sessão.' })
    }
  })
}

module.exports = sessaoRoutes