'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import api from '@/lib/api'

const perguntaVazia = () => ({
  enunciado: '',
  alternativas: [
    { letra: 'A', texto: '' },
    { letra: 'B', texto: '' },
    { letra: 'C', texto: '' },
    { letra: 'D', texto: '' },
  ],
  respostaCorreta: 'A',
  tempoLimite: 20
})

export default function CriarQuiz() {
  const [titulo, setTitulo] = useState('')
  const [perguntas, setPerguntas] = useState([perguntaVazia()])
  const [sugestoes, setSugestoes] = useState([])
  const [carregandoIA, setCarregandoIA] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [expandido, setExpandido] = useState(0)
  const { token } = useAuth()
  const router = useRouter()

  function atualizarPergunta(index, campo, valor) {
    const novas = [...perguntas]
    novas[index][campo] = valor
    setPerguntas(novas)
  }

  function atualizarAlternativa(perguntaIndex, altIndex, valor) {
    const novas = [...perguntas]
    novas[perguntaIndex].alternativas[altIndex].texto = valor
    setPerguntas(novas)
  }

  function adicionarPergunta() {
    const novasPerguntas = [...perguntas, perguntaVazia()]
    setPerguntas(novasPerguntas)
    setExpandido(novasPerguntas.length - 1)
  }

  function removerPergunta(index) {
    if (perguntas.length === 1) return
    const novas = perguntas.filter((_, i) => i !== index)
    setPerguntas(novas)
    setExpandido(Math.max(0, index - 1))
  }

  function toggleExpandido(index) {
    setExpandido(expandido === index ? null : index)
  }

  async function revisarComIA() {
    setCarregandoIA(true)
    setErro('')
    try {
      const { data } = await api.post(
        `/quiz/temp/revisar`,
        { perguntas },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setSugestoes(data.sugestoes)
    } catch (err) {
      setErro('Erro ao revisar com IA. Tente novamente.')
    } finally {
      setCarregandoIA(false)
    }
  }

  async function salvarQuiz() {
    if (!titulo.trim()) {
      setErro('Digite um título para o quiz.')
      return
    }
    setSalvando(true)
    setErro('')
    try {
      await api.post(
        `/quiz`,
        { titulo, perguntas },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      router.push('/dashboard/professor')
    } catch (err) {
      setErro('Erro ao salvar quiz. Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  /* Mantivemos as classes originais para preservar a distinção de cores nas alternativas */
  const cores = ['alt-a', 'alt-b', 'alt-c', 'alt-d']

  return (
    /* Forçando o mesmo padrão de background misturando roxo e rosa pastel */
    <div className="w-full min-h-screen p-6 antialiased bg-gradient-to-br from-[#f1e8ff] via-[#fdf2ff] to-[#fff0f6]">
      
      {/* Topo / Header */}
      <div className="flex items-center gap-4 mb-8 max-w-5xl mx-auto">
        <Button
          onClick={() => router.push('/dashboard/professor')}
          variant="outline"
          className="border-slate-400 text-slate-800 bg-white/50 hover:bg-slate-200 font-bold shadow-sm transition-colors"
        >
          ← Voltar
        </Button>
        <div>
          <h1 className="text-2xl font-extrabold text-[#7c3aed] tracking-tight">Criar novo quiz</h1>
          <p className="text-slate-900 font-semibold text-sm">Adicione perguntas e revise com IA</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto">
        {/* Bloco do Título */}
        <div className="p-6 mb-6 border border-purple-100 rounded-2xl shadow-sm bg-white/95 backdrop-blur-sm">
          <Label className="text-slate-900 font-bold mb-2 block">Título do quiz</Label>
          <Input
            placeholder="Ex: Sistema Circulatório — Pré-aula"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            className="text-lg font-extrabold bg-slate-50 border-slate-200 text-slate-800 focus:border-[#7c3aed] rounded-xl h-12"
          />
        </div>

        {/* Lista de Perguntas */}
        <AnimatePresence>
          {perguntas.map((pergunta, pi) => (
            <motion.div
              key={pi}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-4 border border-purple-100 rounded-2xl shadow-sm overflow-hidden bg-white/95 backdrop-blur-sm transition-all duration-200 hover:border-[#7c3aed]"
            >
              {/* Header da pergunta — sempre visível */}
              <div
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-purple-50/40 transition-all"
                onClick={() => toggleExpandido(pi)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Badge className="bg-[#ede9fe] text-[#7c3aed] border-none font-extrabold px-3 py-1 text-xs rounded-full shrink-0">
                    Pergunta {pi + 1}
                  </Badge>
                  <p className="text-slate-900 font-bold text-sm truncate max-w-xs md:max-w-md">
                    {pergunta.enunciado || 'Sem enunciado'}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[#7c3aed] font-bold text-xs">
                    {expandido === pi ? '▲ Fechar' : '▼ Editar'}
                  </span>
                  {perguntas.length > 1 && (
                    <Button
                      onClick={(e) => { e.stopPropagation(); removerPergunta(pi) }}
                      variant="outline"
                      className="border-red-200 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold px-3 py-1 h-auto rounded-lg transition-colors"
                    >
                      Remover
                    </Button>
                  )}
                </div>
              </div>

              {/* Conteúdo editável — só aparece quando expandido */}
              <AnimatePresence>
                {expandido === pi && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="p-6 pt-2 border-t border-slate-100"
                  >
                    <div className="mb-5 mt-3">
                      <Label className="text-slate-900 font-bold mb-2 block">Enunciado</Label>
                      <Input
                        placeholder="Digite a pergunta..."
                        value={pergunta.enunciado}
                        onChange={(e) => atualizarPergunta(pi, 'enunciado', e.target.value)}
                        className="bg-slate-50 border-slate-200 text-slate-800 font-semibold rounded-xl"
                      />
                    </div>

                    {/* Grid de Alternativas */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
                      {pergunta.alternativas.map((alt, ai) => (
                        <div key={ai} className={`${cores[ai]} p-4 rounded-xl shadow-sm`}>
                          <Label className="text-white font-extrabold mb-1.5 block text-base">{alt.letra})</Label>
                          <Input
                            placeholder={`Alternativa ${alt.letra}`}
                            value={alt.texto}
                            onChange={(e) => atualizarAlternativa(pi, ai, e.target.value)}
                            className="bg-white/20 border-white/20 text-white placeholder:text-white/70 font-bold rounded-lg focus:ring-white/40 h-10"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Selects de Configuração */}
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex-1">
                        <Label className="text-slate-900 font-bold mb-2 block">Resposta correta</Label>
                        <select
                          value={pergunta.respostaCorreta}
                          onChange={(e) => atualizarPergunta(pi, 'respostaCorreta', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 font-bold focus:border-[#7c3aed] focus:outline-none h-10"
                        >
                          <option value="A">A</option>
                          <option value="B">B</option>
                          <option value="C">C</option>
                          <option value="D">D</option>
                        </select>
                      </div>
                      <div className="flex-1">
                        <Label className="text-slate-700 font-bold mb-2 block">Tempo limite</Label>
                        <select
                          value={pergunta.tempoLimite}
                          onChange={(e) => atualizarPergunta(pi, 'tempoLimite', Number(e.target.value))}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 font-bold focus:border-[#7c3aed] focus:outline-none h-10"
                        >
                          <option value={10}>10 segundos</option>
                          <option value={20}>20 segundos</option>
                          <option value={30}>30 segundos</option>
                          <option value={45}>45 segundos</option>
                          <option value={60}>1 minuto</option>
                          <option value={90}>1 minuto e meio</option>
                          <option value={120}>2 minutos</option>  
                        </select>
                      </div>
                    </div>

                    {/* Sugestão da IA adaptada ao modo claro */}
                    {sugestoes.find(s => s.perguntaIndex === pi) && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="mt-5 p-4 rounded-xl border border-purple-100 bg-purple-50/70"
                      >
                        <p className="text-[#7c3aed] text-sm font-extrabold mb-1">💡 Sugestão da IA:</p>
                        <p className="text-slate-700 font-medium text-sm leading-relaxed">
                          {sugestoes.find(s => s.perguntaIndex === pi).sugestao}
                        </p>
                      </motion.div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Botões de Rodapé / Ações */}
        <div className="flex flex-wrap gap-3 mt-8 pb-12">
          <Button
            onClick={adicionarPergunta}
            variant="outline"
            className="border-slate-400 text-slate-800 bg-white/50 hover:bg-slate-200 font-bold shadow-sm transition-colors"
          >
            + Adicionar pergunta
          </Button>
          <Button
            onClick={revisarComIA}
            disabled={carregandoIA}
            className="bg-[#7c3aed] hover:bg-[#6d31db] text-white font-extrabold shadow-sm transition-colors"
          >
            {carregandoIA ? '🤖 Analisando...' : '🤖 Revisar com IA'}
          </Button>
          <Button
            onClick={salvarQuiz}
            disabled={salvando}
            className="bg-green-600 hover:bg-green-500 text-white font-extrabold px-8 shadow-sm transition-colors"
          >
            {salvando ? 'Salvando...' : '✓ Salvar Quiz'}
          </Button>
        </div>

        {erro && (
          <p className="text-red-500 font-bold text-sm mt-2 text-center">{erro}</p>
        )}
      </div>
    </div>
  )
}