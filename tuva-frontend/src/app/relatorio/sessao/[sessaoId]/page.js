'use client'
import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/api'

export default function RelatorioTurma() {
  const [relatorio, setRelatorio] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [salvo, setSalvo] = useState(false)
  const [titulo, setTitulo] = useState('')
  const [anotacao, setAnotacao] = useState('')
  const [mostrarAnotacao, setMostrarAnotacao] = useState(false)
  const { token } = useAuth()
  const { sessaoId } = useParams()
  const router = useRouter()
  const gerandoRef = useRef(false)

  useEffect(() => {
    if (!sessaoId) return
    if (!token) {
      const timer = setTimeout(() => {
        if (!token) router.push('/login')
      }, 2000)
      return () => clearTimeout(timer)
    }
    if (gerandoRef.current) return
    gerandoRef.current = true
    gerarRelatorio()
  }, [token, sessaoId])

  async function gerarRelatorio(tentativa = 1) {
    try {
      const { data } = await api.post(
        `/relatorio/turma/${sessaoId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setRelatorio(data.relatorio)
      setSalvo(data.relatorio.salvo)
      setTitulo(data.relatorio.titulo || '')
      setAnotacao(data.relatorio.anotacaoProfessor || '')
      setCarregando(false)
    } catch (err) {
      if (err.response?.status === 503 && tentativa < 4) {
        setTimeout(() => gerarRelatorio(tentativa + 1), tentativa * 15000)
      } else {
        console.error('Erro ao gerar relatório:', err)
        setCarregando(false)
      }
    }
  }

  async function salvarRelatorio() {
    setSalvando(true)
    try {
      const { data } = await api.patch(
        `/relatorio/turma/${sessaoId}`,
        { titulo, anotacaoProfessor: anotacao, salvo: true },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setRelatorio(data.relatorio)
      setSalvo(true)
    } catch (err) {
      console.error('Erro ao salvar:', err)
    } finally {
      setSalvando(false)
    }
  }

  async function descartarRelatorio() {
    try {
      await api.patch(
        `/relatorio/turma/${sessaoId}`,
        { salvo: false },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      router.push('/dashboard/professor')
    } catch (err) {
      console.error('Erro ao descartar:', err)
    }
  }

  if (carregando) {
    return (
      <div className="tuva-bg min-h-screen flex items-center justify-center">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="text-center"
        >
          <p className="text-slate-900 font-semibold">Gerando relatório da turma...</p>
          <p className="text-slate-900 text-sm mt-2">Fazendo análise de resultados</p>
        </motion.div>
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
            <h1 className="text-3xl font-bold text-green-400">Relatório da Turma</h1>
            <p className="text-slate-400 text-sm">Diagnóstico gerado por inteligência artificial</p>
          </div>
          <div className="flex items-center gap-2">
            {salvo && <Badge className="bg-green-600 text-white">✓ Salvo</Badge>}
            <Button
              onClick={() => router.push('/dashboard/professor')}
              variant="outline"
              className="border-slate-600 text-slate-700 hover:bg-slate-800"
            >
              ← Dashboard
            </Button>
          </div>
        </motion.div>

        {/* Título opcional */}
        {!salvo && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6 mb-6"
          >
            <Label className="text-slate-200 mb-2 block">Título do relatório (opcional)</Label>
            <Input
              placeholder="Ex: Turma A — Pré-aula Sistema Circulatório"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="mb-2"
            />
            <p className="text-slate-500 text-xs">Adicione um título para contextualizar este relatório no histórico</p>
          </motion.div>
        )}

        {salvo && titulo && (
          <div className="glass-card p-4 mb-6">
            <p className="text-slate-400 text-sm">Título</p>
            <p className="text-slate-900 font-semibold">{titulo}</p>
          </div>
        )}

        {/* Diagnóstico da IA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-6 mb-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <span className="text-2xl">🤖</span>
            <h2 className="text-lg font-bold text-slate-900">Diagnóstico da Turma</h2>
            <Badge className="bg-purple-600 text-slate-900 ml-auto">IA Pedagógica</Badge>
          </div>
          <div
            className="text-slate-700 leading-relaxed"
            dangerouslySetInnerHTML={{
              __html: (relatorio?.diagnostico || 'Diagnóstico não disponível.')
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\n/g, '<br/>')
            }}
          />
        </motion.div>

        {/* Anotação do professor */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-6 mb-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-xl">📝</span>
              <h2 className="text-lg font-bold text-slate-900">Anotação do Professor</h2>
              <Badge className="bg-slate-600 text-slate-900 text-xs">Privado</Badge>
            </div>
            <Button
              onClick={() => setMostrarAnotacao(!mostrarAnotacao)}
              variant="outline"
              className="border-slate-600 text-slate-700 hover:bg-slate-800 text-sm"
            >
              {mostrarAnotacao ? 'Ocultar' : 'Adicionar anotação'}
            </Button>
          </div>

          {mostrarAnotacao && (
            <div>
              <textarea
                placeholder="Adicione suas observações sobre esta sessão... (apenas você verá isso)"
                value={anotacao}
                onChange={(e) => setAnotacao(e.target.value)}
                rows={4}
                className="w-full rounded-md border border-input bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground resize-none"
              />
            </div>
          )}

          {!mostrarAnotacao && anotacao && (
            <p className="text-slate-700 text-sm italic">"{anotacao}"</p>
          )}

          {!mostrarAnotacao && !anotacao && (
            <p className="text-slate-500 text-sm">Nenhuma anotação adicionada.</p>
          )}
        </motion.div>

        {/* Relatórios individuais */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-6 mb-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xl">👥</span>
            <h2 className="text-lg font-bold text-slate-900">Relatórios Individuais</h2>
          </div>
          <p className="text-slate-400 text-sm mb-4">
            Gere e visualize o diagnóstico individual de cada aluno que participou desta sessão.
          </p>
          <Button
            onClick={() => router.push(`/relatorio/sessao/${sessaoId}/alunos`)}
            className="bg-purple-600 hover:bg-purple-500 text-slate-900 font-bold"
          >
            👤 Ver relatórios dos alunos
          </Button>
        </motion.div>

        {/* Botões de ação */}
        {!salvo && (
          <div className="flex gap-3">
            <Button
              onClick={salvarRelatorio}
              disabled={salvando}
              className="flex-1 bg-green-500 hover:bg-green-400 text-black font-bold"
            >
              {salvando ? 'Salvando...' : '✓ Salvar relatório'}
            </Button>
            <Button
              onClick={descartarRelatorio}
              variant="outline"
              className="flex-1 border-red-800 text-red-400 hover:bg-red-900"
            >
              ✕ Não salvar
            </Button>
          </div>
        )}

        {salvo && (
          <div className="flex gap-3">
            <Button
              onClick={salvarRelatorio}
              disabled={salvando}
              variant="outline"
              className="flex-1 border-slate-600 text-slate-700 hover:bg-slate-800"
            >
              {salvando ? 'Salvando...' : '💾 Atualizar anotação'}
            </Button>
            <Button
              onClick={() => router.push('/dashboard/professor')}
              className="flex-1 bg-green-500 hover:bg-green-400 text-black font-bold"
            >
              ← Dashboard
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}