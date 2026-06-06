'use client'
import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { io } from 'socket.io-client'
import api from '@/lib/api'

export default function SessaoAluno() {
  const socketRef = useRef(null)
  const [status, setStatus] = useState('AGUARDANDO')
  const [perguntaAtual, setPerguntaAtual] = useState(null)
  const [respostaSelecionada, setRespostaSelecionada] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [ranking, setRanking] = useState([])
  const [mostrarRanking, setMostrarRanking] = useState(false)
  const [tempoRestante, setTempoRestante] = useState(0)
  const [pontuacaoTotal, setPontuacaoTotal] = useState(0)
  const [aguardando, setAguardando] = useState(false)
  const [contagemRegressiva, setContagemRegressiva] = useState(0)
  const contagemRef = useRef(null)
  const { usuario, token } = useAuth()
  const { id } = useParams()
  const router = useRouter()

  useEffect(() => {
    if (!id) return
    if (!usuario) {
      router.push('/login')
      return
    }

    const s = io('https://tuva-backend-801y.onrender.com', {
      transports: ['websocket'],
      path: '/socket.io'
    })

    socketRef.current = s

    s.on('connect', () => {
      s.emit('aluno:entrar', {
        pin: localStorage.getItem('tuva_pin'),
        alunoId: usuario.id,
        nomeAluno: usuario.nome
      })
    })

    s.on('aluno:entrou', () => setStatus('AGUARDANDO'))

    s.on('pergunta:nova', (pergunta) => {
      if (contagemRef.current) clearInterval(contagemRef.current)

      setPerguntaAtual(pergunta)
      setRespostaSelecionada(null)
      setFeedback(null)
      setMostrarRanking(false)
      setAguardando(false)
      setTempoRestante(pergunta.tempoLimite)
      setStatus('RESPONDENDO')
    })

    s.on('resposta:confirmada', ({ correta, respostaCorreta, pontos, pontuacaoTotal }) => {
      setFeedback({ correta, respostaCorreta, pontos })
      setPontuacaoTotal(pontuacaoTotal)
      iniciarEspera()
    })

    s.on('tempo:esgotado', () => {
      setFeedback(null)
      setRespostaSelecionada('TEMPO')
      iniciarEspera()
    })

    s.on('ranking:parcial', ({ ranking }) => {
      setRanking(ranking)
      setMostrarRanking(true)
      setAguardando(false)
      if (contagemRef.current) clearInterval(contagemRef.current)
    })

    s.on('sessao:encerrada', ({ rankingFinal }) => {
      setRanking(rankingFinal)
      setStatus('ENCERRADA')
      if (contagemRef.current) clearInterval(contagemRef.current)
    })

    s.on('erro', ({ mensagem }) => {
      alert(mensagem)
      router.push('/entrar')
    })

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
      if (contagemRef.current) clearInterval(contagemRef.current)
    }
  }, [id, usuario])

  useEffect(() => {
    if (status !== 'RESPONDENDO' || tempoRestante <= 0) return
    const timer = setTimeout(() => setTempoRestante(t => t - 1), 1000)
    return () => clearTimeout(timer)
  }, [tempoRestante, status])

  useEffect(() => {
    if (status === 'RESPONDENDO' && tempoRestante === 0 && !respostaSelecionada) {
      setRespostaSelecionada('TEMPO')
      setFeedback(null)
      iniciarEspera()
      if (socketRef.current) {
        socketRef.current.emit('resposta:enviar', {
          pin: localStorage.getItem('tuva_pin'),
          respostaEscolhida: null,
          tempoResposta: perguntaAtual?.tempoLimite
        })
      }
    }
  }, [tempoRestante, status, respostaSelecionada])

  function iniciarEspera() {
    setAguardando(true)
    setContagemRegressiva(10)
    if (contagemRef.current) clearInterval(contagemRef.current)
    contagemRef.current = setInterval(() => {
      setContagemRegressiva(prev => {
        if (prev <= 1) {
          clearInterval(contagemRef.current)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  function responder(letra) {
    if (respostaSelecionada || !socketRef.current || tempoRestante === 0) return
    setRespostaSelecionada(letra)
    const tempoResposta = perguntaAtual.tempoLimite - tempoRestante
    socketRef.current.emit('resposta:enviar', {
      pin: localStorage.getItem('tuva_pin'),
      respostaEscolhida: letra,
      tempoResposta
    })
  }

  const cores = ['alt-a', 'alt-b', 'alt-c', 'alt-d']
  const medalhas = ['🥇', '🥈', '🥉']
  const minhaPosicao = ranking.find(r => r.nomeAluno === usuario?.nome)

  return (
    <div className="w-full min-h-screen flex flex-col antialiased bg-gradient-to-br from-[#f1e8ff] via-[#fdf2ff] to-[#fff0f6]">

      {/* Tela de espera inicial */}
      {status === 'AGUARDANDO' && (
        <div className="flex-1 flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-10 text-center border border-purple-100 rounded-3xl shadow-sm bg-white/95 backdrop-blur-sm max-w-sm w-full"
          >
            <h1 className="text-4xl font-black text-[#7c3aed] tracking-wider mb-2">TUVA</h1>
            <p className="text-slate-800 text-xl font-extrabold mb-1">{usuario?.nome}</p>
            <p className="text-slate-500 font-semibold text-sm mb-6">Aguardando o professor iniciar o quiz...</p>
            <motion.div
              animate={{ scale: [1, 1.12, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="text-5xl"
            >
              ⏳
            </motion.div>
          </motion.div>
        </div>
      )}

      {/* Tela de pergunta */}
      {status === 'RESPONDENDO' && perguntaAtual && (
        <div className="flex-1 flex flex-col p-6 max-w-4xl w-full mx-auto justify-center">

          {/* Aguardando próxima pergunta após responder / Feedback de resposta */}
          {aguardando ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 flex items-center justify-center"
            >
              <div className="p-10 text-center border border-purple-100 rounded-3xl shadow-sm bg-white/95 backdrop-blur-sm max-w-md w-full">
                {feedback ? (
                  <>
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="text-7xl mb-4"
                    >
                      {feedback.correta ? '✅' : '❌'}
                    </motion.div>
                    <p className={`text-3xl font-extrabold mb-2 ${feedback.correta ? 'text-green-600' : 'text-red-500'}`}>
                      {feedback.correta ? 'Correto!' : 'Errado!'}
                    </p>
                    {feedback.correta && (
                      <p className="text-green-600 text-xl font-bold mb-2">+{feedback.puntos} pontos</p>
                    )}
                    <p className="text-slate-800 text-2xl font-black mb-5">{pontuacaoTotal} pts</p>
                  </>
                ) : (
                  <>
                    <div className="text-7xl mb-4">⏰</div>
                    <p className="text-amber-600 text-2xl font-extrabold mb-2">Tempo esgotado!</p>
                    <p className="text-slate-500 font-semibold text-sm mb-5">Você não respondeu a tempo.</p>
                  </>
                )}
                
                <div className="inline-flex items-center gap-2 bg-purple-50 px-4 py-2 rounded-full border border-purple-100">
                  <span className="text-slate-600 font-bold text-sm">Próxima pergunta em</span>
                  {contagemRegressiva > 0 && (
                    <motion.span
                      key={contagemRegressiva}
                      initial={{ scale: 1.3, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="text-[#7c3aed] font-extrabold text-sm"
                    >
                      {contagemRegressiva}s
                    </motion.span>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            <>
              {/* Topo: Timer e progresso */}
              <div className="flex items-center justify-between mb-4">
                <Badge className="bg-[#ede9fe] text-[#7c3aed] border-none font-extrabold px-4 py-1.5 text-sm rounded-full shadow-sm">
                  Pergunta {perguntaAtual.index + 1} de {perguntaAtual.total}
                </Badge>
                <motion.div
                  animate={{ scale: tempoRestante <= 5 ? [1, 1.25, 1] : 1 }}
                  transition={{ repeat: tempoRestante <= 5 ? Infinity : 0, duration: 0.5 }}
                  className={`text-4xl font-black tracking-tight ${tempoRestante <= 5 ? 'text-red-500' : 'text-slate-800'}`}
                >
                  {tempoRestante}s
                </motion.div>
                <Badge className="bg-emerald-50 text-emerald-600 border border-emerald-200 font-extrabold px-4 py-1.5 text-sm rounded-full shadow-sm">
                  {pontuacaoTotal} pts
                </Badge>
              </div>

              {/* Barra de progresso fluida do timer */}
              <div className="w-full bg-slate-200 rounded-full h-3 mb-6 shadow-inner overflow-hidden">
                <motion.div
                  className="bg-gradient-to-r from-emerald-400 to-green-500 h-full"
                  style={{ width: `${(tempoRestante / perguntaAtual.tempoLimite) * 100}%` }}
                  transition={{ duration: 1, ease: 'linear' }}
                />
              </div>

              {/* Bloco do Enunciado */}
              <div className="p-8 mb-6 text-center border border-purple-100 rounded-2xl shadow-sm bg-white/95 backdrop-blur-sm">
                <h2 className="text-2xl font-extrabold text-slate-800 leading-snug">{perguntaAtual.enunciado}</h2>
              </div>

              {/* Grid das Alternativas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                {perguntaAtual.alternativas.map((alt, i) => (
                  <motion.button
                    key={i}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => responder(alt.letra)}
                    disabled={!!respostaSelecionada || tempoRestante === 0}
                    className={`${cores[i]} rounded-2xl p-5 text-white font-extrabold text-lg flex flex-col items-center justify-center gap-2 shadow-sm transition-all relative
                      ${respostaSelecionada === alt.letra ? 'ring-4 ring-[#7c3aed] ring-offset-4 scale-[1.01] opacity-100' : ''}
                      ${respostaSelecionada && respostaSelecionada !== alt.letra ? 'opacity-35 grayscale-[30%]' : ''}
                      ${!!respostaSelecionada || tempoRestante === 0 ? 'cursor-not-allowed' : 'cursor-pointer hover:shadow-md hover:brightness-105'}
                    `}
                  >
                    <span className="text-3xl font-black tracking-wide">{alt.letra}</span>
                    <span className="text-base text-center font-bold px-2">{alt.texto}</span>
                  </motion.button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Ranking parcial */}
      {mostrarRanking && status !== 'ENCERRADA' && (
        <div className="flex-1 flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.93 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-8 w-full max-w-md border border-purple-100 rounded-3xl shadow-sm bg-white/95 backdrop-blur-sm"
          >
            <h2 className="text-2xl font-extrabold text-slate-800 text-center mb-6 flex items-center justify-center gap-2">
              🏆 Ranking Parcial
            </h2>
            <div className="space-y-2">
              {ranking.slice(0, 5).map((aluno, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className={`flex items-center justify-between p-4 rounded-xl shadow-sm transition-all ${
                    aluno.nomeAluno === usuario?.nome 
                      ? 'bg-purple-50 border-2 border-[#7c3aed]' 
                      : 'bg-slate-50 border border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl font-bold min-w-[28px] text-center">
                      {medalhas[i] || `${i + 1}º`}
                    </span>
                    <span className={`font-extrabold text-sm ${aluno.nomeAluno === usuario?.nome ? 'text-[#7c3aed]' : 'text-slate-700'}`}>
                      {aluno.nomeAluno}
                    </span>
                  </div>
                  <span className="text-emerald-600 font-extrabold text-sm">{aluno.pontuacao} pts</span>
                </motion.div>
              ))}
            </div>

            {minhaPosicao && minhaPosicao.posicao > 5 && (
              <div className="mt-4 p-4 rounded-xl bg-purple-50 border-2 border-[#7c3aed] flex items-center justify-between shadow-sm">
                <span className="text-[#7c3aed] font-extrabold text-sm">
                  {minhaPosicao.posicao}º &nbsp; {usuario?.nome} (Você)
                </span>
                <span className="text-emerald-600 font-extrabold text-sm">{minhaPosicao.pontuacao} pts</span>
              </div>
            )}
          </motion.div>
        </div>
      )}

      {/* Tela de encerramento final */}
      {status === 'ENCERRADA' && (
        <div className="flex-1 flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.93 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-8 w-full max-w-md text-center border border-purple-100 rounded-3xl shadow-sm bg-white/95 backdrop-blur-sm"
          >
            <h2 className="text-3xl font-black text-[#7c3aed] tracking-tight mb-2">🏁 Fim do quiz!</h2>
            <p className="text-slate-800 text-xl font-extrabold mb-1">{usuario?.nome}</p>
            <p className="text-slate-500 font-bold text-sm mb-6">
              Pontuação total obtida: <span className="text-emerald-600 font-black text-2xl ml-1">{pontuacaoTotal} pts</span>
            </p>
            
            {minhaPosicao && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 shadow-inner">
                <p className="text-slate-700 font-bold text-base">
                  Parabéns! Você terminou no <span className="text-amber-600 font-black text-lg">{minhaPosicao.posicao}º lugar</span>!
                </p>
              </div>
            )}
            
            <div className="flex flex-col gap-3">
              <Button
                onClick={async () => {
                  try {
                    const { data } = await api.get(`/sessao/${id}`, {
                      headers: { Authorization: `Bearer ${token}` }
                    })
                    console.log('Sessão retornada:', data)
                    console.log('usuário id:', usuario?.id)
                    console.log('participações:', data.sessao?.participacoes)
                    
                    const participacao = data.sessao?.participacoes?.find(
                      p => p.alunoId === usuario?.id
                    )
                    console.log('participação encontrada:', participacao)
                    
                    if (participacao) {
                      router.push(`/relatorio/aluno/${participacao.id}`)
                    } else {
                      console.log('Participação não encontrada!')
                    }
                  } catch (err) {
                    console.error('Erro:', err.response?.data)
                    console.error('Status:', err.response?.status)
                  }
                }}
                className="bg-[#7c3aed] hover:bg-[#6d31db] text-white font-extrabold h-12 text-base shadow-sm transition-colors w-full"
              >
                Diagnóstico
              </Button>
              <Button
                onClick={() => router.push('/dashboard/aluno')}
                variant="outline"
                className="border-slate-700 text-slate-700 bg-white hover:bg-slate-50 font-bold h-12 shadow-sm transition-colors w-full"
              >
                 Dashboard
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}