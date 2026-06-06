'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import api from '@/lib/api'

export default function RelatoriosAlunos() {
  const [participacoes, setParticipacoes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [gerandoId, setGerandoId] = useState(null)
  const [relatorioAberto, setRelatorioAberto] = useState(null)
  const { token } = useAuth()
  const { sessaoId } = useParams()
  const router = useRouter()

  useEffect(() => {
    if (!token || !sessaoId) return
    carregarParticipacoes()
  }, [token, sessaoId])

  async function carregarParticipacoes() {
    try {
      const { data } = await api.get(`/relatorio/sessao/${sessaoId}/alunos`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setParticipacoes(data.participacoes)
    } catch (err) {
      console.error('Erro ao carregar participações:', err)
    } finally {
      setCarregando(false)
    }
  }

  async function gerarRelatorioAluno(participacaoId) {
    setGerandoId(participacaoId)
    try {
      const { data } = await api.post(
        `/relatorio/aluno/${participacaoId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setParticipacoes(prev => prev.map(p =>
        p.id === participacaoId
          ? { ...p, relatorioIndividual: data.relatorio }
          : p
      ))
      setRelatorioAberto(participacaoId)
    } catch (err) {
      console.error('Erro ao gerar relatório:', err)
    } finally {
      setGerandoId(null)
    }
  }

  const medalhas = ['🥇', '🥈', '🥉']

  if (carregando) {
    return (
      <div className="tuva-bg min-h-screen flex items-center justify-center">
        <p className="text-slate-900">Carregando participações...</p>
      </div>
    )
  }

  return (
    <div className="tuva-bg min-h-screen p-6">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-3xl font-bold text-green-400">Relatórios dos Alunos</h1>
            <p className="text-slate-400 text-sm">Diagnóstico individual gerado por IA</p>
          </div>
          <Button
            onClick={() => router.back()}
            variant="outline"
            className="border-slate-600 text-slate-700 hover:bg-slate-800"
          >
            ← Voltar
          </Button>
        </motion.div>

        {participacoes.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <p className="text-slate-400">Nenhum aluno participou desta sessão.</p>
          </div>
        ) : (
          participacoes.map((participacao, i) => (
            <motion.div
              key={participacao.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass-card p-6 mb-4"
            >
              {/* Header do aluno */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{medalhas[i] || `${i + 1}º`}</span>
                  <div>
                    <p className="text-slate-900 font-semibold">{participacao.aluno.nome}</p>
                    <p className="text-slate-400 text-sm">{participacao.aluno.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-green-600 text-slate-900">
                    {participacao.pontuacao} pts
                  </Badge>
                  <Badge className="bg-purple-600 text-slate-900">
                    {participacao.respostas.filter(r => r.correta).length}/{participacao.respostas.length} acertos
                  </Badge>
                </div>
              </div>

              {/* Relatório gerado */}
              {participacao.relatorioIndividual ? (
                <div>
                  <button
                    onClick={() => setRelatorioAberto(
                      relatorioAberto === participacao.id ? null : participacao.id
                    )}
                    className="text-green-400 text-sm hover:underline mb-3 flex items-center gap-1"
                  >
                    {relatorioAberto === participacao.id ? '▼ Ocultar diagnóstico' : '▶ Ver diagnóstico da IA'}
                  </button>

                  {relatorioAberto === participacao.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="p-4 rounded-lg bg-white/5 border border-purple-500/30"
                    >
                      <div
                        className="text-slate-700 text-sm leading-relaxed"
                        dangerouslySetInnerHTML={{
                          __html: participacao.relatorioIndividual.diagnostico
                            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                            .replace(/\n/g, '<br/>')
                        }}
                      />
                    </motion.div>
                  )}
                </div>
              ) : (
                <Button
                  onClick={() => gerarRelatorioAluno(participacao.id)}
                  disabled={gerandoId === participacao.id}
                  className="bg-purple-600 hover:bg-purple-500 text-white text-sm"
                >
                  {gerandoId === participacao.id ? 'Gerando...' : 'Gerar diagnóstico'}
                </Button>
              )}
            </motion.div>
          ))
        )}
      </div>
    </div>
  )
}