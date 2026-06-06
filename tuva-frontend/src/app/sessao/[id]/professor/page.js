'use client'
import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { io } from 'socket.io-client'
import api from '@/lib/api'

export default function SessaoProfessor() {
  const [sessao, setSessao] = useState(null)
  const [pin, setPin] = useState(null)
  const socketRef = useRef(null)
  const [status, setStatus] = useState('AGUARDANDO')
  const [totalAlunos, setTotalAlunos] = useState(0)
  const [alunosConectados, setAlunosConectados] = useState([])
  const [perguntaAtual, setPerguntaAtual] = useState(null)
  const [ranking, setRanking] = useState([])
  const [mostrarRanking, setMostrarRanking] = useState(false)
  const { token } = useAuth()
  const { id } = useParams()
  const router = useRouter()

  useEffect(() => {
    if (!token || !id) return
    carregarSessao()

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
    }
  }, [token, id])

  async function carregarSessao() {
  try {
    const { data } = await api.get(`/sessao/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    setSessao(data.sessao)
    setPin(data.sessao.pin)
    conectarSocket(data.sessao.pin, id)
  } catch (err) {
    console.error('Erro ao carregar sessão:', err)
  }
}

  function conectarSocket(pinSala, sessaoId) {
    const s = io('https://tuva-backend-801y.onrender.com', {
      transports: ['websocket'],
      path: '/socket.io'
    })

    socketRef.current = s

    s.on('connect', () => {
      console.log('Professor socket conectado:', s.id)
      s.emit('sala:criar', { sessaoId, pin: pinSala })
    })

    s.on('sala:criada', ({ pin, totalPerguntas }) => {
      console.log(`Sala criada — PIN: ${pin}`)
    })

    s.on('sala:atualizada', ({ totalAlunos, alunos }) => {
      setTotalAlunos(totalAlunos)
      setAlunosConectados(alunos)
    })

    s.on('pergunta:nova', (pergunta) => {
      setPerguntaAtual(pergunta)
      setMostrarRanking(false)
      setStatus('ATIVA')
    })

    s.on('ranking:parcial', ({ ranking }) => {
      setRanking(ranking)
      setMostrarRanking(true)
    })

    s.on('sessao:encerrada', ({ rankingFinal }) => {
      setRanking(rankingFinal)
      setMostrarRanking(true)
      setStatus('ENCERRADA')
      setTimeout(() => router.push(`/relatorio/sessao/${id}`), 5000)
    })
  }

  function iniciarSessao() {
    if (socketRef.current && pin) {
      socketRef.current.emit('sessao:iniciar', { pin })
      setStatus('ATIVA')
    }
  }

  function proximaPergunta() {
    if (socketRef.current && pin) {
      socketRef.current.emit('pergunta:proxima', { pin })
      setMostrarRanking(false)
    }
  }

  const medalhas = ['🥇', '🥈', '🥉']

  return (
    <div className="w-full min-h-screen p-6 antialiased bg-gradient-to-br from-[#f1e8ff] via-[#fdf2ff] to-[#fff0f6]">
      
      {/* Topbar do Painel */}
      <div className="flex items-center justify-between mb-8 max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">
            {sessao?.quiz?.titulo || 'Carregando...'}
          </h1>
          <p className="text-slate-500 font-semibold text-sm">Painel de Controle do Professor</p>
        </div>
        <Badge className={`border-none font-extrabold px-4 py-1.5 text-sm rounded-full shadow-sm ${
          status === 'AGUARDANDO' ? 'bg-amber-100 text-amber-700' :
          status === 'ATIVA' ? 'bg-emerald-100 text-emerald-700 animate-pulse' : 'bg-slate-100 text-slate-600'
        }`}>
          {status === 'AGUARDANDO' ? '⏳ Aguardando Alunos' :
           status === 'ATIVA' ? '• Ao Vivo' : '✓ Encerrada'}
        </Badge>
      </div>

      {/* 1. Tela de Espera / Lobby Inicial */}
      {status === 'AGUARDANDO' && (
        <div className="text-center max-w-xl mx-auto">
          <div className="p-10 mb-6 border border-purple-100 rounded-3xl shadow-sm bg-white/95 backdrop-blur-sm w-full">
            <p className="text-slate-500 font-bold uppercase text-xs tracking-widest mb-1">Código de Acesso (PIN)</p>
            <motion.h2
              animate={{ scale: [1, 1.03, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="text-7xl font-black text-[#7c3aed] tracking-wider mb-4"
            >
              {pin || '...'}
            </motion.h2>
            <div className="h-px bg-slate-100 my-4 w-3/4 mx-auto" />
            <p className="text-slate-600 font-semibold text-base">
              Alunos conectados na sala: <span className="text-[#7c3aed] font-black text-xl ml-1">{totalAlunos}</span>
            </p>
          </div>

          {/* Grid de Alunos Conectados */}
          {alunosConectados.length > 0 && (
            <div className="p-6 mb-6 border border-purple-100 rounded-2xl shadow-sm bg-white/90 backdrop-blur-sm w-full">
              <p className="text-slate-500 font-bold text-xs uppercase tracking-wider mb-4 text-center">Quem já entrou:</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {alunosConectados.map((nome, i) => (
                  <Badge key={i} className="bg-purple-50 text-[#7c3aed] hover:bg-purple-100 border border-purple-100 font-bold px-3 py-1 rounded-full text-sm">
                    👤 {nome}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <Button
            onClick={iniciarSessao}
            disabled={totalAlunos === 0}
            className="bg-green-600 hover:bg-green-500 text-white font-extrabold px-12 py-6 text-lg rounded-xl shadow-md disabled:opacity-50 transition-all"
          >
            ▶ Iniciar Quiz com a Turma
          </Button>
          {totalAlunos === 0 && (
            <p className="text-slate-400 font-medium text-xs mt-3">Aguardando a entrada de pelo menos 1 aluno para liberar o botão</p>
          )}
        </div>
      )}

      {/* 2. Tela de Quiz em Execução */}
      {status === 'ATIVA' && (
        <div className="max-w-3xl mx-auto">
          
          {/* Exibição da pergunta atual na tela do projetor */}
          {!mostrarRanking && perguntaAtual && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-8 mb-6 text-center border border-purple-100 rounded-3xl shadow-sm bg-white/95 backdrop-blur-sm"
            >
              <Badge className="bg-[#ede9fe] text-[#7c3aed] hover:bg-[#ede9fe] border-none font-extrabold px-4 py-1.5 text-sm rounded-full mb-4">
                Pergunta {perguntaAtual.index + 1} de {perguntaAtual.total}
              </Badge>
              <h2 className="text-3xl font-extrabold text-slate-800 leading-snug mb-4">{perguntaAtual.enunciado}</h2>
              <div className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-sm font-bold border border-amber-100">
                ⏱ Tempo limite: {perguntaAtual.tempoLimite} segundos
              </div>
            </motion.div>
          )}

          {/* Exibição do Ranking Parcial entre rodadas */}
          {mostrarRanking && (
            <AnimatePresence>
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-8 mb-6 border border-purple-100 rounded-3xl shadow-sm bg-white/95 backdrop-blur-sm"
              >
                <h2 className="text-2xl font-extrabold text-slate-800 text-center mb-6 flex items-center justify-center gap-2">
                  🏆 Líderes da Rodada
                </h2>
                <div className="space-y-2">
                  {ranking.slice(0, 5).map((aluno, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className="flex items-center justify-between p-4 rounded-xl border border-slate-100 bg-slate-50 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-bold min-w-[32px] text-center">
                          {medalhas[i] || `${i + 1}º`}
                        </span>
                        <span className="text-slate-700 font-extrabold text-base">{aluno.nomeAluno}</span>
                      </div>
                      <span className="text-emerald-600 font-black text-base">{aluno.pontuacao} pts</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          )}

          {/* Controles de Navegação */}
          <div className="flex justify-center mt-4">
            <Button
              onClick={proximaPergunta}
              className="bg-green-600 hover:bg-green-500 text-white font-extrabold px-10 py-5 text-base rounded-xl shadow-md transition-all"
            >
              {perguntaAtual?.index + 1 >= perguntaAtual?.total ? '🏁 Concluir e Encerrar Quiz' : 'Avançar Rodada →'}
            </Button>
          </div>
        </div>
      )}

      {/* 3. Tela de Encerramento */}
      {status === 'ENCERRADA' && (
        <div className="text-center max-w-xl mx-auto">
          <div className="p-8 border border-purple-100 rounded-3xl shadow-sm bg-white/95 backdrop-blur-sm w-full">
            <h2 className="text-3xl font-black text-[#7c3aed] tracking-tight mb-2">🏁 Quiz Finalizado com Sucesso!</h2>
            <p className="text-slate-500 font-semibold text-sm mb-6">Aguarde, redirecionando para os relatórios da turma em instantes...</p>
            
            <div className="space-y-2 text-left">
              <p className="text-slate-400 font-bold text-xs uppercase tracking-wider text-center mb-4">🏆 Pódio de Destaques</p>
              {ranking.slice(0, 3).map((aluno, i) => (
                <div key={i} className="flex items-center justify-between p-4 rounded-xl border border-purple-50 bg-purple-50/40 shadow-sm">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{medalhas[i]}</span>
                    <span className="text-slate-800 font-extrabold text-base">{aluno.nomeAluno}</span>
                  </div>
                  <span className="text-emerald-600 font-black text-base">{aluno.pontuacao} pts</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}