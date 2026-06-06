const Groq = require('groq-sdk')
require('dotenv').config()

// Inicializa o Groq com a sua chave de API
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

// ──────────────────────────────────────────
// 1. Revisar perguntas do professor
// ──────────────────────────────────────────
async function revisarPerguntas(perguntas) {
  const perguntasFormatadas = perguntas.map((p, i) => `
    Pergunta ${i + 1}: ${p.enunciado}
    Alternativas:
    A) ${p.alternativas[0]?.texto || ''}
    B) ${p.alternativas[1]?.texto || ''}
    C) ${p.alternativas[2]?.texto || ''}
    D) ${p.alternativas[3]?.texto || ''}
    Resposta correta: ${p.respostaCorreta}
  `).join('\n')

  const completion = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content: 'Você é um especialista pedagógico. Responda APENAS em JSON válido, sem markdown, sem texto extra, sem blocos de código.'
      },
      {
        role: 'user',
        content: `Analise as perguntas abaixo e para cada uma sugira melhorias.

Responda APENAS neste formato JSON exato, sem nenhum texto antes ou depois:
{"sugestoes":[{"perguntaIndex":0,"sugestao":"texto aqui"}]}

Perguntas:
${perguntasFormatadas}`
      }
    ],
    temperature: 0.3, // ← reduzido para respostas mais precisas
    max_tokens: 1000
  })

  const texto = completion.choices[0].message.content.trim()
  // Remove qualquer markdown ou texto extra
  const match = texto.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Resposta da IA não contém JSON válido')
  
  const json = JSON.parse(match[0])
  return json.sugestoes
}
// ──────────────────────────────────────────
// 2. Gerar relatório individual do aluno
// ──────────────────────────────────────────
async function gerarRelatorioAluno({ nomeAluno, perguntas, respostas }) {
  const detalhes = respostas.map((r) => {
    const pergunta = perguntas[r.perguntaIndex]
    return `
    Pergunta ${r.perguntaIndex + 1}: ${pergunta?.enunciado || 'N/A'}
    Resposta do aluno: ${r.respostaEscolhida} — ${r.correta ? 'CORRETA' : 'ERRADA'}
    Resposta correta: ${pergunta?.respostaCorreta || 'N/A'}
    Tempo de resposta: ${r.tempoResposta} segundos
    `
  }).join('\n')

  const completion = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content: 'Você é um assistente pedagógico empático e didático. Escreva sempre em português.'
      },
      {
        role: 'user',
        content: `Analise o desempenho do aluno ${nomeAluno} no quiz abaixo e gere um diagnóstico personalizado.

O diagnóstico deve conter:
1. Um resumo do desempenho geral
2. Quais tópicos o aluno demonstrou dominar
3. Quais tópicos apresentaram lacunas de aprendizado
4. Sugestões específicas de revisão
5. Uma mensagem de encorajamento ao final

Máximo 300 palavras.

Desempenho do aluno:
${detalhes}`
      }
    ],
    temperature: 0.7,
    max_tokens: 1000
  })

  return completion.choices[0].message.content
}

// ──────────────────────────────────────────
// 3. Gerar relatório da turma para o professor
// ──────────────────────────────────────────
async function gerarRelatorioTurma({ tituloQuiz, perguntas, participacoes }) {
  const acertosPorPergunta = perguntas.map((p, i) => {
    const total = participacoes.length
    const acertos = participacoes.filter(part =>
      part.respostas[i]?.correta === true
    ).length
    const percentual = total > 0 ? Math.round((acertos / total) * 100) : 0
    return `Pergunta ${i + 1}: "${p.enunciado}" — ${percentual}% de acerto (${acertos}/${total} alunos)`
  }).join('\n')

  const completion = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content: 'Você é um assistente pedagógico objetivo e direto. Escreva sempre em português.'
      },
      {
        role: 'user',
        content: `Analise os resultados da turma no quiz "${tituloQuiz}" e gere um diagnóstico para o professor.

O diagnóstico deve conter:
1. Visão geral do desempenho da turma
2. Quais tópicos a turma demonstrou dominar
3. Quais tópicos apresentaram maior dificuldade
4. Quais perguntas tiveram menor índice de acerto e por quê
5. Recomendações objetivas do que o professor deve revisar na próxima aula

Máximo 400 palavras.

Resultados por pergunta:
${acertosPorPergunta}`
      }
    ],
    temperature: 0.7,
    max_tokens: 1200
  })

  return completion.choices[0].message.content
}

module.exports = {
  revisarPerguntas,
  gerarRelatorioAluno,
  gerarRelatorioTurma
}