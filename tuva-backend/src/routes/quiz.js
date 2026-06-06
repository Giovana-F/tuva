const { autenticar } = require('../middlewares/autenticar') // <-- Adicionadas as chaves aqui!
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function quizRoutes(app) {
  // Criar um novo quiz
  app.post('/', { preHandler: autenticar }, async (request, reply) => {
    try {
      const { titulo, perguntas } = request.body
      const professorId = request.user.id

      const quiz = await prisma.quiz.create({
        data: {
          titulo,
          perguntas,
          professorId
        }
      })

      return reply.status(201).send(quiz)
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao criar quiz.' })
    }
  })

  // Listar todos os quizzes do professor logado
  app.get('/', { preHandler: autenticar }, async (request, reply) => {
    try {
      const professorId = request.user.id
      const quizzes = await prisma.quiz.findMany({
        where: { professorId },
        orderBy: { criadoEm: 'desc' }
      })
      return reply.send(quizzes)
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao buscar quizzes.' })
    }
  })
  // ── Revisar perguntas com IA ──
  app.post('/temp/revisar', { preHandler: autenticar }, async (request, reply) => {
    try {
      const { perguntas } = request.body
      const { revisarPerguntas } = require('../services/ia')
      const sugestoes = await revisarPerguntas(perguntas)
      return reply.send({ sugestoes })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao revisar perguntas.' })
    }
  })
}

module.exports = quizRoutes