const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { v4: uuidv4 } = require('uuid')
const { prisma } = require('../../prisma/client')
const { AppError } = require('../../common/errors/AppError')
const { addDays } = require('../../common/helpers/dateUtils')

const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user.id, role: user.role, crecheId: user.crecheId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  )
}

const generateRefreshToken = async (userId) => {
  const token = uuidv4()
  const expiresAt = addDays(new Date(), 7)

  await prisma.refreshToken.create({
    data: { userId, token, expiresAt }
  })

  return token
}

const login = async (email, password, t) => {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      password: true,
      role: true,
      crecheId: true,
      isActive: true
    }
  })

  if (!user || !user.isActive) {
    throw new AppError(t('auth.invalid_credentials'), 401)
  }

  const isMatch = await bcrypt.compare(password, user.password)
  if (!isMatch) {
    throw new AppError(t('auth.invalid_credentials'), 401)
  }

  const accessToken = generateAccessToken(user)
  const refreshToken = await generateRefreshToken(user.id)

  const { password: _, ...userWithoutPassword } = user

  return { user: userWithoutPassword, accessToken, refreshToken }
}

const refresh = async (token, t) => {
  const stored = await prisma.refreshToken.findUnique({
    where: { token },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          crecheId: true,
          isActive: true
        }
      }
    }
  })

  if (!stored) {
    throw new AppError(t('auth.token_invalid'), 401)
  }

  if (new Date(stored.expiresAt) < new Date()) {
    await prisma.refreshToken.delete({ where: { token } })
    throw new AppError(t('auth.token_expired'), 401)
  }

  if (!stored.user.isActive) {
    throw new AppError(t('auth.unauthorized'), 401)
  }

  await prisma.refreshToken.delete({ where: { token } })

  const accessToken = generateAccessToken(stored.user)
  const newRefreshToken = await generateRefreshToken(stored.user.id)

  return { accessToken, refreshToken: newRefreshToken }
}

const logout = async (token, t) => {
  const stored = await prisma.refreshToken.findUnique({ where: { token } })

  if (!stored) {
    throw new AppError(t('auth.token_invalid'), 401)
  }

  await prisma.refreshToken.delete({ where: { token } })
}

const getMe = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      crecheId: true,
      isActive: true,
      createdAt: true,
      creche: {
        select: { id: true, name: true }
      }
    }
  })

  return user
}

const changePassword = async (userId, currentPassword, newPassword, t) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, password: true, isActive: true }
  })

  if (!user || !user.isActive) {
    throw new AppError(t('auth.unauthorized'), 401)
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password)
  if (!isMatch) {
    throw new AppError(t('auth.invalid_credentials'), 401)
  }

  if (currentPassword === newPassword) {
    throw new AppError(t('auth.same_password'), 422)
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12)

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword }
  })

  await prisma.refreshToken.deleteMany({ where: { userId } })
}

const resetPassword = async (userId, newPassword, requestingUser, t) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, crecheId: true, isActive: true }
  })

  if (!user) {
    throw new AppError(t('general.not_found'), 404)
  }

  if (requestingUser.role === 'RESPONSABLE') {
    if (user.role !== 'ENSEIGNANTE') {
      throw new AppError(t('auth.forbidden'), 403)
    }
    if (user.crecheId !== requestingUser.crecheId) {
      throw new AppError(t('auth.forbidden'), 403)
    }
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12)

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword }
  })

  await prisma.refreshToken.deleteMany({ where: { userId } })
}

module.exports = { login, refresh, logout, getMe, changePassword, resetPassword }