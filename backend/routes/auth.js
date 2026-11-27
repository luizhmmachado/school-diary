const express = require('express');
const { OAuth2Client } = require('google-auth-library');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const {
  createOrUpdateUser,
  getUserByEmail,
  getUserByGoogleId,
  getUserById,
} = require('../config/supabase');
const { getSupabase } = require('../config/dbClient');

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function generateToken(user) {
  return jwt.sign(
    {
      userId: user.userId,
      email: user.email,
      name: user.name,
    },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
}

function publicUser(user) {
  return {
    userId: user.userId,
    email: user.email,
    name: user.name,
    picture: user.picture,
    authProvider: user.authProvider,
  };
}

function verifyRequestToken(req) {
  const header = req.header('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return null;
  try {
    return jwt.verify(match[1], process.env.JWT_SECRET);
  } catch (error) {
    return null;
  }
}

router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body;

    const allowedAudiences = [
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_ID_ALT,
    ]
      .filter(Boolean)
      .map((s) => s.trim());

    if (allowedAudiences.length === 0) {
      return res.status(500).json({
        success: false,
        message: 'Configuração ausente: defina GOOGLE_CLIENT_ID (e opcionalmente GOOGLE_CLIENT_ID_ALT).',
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: allowedAudiences,
    });

    const payload = ticket.getPayload();
    const googleId = payload['sub'];
    const email = payload['email'];
    const name = payload['name'];
    const picture = payload['picture'];

    let user = await getUserByGoogleId(googleId);

    if (!user) {
      const userData = {
        userId: uuidv4(),
        email,
        name,
        picture,
        googleId,
        authProvider: 'google',
        createdAt: new Date().toISOString(),
      };

      const result = await createOrUpdateUser(userData);
      user = result.user;
    }

    const token = generateToken(user);

    res.json({
      success: true,
      user: publicUser(user),
      token,
    });
  } catch (error) {
    console.error('Erro no login com Google:', error);
    res.status(401).json({
      success: false,
      message: 'Falha na autenticação com Google',
    });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await getUserByEmail(email);

    if (!user || user.authProvider !== 'email') {
      return res.status(401).json({
        success: false,
        message: 'Credenciais inválidas',
      });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Credenciais inválidas',
      });
    }

    const token = generateToken(user);

    res.json({
      success: true,
      user: publicUser(user),
      token,
    });
  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao processar login',
    });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    const existingUser = await getUserByEmail(email);

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email já cadastrado',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const userData = {
      userId: uuidv4(),
      email,
      name,
      password: hashedPassword,
      authProvider: 'email',
      createdAt: new Date().toISOString(),
    };

    const result = await createOrUpdateUser(userData);

    const token = generateToken(result.user);

    res.json({
      success: true,
      user: publicUser(result.user),
      token,
    });
  } catch (error) {
    console.error('Erro no registro:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao criar conta',
    });
  }
});

router.get('/me', async (req, res) => {
  const payload = verifyRequestToken(req);
  if (!payload) {
    return res.status(401).json({
      success: false,
      message: 'Sessão inválida ou expirada',
    });
  }

  try {
    const user = await getUserById(payload.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não encontrado',
      });
    }

    res.json({
      success: true,
      user: publicUser(user),
    });
  } catch (error) {
    console.error('Erro ao buscar usuário:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar usuário',
    });
  }
});

router.delete('/account', async (req, res) => {
  const payload = verifyRequestToken(req);
  if (!payload) {
    return res.status(401).json({
      success: false,
      message: 'Sessão inválida ou expirada',
    });
  }

  try {
    const supabase = getSupabase();

    const { error: eventsError } = await supabase
      .from('events')
      .delete()
      .eq('user_id', payload.userId);
    if (eventsError) throw eventsError;

    const { error: classesError } = await supabase
      .from('classes')
      .delete()
      .eq('user_id', payload.userId);
    if (classesError) throw classesError;

    const { error: userError } = await supabase
      .from('users')
      .delete()
      .eq('id', payload.userId);
    if (userError) throw userError;

    res.json({ success: true });
  } catch (error) {
    console.error('Erro ao remover conta:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao remover conta',
    });
  }
});

module.exports = router;
