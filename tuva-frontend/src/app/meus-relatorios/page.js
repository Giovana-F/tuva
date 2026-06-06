'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import api from '@/lib/api'

export default function MeusRelatorios() {
  const [participacoes, setParticipacoes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [relatorioAberto, setRelatorioAberto] = useState(null)
  const [anotacoes, setAnotacoes] = useState({})
  const [salvandoId, setSalvandoId] = useState(null)
  const [mostrarAnotacao, setMostrarAnotacao] = useState({})
  const { token, usuario } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!token) return
    carregarRelatorios()
  }, [token])

  async function carregarRelatorios() {
    try {
      const { data } = await api.get('/relatorio/meus-relatorios', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setParticipacoes(data.participacoes)

      // Pré-carregar anotações existentes
      const anotacoesIniciais = {}
      data.participacoes.forEach(p => {
        if (p.relatorioIndividual?.anotacaoAluno) {
          anotacoesIniciais[p.id] = p.relatorioIndividual.anotacaoAluno
        }
      })
      setAnotacoes(anotacoesIniciais)
    } catch (err) {
      console.error('Erro ao carregar relatórios:', err)
    } finally {
      setCarregando(false)
    }
  }

  async function salvarAnotacao(participacaoId) {
    setSalvandoId(participacaoId)
    try {
      await api.patch(
        `/relatorio/aluno/${participacaoId}/anotacao`,
        { anotacaoAluno: anotacoes[participacaoId] || '' },
        { headers: { Authorization: `Bearer ${token}` } }
      )
    } catch (err) {
      console.error('Erro ao salvar anotação:', err)
    } finally {
      setSalvandoId(null)
    }
  }

  if (carregando) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center bg-gradient-to-br from-[#f1e8ff] via-[#fdf2ff] to-[#fff0f6]">
        <p className="text-slate-900 font-extrabold text-lg">Carregando seus relatórios...</p>
      </div>
    )
  }

  return (
    /* Forçando o mesmo padrão de background misturando roxo e rosa pastel */
    <div className="w-full min-h-screen p-6 antialiased bg-gradient-to-br from-[#f1e8ff] via-[#fdf2ff] to-[#fff0f6]">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-3xl font-extrabold text-[#7c3aed] tracking-tight">Meus Relatórios</h1>
            <p className="text-slate-900 font-semibold text-sm mt-1">Olá, {usuario?.nome} 👋</p>
          </div>
          <Button
            onClick={() => router.push('/entrar')}
            variant="outline"
            className="border-slate-400 text-slate-900 bg-white/50 hover:bg-slate-200 font-bold shadow-sm transition-colors"
          >
            ← Voltar
          </Button>
        </motion.div>

        {participacoes.length === 0 ? (
          <div className="bg-white/80 p-12 text-center rounded-2xl border border-purple-100 shadow-xl">
            <p className="text-4xl mb-4">📋</p>
            <p className="text-slate-900 font-extrabold text-lg mb-2">Você ainda não participou de nenhum quiz.</p>
            <p className="text-slate-900 font-medium text-sm mb-6">Entre in uma sessão com o PIN do professor para começar.</p>
            <Button
              onClick={() => router.push('/entrar')}
              className="bg-green-600 hover:bg-green-500 text-slate-900 font-bold shadow-sm"
            >
              Entrar em uma sessão
            </Button>
          </div>
        ) : (
          participacoes.map((participacao, i) => (
            <motion.div
              key={participacao.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-6 mb-4 border border-purple-100 rounded-2xl shadow-sm transition-all duration-200 bg-white/95 backdrop-blur-sm"
            >
              {/* Header do card */}
              <div className="flex items-start justify-between mb-4 gap-4">
                <div>
                  <h3 className="text-slate-900 font-extrabold text-lg leading-snug">
                    {participacao.sessao?.quiz?.titulo || 'Quiz sem título'}
                  </h3>
                  <p className="text-slate-900 font-bold text-sm mt-0.5">
                    {new Date(participacao.criadaEm).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none font-bold rounded-full px-3 py-0.5 text-xs">
                    {participacao.pontuacao} pts
                  </Badge>
                  <Badge className="bg-purple-100 text-[#7c3aed] hover:bg-purple-100 border-none font-bold rounded-full px-3 py-0.5 text-xs">
                    {participacao.respostas?.filter(r => r.correta).length || 0}/
                    {participacao.respostas?.length || 0} acertos
                  </Badge>
                </div>
              </div>

              {/* Diagnóstico da IA */}
              {participacao.relatorioIndividual ? (
                <div>
                  <button
                    onClick={() => setRelatorioAberto(
                      relatorioAberto === participacao.id ? null : participacao.id
                    )}
                    className="text-[#7c3aed] font-bold text-sm hover:underline mb-3 flex items-center gap-1"
                  >
                    {relatorioAberto === participacao.id
                      ? '▼ Ocultar diagnóstico da IA'
                      : '▶ Ver diagnóstico da IA'}
                  </button>

                  {relatorioAberto === participacao.id && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="p-4 rounded-xl bg-purple-50/60 border border-purple-100/80 mb-4"
                    >
                      <div className="flex items-center gap-2 mb-3">
                        <span>🤖</span>
                        <p className="text-[#7c3aed] text-sm font-extrabold">Diagnóstico da IA</p>
                      </div>
                      <div
                        className="text-slate-900 text-sm leading-relaxed"
                        dangerouslySetInnerHTML={{
                          __html: participacao.relatorioIndividual.diagnostico
                            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                            .replace(/\n/g, '<br/>')
                        }}
                      />
                    </motion.div>
                  )}

                  {/* Anotação do aluno */}
                  <div className="border-t border-slate-100 pt-4 mt-2">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span>📝</span>
                        <p className="text-slate-900 text-sm font-bold">Minha anotação</p>
                      </div>
                      <button
                        onClick={() => setMostrarAnotacao(prev => ({
                          ...prev,
                          [participacao.id]: !prev[participacao.id]
                        }))}
                        className="text-slate-900 font-semibold text-xs hover:text-[#7c3aed] transition-colors"
                      >
                        {mostrarAnotacao[participacao.id] ? 'Ocultar' : 'Editar'}
                      </button>
                    </div>

                    {mostrarAnotacao[participacao.id] ? (
                      <div className="mt-2">
                        <textarea
                          placeholder="Escreva suas anotações sobre este quiz..."
                          value={anotacoes[participacao.id] || ''}
                          onChange={(e) => setAnotacoes(prev => ({
                            ...prev,
                            [participacao.id]: e.target.value
                          }))}
                          rows={3}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#7c3aed] focus:ring-1 focus:ring-[#7c3aed] resize-none mb-2 transition-all"
                        />
                        <Button
                          onClick={() => salvarAnotacao(participacao.id)}
                          disabled={salvandoId === participacao.id}
                          className="bg-green-600 hover:bg-green-500 text-slate-900 font-bold text-sm px-4 py-1 h-auto rounded-lg shadow-sm"
                        >
                          {salvandoId === participacao.id ? 'Salvando...' : '✓ Salvar anotação'}
                        </Button>
                      </div>
                    ) : (
                      <p className="text-slate-900 text-sm italic mt-1 pl-1">
                        {anotacoes[participacao.id]
                          ? `"${anotacoes[participacao.id]}"`
                          : 'Nenhuma anotação adicionada.'}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 pt-2 border-t border-slate-100 mt-2">
                  <p className="text-slate-900 font-medium text-sm">Relatório ainda não gerado.</p>
                  <Button
                    onClick={() => router.push(`/relatorio/aluno/${participacao.id}`)}
                    className="bg-[#7c3aed] hover:bg-[#6d31db] text-white text-xs font-bold px-3 py-1.5 h-auto rounded-lg shadow-sm"
                  >
                     Gerar diagnóstico
                  </Button>
                </div>
              )}
            </motion.div>
          ))
        )}
      </div>
    </div>
  )
}