async function autenticar(request, reply) {
  try {
    await request.jwtVerify()
  } catch (err) {
    reply.status(401).send({ erro: 'Token inválido ou ausente. Faça login novamente.' })
  }
}

module.exports = { autenticar }