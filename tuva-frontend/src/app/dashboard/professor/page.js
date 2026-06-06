'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import api from '@/lib/api'

export default function DashboardProfessor() {
  const [quizzes, setQuizzes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const { usuario, token, logout } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!token) {
      router.push('/login')
      return
    }
    carregarQuizzes()
  }, [token])

  async function carregarQuizzes() {
  try {
    const { data } = await api.get(`/quiz`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    setQuizzes(data ?? []) // ← garante array vazio se vier undefined
  } catch (err) {
    console.error('Erro ao carregar quizzes:', err)
    setQuizzes([]) // ← também protege em caso de erro na requisição
  } finally {
    setCarregando(false)
  }
}

  async function iniciarSessao(quizId) {
    try {
      const { data } = await api.post(
        `/sessao`,
        { quizId },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      console.log('Resposta da sessão:', data) // ← veja o formato real
      router.push(`/sessao/${data.sessao.id}/professor`)
    } catch (err) {
      console.log('Erro:', err.response?.data)
      console.log('Status:', err.response?.status)
    }
  }

  return (
    /* GRADIENTE PASTEL: Transição viva de roxo para rosa em tom pastel idêntica ao login sugerido */
    <div className="w-full min-h-screen p-6 antialiased bg-gradient-to-br from-purple-200 to-pink-200">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-8 max-w-7xl mx-auto">
        <div>
          <h1 className="text-3xl font-black text-purple-700 tracking-tight">TUVA</h1>
          <p className="text-sm text-slate-900 font-extrabold mt-1">Olá, {usuario?.nome} 👋</p>
        </div>
        <Button
          onClick={logout}
          variant="outline"
          className="border-white/40 text-slate-900 bg-white/60 hover:bg-white/80 font-bold shadow-sm transition-colors"
        >
          Sair
        </Button>
      </div>

      {/* Conteúdo Principal */}
      <div className="max-w-7xl mx-auto">
        {/* Ações */}
        <div className="flex gap-4 mb-8">
          <Button
            onClick={() => router.push('/quiz/criar')}
            className="bg-green-600 hover:bg-green-500 text-slate-900 font-extrabold px-6 shadow-md"
          >
            + Novo Quiz
          </Button>
          <Button
            onClick={() => router.push('/historico')}
            variant="outline"
            className="border-white/40 text-slate-800 bg-white/60 hover:bg-white/80 font-bold shadow-sm transition-colors"
          >
            📋 Histórico de Relatórios
          </Button>
        </div>

        {/* Lista de quizzes */}
        <h2 className="text-xl font-black text-slate-900 mb-5">Seus Quizzes</h2>

        {carregando ? (
          <p className="text-slate-900 font-bold">Carregando...</p>
        ) : quizzes.length === 0 ? (
          <div className="bg-white/85 p-12 text-center rounded-2xl border border-white/40 shadow-xl max-w-xl mx-auto backdrop-blur-md">
            <p className="text-slate-900 font-bold mb-4">Você ainda não criou nenhum quiz.</p>
            <Button
              onClick={() => router.push('/quiz/criar')}
              className="bg-green-600 hover:bg-green-500 text-slate-900 font-extrabold shadow-md"
            >
              Criar primeiro quiz
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.map((quiz, i) => (
              <motion.div
                key={quiz.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                {/* Cards adaptados para sobressair no fundo pastel */}
                <Card className="p-6 border border-white/50 rounded-2xl shadow-sm hover:border-purple-500 hover:shadow-xl transition-all duration-200 flex flex-col justify-between h-full bg-white/90 backdrop-blur-sm">
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <h3 className="text-slate-900 font-black text-lg leading-snug">
                        {quiz.titulo || 'Quiz sem título'}
                      </h3>
                      <Badge className="bg-purple-100 text-purple-800 border-none font-extrabold shrink-0 pointer-events-none px-3 py-1 text-xs rounded-full">
                        {quiz.perguntas?.length || 0} perguntas
                      </Badge>
                    </div>
                    <p className="text-slate-900 font-bold text-sm mb-6">
                      Criado em {new Date(quiz.criadoEm).toLocaleDateString('pt-BR')}
                    </p>
                  </div>

                  {/* Botões do Card */}
                  <div className="flex gap-2 mt-auto">
                    <Button
                      onClick={() => iniciarSessao(quiz.id)}
                      className="flex-1 bg-green-600 hover:bg-green-500 text-white font-extrabold shadow-sm"
                    >
                      ▶ Iniciar
                    </Button>
                    <Button
                      onClick={() => router.push(`/quiz/${quiz.id}`)}
                      variant="outline"
                      className="border-slate-200 text-slate-900 bg-white hover:bg-slate-50 font-bold shadow-sm transition-colors"
                    >
                      Ver
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}