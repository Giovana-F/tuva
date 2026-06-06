const { autenticar } = require('../middlewares/autenticar')
const { PrismaClient } = require('@prisma/client')
const { revisarPerguntas } = require('../services/ia')
const prisma = new PrismaClient()

async function relatorioRoutes(app) {

  // ── 1. Listar relatórios do aluno ──
  app.get('/meus-relatorios', { preHandler: autenticar }, async (request, reply) => {
    try {
      const alunoId = request.user.id
      const participacoes = await prisma.participacao.findMany({
        where: { alunoId },
        include: {
          relatorioIndividual: true,
          sessao: { include: { quiz: { select: { titulo: true } } } }
        },
        orderBy: { criadaEm: 'desc' }
      })
      return reply.send({ participacoes })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao buscar relatórios.' })
    }
  })

  // ── 2. Listar histórico de relatórios do professor ──
  app.get('/turma', { preHandler: autenticar }, async (request, reply) => {
    try {
      const professorId = request.user.id
      const relatorios = await prisma.relatorioTurma.findMany({
        where: {
          salvo: true,
          sessao: { quiz: { professorId } }
        },
        include: {
          sessao: {
            include: { quiz: { select: { titulo: true, perguntas: true } } }
          }
        },
        orderBy: { criadoEm: 'desc' }
      })
      return reply.send({ relatorios })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao listar relatórios.' })
    }
  })

  // ── 4. Gerar/buscar relatório individual do aluno ──
  app.post('/aluno/:participacaoId', { preHandler: autenticar }, async (request, reply) => {
    try {
      const { participacaoId } = request.params
      const existente = await prisma.relatorioIndividual.findUnique({
        where: { participacaoId }
      })
      if (existente) return reply.send({ relatorio: existente })

      const participacao = await prisma.participacao.findUnique({
        where: { id: participacaoId },
        include: { aluno: true, sessao: { include: { quiz: true } } }
      })
      if (!participacao) {
        return reply.status(404).send({ erro: 'Participação não encontrada.' })
      }

      const { gerarRelatorioAluno } = require('../services/ia') // ← corrigido
      const diagnostico = await gerarRelatorioAluno({
        nomeAluno: participacao.aluno.nome,
        perguntas: participacao.sessao.quiz.perguntas,
        respostas: participacao.respostas
      })

      const relatorio = await prisma.relatorioIndividual.create({
        data: { participacaoId, diagnostico }
      })
      return reply.send({ relatorio })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao gerar relatório.' })
    }
  })

  // ── 5. Salvar anotação do aluno ──
  app.patch('/aluno/:participacaoId/anotacao', { preHandler: autenticar }, async (request, reply) => {
    try {
      const { participacaoId } = request.params
      const { anotacaoAluno } = request.body
      const relatorio = await prisma.relatorioIndividual.update({
        where: { participacaoId },
        data: { anotacaoAluno }
      })
      return reply.send({ relatorio })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao salvar anotação.' })
    }
  })


  // ── 6. Gerar/buscar relatório da turma ──
  app.post('/turma/:sessaoId', { preHandler: autenticar }, async (request, reply) => {
    try {
      const { sessaoId } = request.params
      const existente = await prisma.relatorioTurma.findUnique({
        where: { sessaoId }
      })
      if (existente) return reply.send({ relatorio: existente })

      const sessao = await prisma.sessao.findUnique({
        where: { id: sessaoId },
        include: { quiz: true, participacoes: true }
      })
      if (!sessao) {
        return reply.status(404).send({ erro: 'Sessão não encontrada.' })
      }

      const { gerarRelatorioTurma } = require('../services/ia')
      const diagnostico = await gerarRelatorioTurma({
        tituloQuiz: sessao.quiz.titulo,
        perguntas: sessao.quiz.perguntas,
        participacoes: sessao.participacoes.map(p => ({ respostas: p.respostas }))
      })

      const relatorio = await prisma.relatorioTurma.create({
        data: { sessaoId, diagnostico, titulo: sessao.quiz.titulo }
      })
      return reply.send({ relatorio })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao gerar relatório da turma.' })
    }
  })

  // ── 7. Atualizar relatório da turma ──
  app.patch('/turma/:sessaoId', { preHandler: autenticar }, async (request, reply) => {
    try {
      const { sessaoId } = request.params
      const { titulo, anotacaoProfessor, salvo } = request.body
      const relatorio = await prisma.relatorioTurma.update({
        where: { sessaoId },
        data: { titulo, anotacaoProfessor, salvo }
      })
      return reply.send({ relatorio })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao atualizar relatório.' })
    }
  })
  // ── Listar participações de uma sessão (Professor) ──
  app.get('/sessao/:sessaoId/alunos', { preHandler: autenticar }, async (request, reply) => {
    try {
      const { sessaoId } = request.params

      const participacoes = await prisma.participacao.findMany({
        where: { sessaoId },
        include: {
          aluno: {
            select: { id: true, nome: true, email: true }
          },
          relatorioIndividual: true
        },
        orderBy: { pontuacao: 'desc' }
      })

      return reply.send({ participacoes })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao buscar participações.' })
    }
  })

  // ── 8. Buscar relatório da turma por sessão ──
  app.get('/sessao/:sessaoId', { preHandler: autenticar }, async (request, reply) => {
    try {
      const { sessaoId } = request.params
      const relatorio = await prisma.relatorioTurma.findUnique({
        where: { sessaoId }
      })
      if (!relatorio) {
        return reply.status(404).send({ erro: 'Relatório ainda não gerado.' })
      }
      return reply.send({ relatorio })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro ao buscar relatório.' })
    }
  })
}

module.exports = relatorioRoutes