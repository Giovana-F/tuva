const { Server } = require('socket.io')
const { PrismaClient } = require('@prisma/client')
require('dotenv').config()

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
})

// Armazena o estado das salas e fila de espera em memória
const salas = {}
const filaEspera = {} // <-- Corrigido: Declarando a variável que faltava!

function registrarAluno(io, socket, pin, alunoId, nomeAluno) {
  const sala = salas[pin]
  if (!sala) return

  sala.alunos[socket.id] = {
    alunoId,
    nomeAluno,
    pontuacao: 0,
    respostas: [],
    respondeuAtual: false
  }

  socket.join(pin)
  socket.emit('aluno:entrou', { mensagem: `Bem-vindo, ${nomeAluno}! Aguardando o professor iniciar.` })

  const totalAlunos = Object.keys(sala.alunos).length
  io.to(sala.professorSocketId).emit('sala:atualizada', {
    totalAlunos,
    alunos: Object.values(sala.alunos).map(a => a.nomeAluno)
  })

  console.log(`👤 ${nomeAluno} entrou na sala ${pin}`)
}

function inicializarSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: true, 
      credentials: true,
      methods: ["GET", "POST"]
    },
    path: '/socket.io'
  })

  io.on('connection', (socket) => {
    console.log(`🔌 Cliente conectado: ${socket.id}`)

    // ── Professor cria a sala ──
    socket.on('sala:criar', async ({ sessaoId, pin }) => {
      try {
        const sessao = await prisma.sessao.findUnique({
          where: { id: sessaoId },
          include: { quiz: true }
        })

        if (!sessao) {
          socket.emit('erro', { mensagem: 'Sessão não encontrada.' })
          return
        }

        if (salas[pin]) {
          salas[pin].professorSocketId = socket.id
          socket.join(pin)
          const totalAlunos = Object.keys(salas[pin].alunos).length
          socket.emit('sala:criada', { pin, totalPerguntas: salas[pin].perguntas.length })
          socket.emit('sala:atualizada', {
            totalAlunos,
            alunos: Object.values(salas[pin].alunos).map(a => a.nomeAluno)
          })
          console.log(`📋 Professor reconectou na sala ${pin}`)
          return
        }

        salas[pin] = {
          sessaoId,
          quizId: sessao.quizId,
          perguntas: sessao.quiz.perguntas,
          perguntaAtual: 0,
          professorSocketId: socket.id,
          alunos: {},
          status: 'AGUARDANDO'
        }

        socket.join(pin)
        socket.emit('sala:criada', { pin, totalPerguntas: sessao.quiz.perguntas.length })
        console.log(`📋 Sala criada com PIN: ${pin}`)

        if (filaEspera[pin] && filaEspera[pin].length > 0) {
          for (const alunoEspera of filaEspera[pin]) {
            registrarAluno(io, socket, pin, alunoEspera.alunoId, alunoEspera.nomeAluno)
          }
          delete filaEspera[pin]
        }
      } catch (err) {
        console.error('Erro ao criar sala:', err)
        socket.emit('erro', { mensagem: 'Erro ao criar sala.' })
      }
    })

    // ── Aluno entra na sala ──
    socket.on('aluno:entrar', async ({ pin, alunoId, nomeAluno }) => {
      const sala = salas[pin]

      if (!sala) {
        socket.emit('erro:sala', { mensagem: 'Sala não encontrada ou encerrada.' })
        return
      }

      if (sala.status === 'ATIVA') {
        socket.emit('erro', { mensagem: 'A sessão já começou.' })
        return
      }

      registrarAluno(io, socket, pin, alunoId, nomeAluno)
    })

    // ── Professor inicia a sessão ──
    socket.on('sessao:iniciar', ({ pin }) => {
      const sala = salas[pin]

      if (!sala) {
        socket.emit('erro', { mensagem: 'Sala não encontrada.' })
        return
      }
      sala.status = 'ATIVA'
      sala.perguntaAtual = 0

      console.log(`▶️ Sessão iniciada na sala ${pin}`)
      enviarPergunta(io, pin)
    })

    // ── Aluno envia resposta ──
    socket.on('resposta:enviar', ({ pin, respostaEscolhida, tempoResposta }) => {
      const sala = salas[pin]
      if (!sala) return
      const aluno = sala.alunos[socket.id]
      if (!aluno) return

      if (aluno.respondeuAtual) return
      aluno.respondeuAtual = true

      const perguntaAtual = sala.perguntas[sala.perguntaAtual]
      const correta = respostaEscolhida !== null && respostaEscolhida === perguntaAtual?.respostaCorreta

      let pontos = 0
      if (correta) {
        const tempoMaximo = perguntaAtual.tempoLimite || 30
        const bonus = Math.round((1 - tempoResposta / tempoMaximo) * 500)
        pontos = 500 + (bonus > 0 ? bonus : 0)
      }

      aluno.pontuacao += pontos
      aluno.respostas.push({
        perguntaIndex: sala.perguntaAtual,
        respostaEscolhida,
        correta,
        tempoResposta,
        pontos
      })

      socket.emit('resposta:confirmada', {
        correta,
        respostaCorreta: perguntaAtual?.respostaCorreta,
        pontos,
        pontuacaoTotal: aluno.pontuacao
      })

      console.log(`✅ ${aluno.nomeAluno} respondeu: ${respostaEscolhida} (${correta ? 'correto' : 'errado'})`)

      const totalAlunos = Object.keys(sala.alunos).length
      const totalResponderam = Object.values(sala.alunos).filter(a => a.respondeuAtual).length

      if (totalResponderam >= totalAlunos) {
        console.log(`✅ Todos responderam na sala ${pin} — avançando automaticamente`)
        setTimeout(() => avancarPergunta(io, pin), 2000)
      }
    })

    // ── Professor avança manualmente ──
    socket.on('pergunta:proxima', ({ pin }) => {
      const sala = salas[pin]
      if (!sala) return
      avancarPergunta(io, pin)
    })

    // ── Cliente desconecta ──
    socket.on('disconnect', () => {
      console.log(`❌ Cliente desconectado: ${socket.id}`)

      for (const [pin, sala] of Object.entries(salas)) {
        if (sala.alunos[socket.id]) {
          const nomeAluno = sala.alunos[socket.id].nomeAluno
          delete sala.alunos[socket.id]
          
          const totalAlunos = Object.keys(sala.alunos).length
          io.to(sala.professorSocketId).emit('sala:atualizada', {
            totalAlunos,
            alunos: Object.values(sala.alunos).map(a => a.nomeAluno)
          })
          console.log(`👤 ${nomeAluno} saiu da sala ${pin}. Alunos restantes: ${totalAlunos}`)
          break
        }
      }
    })
  })

  return io
}

// ── Funções Auxiliares de Fluxo ──

function enviarPergunta(io, pin) {
  const sala = salas[pin]
  const pergunta = sala.perguntas[sala.perguntaAtual]

  // Reseta o estado de resposta dos alunos para a nova rodada
  Object.values(sala.alunos).forEach(aluno => {
    aluno.respondeuAtual = false
  })

  io.to(pin).emit('pergunta:nova', {
    index: sala.perguntaAtual,
    total: sala.perguntas.length,
    enunciado: pergunta.enunciado,
    alternativas: pergunta.alternativas,
    tempoLimite: pergunta.tempoLimite || 30
  })

  console.log(`❓ Pergunta ${sala.perguntaAtual + 1} enviada para a sala ${pin}`)
}

function avancarPergunta(io, pin) {
  const sala = salas[pin]
  if (!sala) return

  const ranking = gerarRanking(sala)
  io.to(pin).emit('ranking:parcial', { ranking })

  setTimeout(() => {
    sala.perguntaAtual += 1

    if (sala.perguntaAtual >= sala.perguntas.length) {
      encerrarSessao(io, pin)
    } else {
      enviarPergunta(io, pin)
    }
  }, 5000)
}

function gerarRanking(sala) {
  return Object.values(sala.alunos)
    .sort((a, b) => b.pontuacao - a.pontuacao)
    .map((aluno, index) => ({
      posicao: index + 1,
      nomeAluno: aluno.nomeAluno,
      pontuacao: aluno.pontuacao
    }))
}

async function encerrarSessao(io, pin) {
  const sala = salas[pin]
  if (!sala) return

  try {
    const { gerarRelatorioAluno, gerarRelatorioTurma } = require('./services/ia')

    // Salva participações
    const participacoesCriadas = []
    for (const alunoObj of Object.values(sala.alunos)) {
      const participacao = await prisma.participacao.create({
        data: {
          sessaoId: sala.sessaoId,
          alunoId: alunoObj.alunoId,
          pontuacao: alunoObj.pontuacao,
          respostas: alunoObj.respostas
        }
      })
      participacoesCriadas.push({ participacao, alunoObj })
    }

    // Gera relatório individual de cada aluno
    for (const { participacao, alunoObj } of participacoesCriadas) {
      try {
        const diagnostico = await gerarRelatorioAluno({
          nomeAluno: alunoObj.nomeAluno,
          perguntas: sala.perguntas,
          respostas: alunoObj.respostas
        })
        await prisma.relatorioIndividual.create({
          data: { participacaoId: participacao.id, diagnostico }
        })
      } catch (err) {
        console.error(`Erro ao gerar relatório do aluno ${alunoObj.nomeAluno}:`, err)
      }
    }

    // Gera relatório da turma
    try {
      const sessao = await prisma.sessao.findUnique({
        where: { id: sala.sessaoId },
        include: { quiz: true }
      })
      const diagnosticoTurma = await gerarRelatorioTurma({
        tituloQuiz: sessao.quiz.titulo,
        perguntas: sala.perguntas,
        participacoes: Object.values(sala.alunos).map(a => ({ respostas: a.respostas }))
      })
      await prisma.relatorioTurma.create({
        data: {
          sessaoId: sala.sessaoId,
          diagnostico: diagnosticoTurma,
          titulo: sessao.quiz.titulo
        }
      })
    } catch (err) {
      console.error('Erro ao gerar relatório da turma:', err)
    }

    await prisma.sessao.update({
      where: { id: sala.sessaoId },
      data: { status: 'ENCERRADA' }
    })

    const rankingFinal = gerarRanking(sala)
    io.to(pin).emit('sessao:encerrada', { mensagem: 'Quiz finalizado!', rankingFinal })

    console.log(`🏁 Sessão encerrada na sala ${pin}`)
    delete salas[pin]
  } catch (err) {
    console.error('Erro ao encerrar sessão:', err)
    io.to(pin).emit('erro', { mensagem: 'Erro ao encerrar a sessão.' })
  }
}

module.exports = inicializarSocket