'use strict';
/**
 * 认证与口令
 * 优先用 bcryptjs（真 bcrypt，$2b$ 格式）；
 * 没装依赖时自动降级到 Node 内置 scrypt（等效强度，零依赖）。
 */
const crypto = require('crypto');

let bcrypt = null;
try { bcrypt = require('bcryptjs'); } catch (e) { bcrypt = null; }

const BCRYPT_ROUNDS = 10;

// ---------------- 口令 ----------------
function hashPassword(password) {
  if (bcrypt) {
    return Promise.resolve(bcrypt.hashSync(password, BCRYPT_ROUNDS));
  }
  // 降级：scrypt$N$r$p$salt$hash
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    const N = 16384, r = 8, p = 1;
    crypto.scrypt(password, salt, 64, { N, r, p }, (err, key) => {
      if (err) return reject(err);
      resolve(`scrypt$${N}$${r}$${p}$${salt}$${key.toString('hex')}`);
    });
  });
}

function verifyPassword(password, stored) {
  if (!stored) return Promise.resolve(false);

  if (stored.startsWith('$2')) {
    if (!bcrypt) return Promise.resolve(false);
    return Promise.resolve(bcrypt.compareSync(password, stored));
  }

  if (stored.startsWith('scrypt$')) {
    const [, N, r, p, salt, hash] = stored.split('$');
    return new Promise((resolve) => {
      crypto.scrypt(password, salt, 64, { N: +N, r: +r, p: +p }, (err, key) => {
        if (err) return resolve(false);
        const a = Buffer.from(hash, 'hex');
        resolve(a.length === key.length && crypto.timingSafeEqual(a, key));
      });
    });
  }

  return Promise.resolve(false);
}

function algoName() {
  return bcrypt ? 'bcrypt($2b$)' : 'scrypt';
}

// ---------------- 会话 ----------------
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 天

function newToken() {
  return crypto.randomBytes(32).toString('hex');
}

function newShareCode() {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'; // 去掉易混淆的 i l o 0 1
  let s = '';
  const buf = crypto.randomBytes(8);
  for (let i = 0; i < 8; i++) s += alphabet[buf[i] % alphabet.length];
  return s;
}

function purgeExpiredSessions(db) {
  const now = Date.now();
  const before = db.sessions.length;
  db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
  return before - db.sessions.length;
}

function findUserByToken(db, token) {
  if (!token) return null;
  const session = db.sessions.find((s) => s.token === token);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) return null;
  return db.users.find((u) => u.id === session.userId) || null;
}

// ---------------- 校验 ----------------
const USERNAME_RE = /^[A-Za-z0-9]{4,20}$/;
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

function validateUsername(name) {
  const v = String(name || '').trim();
  if (!v) return '用户名不能为空';
  if (v.length < 4 || v.length > 20) return '用户名要 4-20 个字符';
  if (!/^[A-Za-z0-9]+$/.test(v)) return '用户名只能由字母和数字组成';
  if (!/[A-Za-z]/.test(v)) return '用户名里至少要有字母';
  if (!/\d/.test(v)) return '用户名里至少要有数字';
  return null;
}

function validatePassword(pwd) {
  const v = String(pwd || '');
  if (!v) return '密码不能为空';
  if (v.length < 8) return '密码至少 8 位';
  if (!/[A-Za-z]/.test(v)) return '密码里至少要有字母';
  if (!/\d/.test(v)) return '密码里至少要有数字';
  return null;
}

function maskUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt || null,
    shared: !!u.shared,
    sharedAt: u.sharedAt || null,
    pushEarly: !!u.pushEarly,
    shareCode: u.shareCode,
  };
}

module.exports = {
  hashPassword, verifyPassword, algoName,
  newToken, newShareCode, purgeExpiredSessions, findUserByToken,
  validateUsername, validatePassword, maskUser,
  USERNAME_RE, PASSWORD_RE, SESSION_TTL_MS, BCRYPT_ROUNDS,
  hasBcrypt: !!bcrypt,
};
