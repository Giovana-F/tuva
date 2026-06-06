const bcrypt = require('bcryptjs')
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function authRoutes(app) {
  // ── Cadastro de Usuário ──
  app.post('/cadastro', async (request, reply) => {
    try {
      const { nome, email, senha, role } = request.body

      const usuarioExiste = await prisma.user.findUnique({ where: { email } })
      if (usuarioExiste) {
        return reply.status(400).send({ erro: 'E-mail já cadastrado.' })
      }

      // Criptografar a senha antes de salvar no banco de dados
      const senhaCriptografada = await bcrypt.hash(senha, 10)

      const user = await prisma.user.create({
        data: { nome, email, senha: senhaCriptografada, role: role || 'PROFESSOR' }
      })

      return reply.status(201).send({ mensagem: 'Usuário criado com sucesso!', userId: user.id })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro no cadastro.' })
    }
  })

  // ── Login de Usuário ──
  app.post('/login', async (request, reply) => {
    try {
      const { email, senha } = request.body

      const user = await prisma.user.findUnique({ where: { email } })
      if (!user) {
        return reply.status(401).send({ erro: 'Credenciais inválidas.' })
      }

      // Verificar a senha usando o bcrypt correto
      const senhaCorreta = await bcrypt.compare(senha, user.senha)
      if (!senhaCorreta) {
        return reply.status(401).send({ erro: 'Credenciais inválidas.' })
      }

      // Gerar o token JWT contendo as informações
      const token = app.jwt.sign(
        { id: user.id, nome: user.nome, role: user.role },
        { expiresIn: '7d' }
      )

      // Retorna 'usuario' exatamente como o frontend espera ler (evita a tela preta)
      return reply.send({ 
        token, 
        usuario: { id: user.id, nome: user.nome, role: user.role } 
      })
    } catch (error) {
      app.log.error(error)
      return reply.status(500).send({ erro: 'Erro no login.' })
    }
  })
}

module.exports = authRoutes