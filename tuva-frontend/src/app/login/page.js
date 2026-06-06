'use client'
import { useState, useEffect } from 'react' // <-- Adicionado useEffect aqui
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import axios from 'axios'

export default function Login() {
  const [mounted, setMounted] = useState(false) // <-- Estado de segurança
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const { salvarSessao } = useAuth()
  const router = useRouter()

  // Garante que o código só execute quando estiver 100% carregado no navegador
  useEffect(() => {
    setMounted(true)
  }, [])

  async function handleLogin(e) {
    e.preventDefault()
    setCarregando(true)
    setErro('')
    try {
      const { data } = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, { email, senha })
      salvarSessao(data.token, data.usuario)
      if (data.usuario.role === 'PROFESSOR') {
        router.push('/dashboard/professor')
      } else {
        router.push('/dashboard/aluno')
      }
    } catch (err) {
      setErro(err.response?.data?.erro || 'Erro ao fazer login.')
    } finally {
      setCarregando(false)
    }
  }

  // Se ainda estiver renderizando no servidor, exibe uma tela preta vazia temporária em vez de quebrar a aplicação
  if (!mounted) {
    return <div className="min-h-screen bg-slate-950" />
  }

  return (
    <div className="tuva-bg flex items-center justify-center min-h-screen p-4">
      
      {/* Shapes decorativos */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-10 w-32 h-32 rounded-full bg-purple-200 opacity-40 blur-xl" />
        <div className="absolute top-20 right-20 w-24 h-24 rounded-full bg-pink-200 opacity-40 blur-xl" />
        <div className="absolute bottom-20 left-20 w-40 h-40 rounded-full bg-yellow-200 opacity-30 blur-xl" />
        <div className="absolute bottom-10 right-10 w-28 h-28 rounded-full bg-green-200 opacity-30 blur-xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-8 w-full max-w-md relative z-10"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 mb-4 shadow-lg">
            <span className="text-slate-900 text-2xl font-black">T</span>
          </div>
          <h1 className="text-3xl font-black text-gray-800 mb-1">TUVA</h1>
          <p className="text-gray-400 text-base">Onde a aula vira jogo</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-lg text-gray-600 font-semibold">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="text-lg rounded-xl border-gray-200 focus:border-purple-400 h-12"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="senha" className="text-lg text-gray-600 font-semibold">Senha</Label>
            <Input
              id="senha"
              type="password"
              placeholder="••••••••"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="rounded-xl border-gray-200 focus:border-purple-400 h-12"
              required
            />
          </div>

          {erro && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3">
              <p className="text-red-500 text-sm text-center">{erro}</p>
            </div>
          )}

          <Button
            type="submit"
            className="w-full h-12 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-slate-900 font-bold text-base shadow-lg shadow-purple-200"
            disabled={carregando}
          >
            {carregando ? 'Entrando...' : 'Entrar →'}
          </Button>
        </form>

        <p className="text-center text-gray-400 text-sm mt-6">
          Não tem conta?{' '}
          <a href="/cadastro" className="text-purple-500 font-semibold hover:underline">
            Cadastre-se
          </a>
        </p>
      </motion.div>
    </div>
  )
}