'use client'
import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import api from '@/lib/api'

export default function RelatorioAluno() {
  const [relatorio, setRelatorio] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [anotacao, setAnotacao] = useState('')
  const [salvandoAnotacao, setSalvandoAnotacao] = useState(false)
  const [mostrarAnotacao, setMostrarAnotacao] = useState(false)
  const gerandoRef = useRef(false)
  const { token } = useAuth()
  const { participacaoId } = useParams()
  const router = useRouter()

  useEffect(() => {
    if (!token || !participacaoId) return
    if (gerandoRef.current) return
    gerandoRef.current = true
    gerarRelatorio()
  }, [token, participacaoId])

  async function gerarRelatorio() {
    try {
      const { data } = await api.post(
        `/relatorio/aluno/${participacaoId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setRelatorio(data.relatorio)
      setAnotacao(data.relatorio.anotacaoAluno || '')
    } catch (err) {
      console.error('Erro ao gerar relatório:', err)
    } finally {
      setCarregando(false)
    }
  }

  async function salvarAnotacao() {
    setSalvandoAnotacao(true)
    try {
      await api.patch(
        `/relatorio/aluno/${participacaoId}/anotacao`,
        { anotacaoAluno: anotacao },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setMostrarAnotacao(false)
    } catch (err) {
      console.error('Erro ao salvar anotação:', err)
    } finally {
      setSalvandoAnotacao(false)
    }
  }

  if (carregando) {
    return (
      /* Forçando o mesmo padrão de background misturando roxo e rosa pastel durante o loading */
      <div className="w-full min-h-screen flex items-center justify-center antialiased bg-gradient-to-br from-[#f1e8ff] via-[#fdf2ff] to-[#fff0f6]">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="text-center"
        >
          <p className="text-5xl mb-4">🤖</p>
          <p className="text-slate-800 font-extrabold text-lg">Gerando seu diagnóstico...</p>
          <p className="text-slate-500 font-semibold text-sm mt-2">A IA está analisando suas respostas</p>
        </motion.div>
      </div>
    )
  }

  return (
    /* Forçando o mesmo padrão de background misturando roxo e rosa pastel */
    <div className="w-full min-h-screen p-6 antialiased bg-gradient-to-br from-[#f1e8ff] via-[#fdf2ff] to-[#fff0f6]">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-3xl font-extrabold text-[#7c3aed] tracking-tight mb-1">Seu Relatório</h1>
          <p className="text-slate-600 font-semibold text-sm">Diagnóstico gerado por inteligência artificial</p>
        </motion.div>

        {/* Diagnóstico da IA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-6 mb-6 border border-purple-100 rounded-2xl shadow-sm bg-white/95 backdrop-blur-sm"
        >
          <div className="flex items-center gap-2 mb-4">
            <span className="text-2xl">🤖</span>
            <h2 className="text-lg font-bold text-slate-800">Diagnóstico da IA</h2>
            <Badge className="bg-purple-100 text-[#7c3aed] hover:bg-purple-100 border-none font-extrabold ml-auto rounded-full px-3 py-0.5 text-xs">
              Personalizado
            </Badge>
          </div>
          <div
            className="text-slate-700 text-sm leading-relaxed"
            dangerouslySetInnerHTML={{
              __html: (relatorio?.diagnostico || 'Diagnóstico não disponível.')
                .replace(/\*\*(.*?)\*\*/g, '<strong class="text-slate-900 font-bold">$1</strong>')
                .replace(/\n/g, '<br/>')
            }}
          />
        </motion.div>

        {/* Anotação do aluno */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-6 mb-6 border border-purple-100 rounded-2xl shadow-sm bg-white/95 backdrop-blur-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-xl">📝</span>
              <h2 className="text-lg font-bold text-slate-800">Minha anotação</h2>
            </div>
            <button
              onClick={() => setMostrarAnotacao(!mostrarAnotacao)}
              className="text-[#7c3aed] font-bold text-sm hover:underline"
            >
              {mostrarAnotacao ? 'Ocultar' : 'Editar'}
            </button>
          </div>

          {mostrarAnotacao ? (
            <div>
              <textarea
                placeholder="Escreva suas anotações sobre este diagnóstico..."
                value={anotacao}
                onChange={(e) => setAnotacao(e.target.value)}
                rows={4}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#7c3aed] focus:ring-1 focus:ring-[#7c3aed] resize-none mb-3 transition-all"
              />
              <Button
                onClick={salvarAnotacao}
                disabled={salvandoAnotacao}
                className="bg-green-600 hover:bg-green-500 text-white font-bold shadow-sm"
              >
                {salvandoAnotacao ? 'Salvando...' : '✓ Salvar anotação'}
              </Button>
            </div>
          ) : (
            <p className="text-slate-500 text-sm italic mt-1 pl-1">
              {anotacao ? `"${anotacao}"` : 'Nenhuma anotação adicionada. Clique em Editar para adicionar.'}
            </p>
          )}
        </motion.div>

        {/* Botões */}
        <div className="flex gap-3">
          <Button
            onClick={() => router.push('/dashboard/aluno')}
            className="flex-1 bg-green-600 hover:bg-green-500 text-white font-extrabold h-12 text-base shadow-sm transition-colors"
          >
            🏠 Meu dashboard
          </Button>
        </div>
      </div>
    </div>
  )
}