'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import api from '@/lib/api'

export default function Historico() {
  const [relatorios, setRelatorios] = useState([])
  const [carregando, setCarregando] = useState(true)
  const { token } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!token) return
    carregarHistorico()
  }, [token])

  async function carregarHistorico() {
    try {
      const { data } = await api.get('/relatorio/turma', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setRelatorios(data.relatorios)
    } catch (err) {
      console.error('Erro ao carregar histórico:', err)
    } finally {
      setCarregando(false)
    }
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
            {/* Título com tom escuro forte e subtítulo ajustado */}
            <h1 className="text-3xl font-extrabold text-[#7c3aed] tracking-tight">Histórico de Relatórios</h1>
            <p className="text-slate-900 font-semibold text-sm mt-1">Todos os relatórios salvos</p>
          </div>
          <Button
            onClick={() => router.push('/dashboard/professor')}
            variant="outline"
            className="border-slate-400 text-slate-900 bg-white/50 hover:bg-slate-200 font-bold shadow-sm transition-colors"
          >
            ← Dashboard
          </Button>
        </motion.div>

        {carregando ? (
          <p className="text-slate-900 font-bold">Carregando...</p>
        ) : relatorios.length === 0 ? (
          /* Estado vazio ajustado para o modo claro */
          <div className="bg-white/80 p-12 text-center rounded-2xl border border-purple-100 shadow-xl">
            <p className="text-4xl mb-4">📋</p>
            <p className="text-slate-900 font-extrabold text-lg mb-2">Nenhum relatório salvos ainda.</p>
            <p className="text-slate-900 font-medium text-sm">Após encerrar um quiz, salve o relatório para ele aparecer aqui.</p>
          </div>
        ) : (
          relatorios.map((relatorio, i) => (
            <motion.div
              key={relatorio.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              /* Borda roxa da marca no hover ativa aqui */
              className="p-6 mb-4 border border-purple-100 rounded-2xl shadow-sm hover:border-[#7c3aed] hover:shadow-lg hover:shadow-purple-100/50 transition-all duration-200 cursor-pointer bg-white/95 backdrop-blur-sm"
              onClick={() => router.push(`/relatorio/sessao/${relatorio.sessaoId}`)}
            >
              <div className="flex items-start justify-between mb-3 gap-4">
                <div>
                  {/* Título do quiz escurecido e com ótimo contraste */}
                  <h3 className="text-slate-900 font-extrabold text-lg leading-snug">
                    {relatorio.titulo || relatorio.sessao?.quiz?.titulo || 'Sem título'}
                  </h3>
                  <p className="text-slate-900 font-bold text-sm mt-0.5">
                    Quiz: {relatorio.sessao?.quiz?.titulo}
                  </p>
                </div>
                <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none font-bold shrink-0 rounded-full px-3 py-1 text-xs">
                  ✓ Salvo
                </Badge>
              </div>

              <div className="flex items-center gap-4 text-slate-900 font-semibold text-xs">
                <span>📅 {new Date(relatorio.criadoEm).toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}</span>
                <span>👥 {relatorio.sessao?.quiz?.perguntas?.length || 0} perguntas</span>
              </div>

              {/* Bloco de anotações adaptado com tom lilás sutil ao fundo */}
              {relatorio.anotacaoProfessor && (
                <div className="mt-4 p-3 rounded-xl bg-purple-50/60 border border-purple-100/80">
                  <p className="text-[#7c3aed] font-extrabold text-xs mb-1">📝 Sua anotação</p>
                  <p className="text-slate-900 font-medium text-sm italic">"{relatorio.anotacaoProfessor}"</p>
                </div>
              )}
            </motion.div>
          ))
        )}
      </div>
    </div>
  )
}