'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'

export default function DashboardAluno() {
  const [pronto, setPronto] = useState(false)
  const router = useRouter()
  const { usuario, logout, carregando } = useAuth()

  useEffect(() => {
    if (carregando) return
    if (!usuario) {
      router.push('/login')
      return
    }
    if (usuario.role === 'PROFESSOR') {
      router.push('/dashboard/professor')
    }
  }, [carregando, usuario])

  if (carregando) {
    return (
      /* Tela de carregamento alinhada com o gradiente pastel */
      <div className="w-full min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-200 to-pink-200">
        <p className="text-slate-800 font-extrabold text-lg animate-pulse">Carregando...</p>
      </div>
    )
  }

  return (
    /* GRADIENTE PASTEL: Mesma transição suave e viva aplicada no painel do professor */
    <div className="w-full min-h-screen p-6 antialiased bg-gradient-to-br from-purple-200 to-pink-200">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            {/* Logo TUVA destacado com o roxo da marca */}
            <h1 className="text-3xl font-black text-purple-700 tracking-tight">TUVA</h1>
            <p className="text-sm text-slate-800 font-extrabold mt-1">Olá, {usuario?.nome} 👋</p>
          </div>
          <Button
            onClick={logout}
            variant="outline"
            className="border-white/40 text-slate-900 bg-white/60 hover:bg-white/80 font-bold shadow-sm transition-colors"
          >
            Sair
          </Button>
        </div>

        {/* Cards de ação */}
        <div className="grid grid-cols-1 gap-4">
          
          {/* Card 1: Entrar em uma sessão */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            className="p-8 text-center cursor-pointer border border-white/50 rounded-2xl shadow-sm hover:border-purple-500 hover:shadow-xl transition-all duration-200 bg-white/90 backdrop-blur-sm"
            onClick={() => router.push('/entrar')}
          >
            <p className="text-5xl mb-4">🎮</p>
            <h2 className="text-slate-900 font-black text-xl mb-2">Entrar em uma sessão</h2>
            <p className="text-slate-900 font-bold text-sm max-w-md mx-auto">
              Digite o PIN do professor para participar de um quiz ao vivo
            </p>
          </motion.div>

          {/* Card 2: Meus relatórios */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            transition={{ delay: 0.1 }}
            className="p-8 text-center cursor-pointer border border-white/50 rounded-2xl shadow-sm hover:border-purple-500 hover:shadow-xl transition-all duration-200 bg-white/90 backdrop-blur-sm"
            onClick={() => router.push('/meus-relatorios')}
          >
            <p className="text-5xl mb-4">📋</p>
            <h2 className="text-slate-900 font-black text-xl mb-2">Meus relatórios</h2>
            <p className="text-slate-900 font-bold text-sm max-w-md mx-auto">
              Veja seu histórico de quizzes e diagnósticos da IA
            </p>
          </motion.div>

        </div>
      </div>
    </div>
  )
}