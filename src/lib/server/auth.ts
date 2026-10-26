import { randomBytes } from 'node:crypto';
import type { RequestEvent } from '@sveltejs/kit';
import { db, now } from './db.js';
import { getSettings } from './settings.js';

export const SESSION_COOKIE = 'ms_session';
const SESSION_TTL = 30 * 24 * 60 * 60 * 1000;

/** Заголовки, которые ставят прокси и Cloudflare Tunnel: такой запрос пришёл снаружи. */
const PROXY_HEADERS = ['cf-connecting-ip', 'x-forwarded-for', 'x-real-ip', 'forwarded'];

/**
 * Запрос с этого же ПК напрямую, не через туннель. Таким пускаем без входа:
 * так сервисом можно пользоваться ещё до настройки Google.
 */
export function isLocalRequest(event: RequestEvent): boolean {
	if (PROXY_HEADERS.some((h) => event.request.headers.has(h))) return false;
	// Сайт, который проверяет браузер сервиса, может через подмену DNS (DNS rebinding) обратиться к 127.0.0.1:
	// IP тогда локальный, но в Host стоит чужое имя. Без входа пускаем только по localhost / 127.0.0.1 / [::1]
	if (!['localhost', '127.0.0.1', '::1'].includes(hostOf(event))) return false;
	let ip = '';
	try {
		ip = event.getClientAddress();
	} catch {
		return false;
	}
	return isLoopback(ip);
}

const isLoopback = (ip: string) => ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';

/** Имя из заголовка Host без порта и скобок IPv6, в нижнем регистре. */
function hostOf(event: RequestEvent): string {
	return (event.request.headers.get('host') ?? '')
		.replace(/:\d+$/, '')
		.replace(/^\[|\]$/g, '')
		.toLowerCase();
}

/**
 * Запрос с вашего устройства через `tailscale serve`: Tailscale сам подставляет логин владельца
 * устройства в заголовок и вырезает его из чужих запросов. Сервер слушает только 127.0.0.1,
 * поэтому подделать заголовок может лишь программа на этом же ПК — а ей и так открыт доступ.
 */
export function tailscaleUser(event: RequestEvent): string | null {
	const login = event.request.headers.get('tailscale-user-login');
	if (!login || event.request.headers.has('cf-connecting-ip')) return null;
	// Заголовок настоящий только у запросов через tailscale serve, где Host — имя устройства в *.ts.net;
	// страница чужого сайта через DNS rebinding может поставить такой заголовок сама, но Host у неё другой
	if (!hostOf(event).endsWith('.ts.net')) return null;
	try {
		return isLoopback(event.getClientAddress()) ? login.toLowerCase() : null;
	} catch {
		return null;
	}
}

export function createSession(email: string): string {
	const id = randomBytes(32).toString('base64url');
	db().prepare('DELETE FROM sessions WHERE expires_at < ?').run(now());
	db().prepare('INSERT INTO sessions (id, email, expires_at) VALUES (?, ?, ?)').run(id, email, now() + SESSION_TTL);
	return id;
}

export function getSession(id: string): { email: string } | null {
	const row = db().prepare('SELECT email, expires_at FROM sessions WHERE id = ?').get(id) as
		| { email: string; expires_at: number }
		| undefined;
	if (!row || row.expires_at < now()) return null;
	return { email: row.email };
}

export function deleteSession(id: string) {
	db().prepare('DELETE FROM sessions WHERE id = ?').run(id);
}

export function sessionCookieOptions(event: RequestEvent) {
	return {
		path: '/',
		httpOnly: true,
		sameSite: 'lax' as const,
		secure: event.url.protocol === 'https:',
		maxAge: SESSION_TTL / 1000
	};
}

// ---------- Google OAuth ----------

export function googleConfig() {
	const s = getSettings();
	return {
		clientId: s.google_client_id,
		clientSecret: s.google_client_secret,
		allowed: s.allowed_email
			.split(/[\s,;]+/)
			.map((e) => e.toLowerCase())
			.filter(Boolean),
		publicUrl: s.public_url.replace(/\/+$/, '')
	};
}

export const googleReady = () => {
	const g = googleConfig();
	return Boolean(g.clientId && g.clientSecret && g.allowed.length);
};

export function redirectUri(event: RequestEvent): string {
	return (googleConfig().publicUrl || event.url.origin) + '/auth/callback';
}

export function googleAuthUrl(event: RequestEvent, state: string): string {
	const p = new URLSearchParams({
		client_id: googleConfig().clientId,
		redirect_uri: redirectUri(event),
		response_type: 'code',
		scope: 'openid email',
		state,
		prompt: 'select_account'
	});
	return 'https://accounts.google.com/o/oauth2/v2/auth?' + p;
}

/** Меняет код на id_token и достаёт из него почту. */
export async function googleEmail(event: RequestEvent, code: string): Promise<string> {
	const g = googleConfig();
	const r = await fetch('https://oauth2.googleapis.com/token', {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			code,
			client_id: g.clientId,
			client_secret: g.clientSecret,
			redirect_uri: redirectUri(event),
			grant_type: 'authorization_code'
		})
	});
	const j = (await r.json()) as { id_token?: string; error_description?: string; error?: string };
	if (!r.ok || !j.id_token) throw new Error(j.error_description || j.error || `Google ответил ${r.status}`);
	// Токен получен напрямую от Google по HTTPS, поэтому подпись можно не проверять.
	const payload = JSON.parse(Buffer.from(j.id_token.split('.')[1], 'base64url').toString('utf8')) as {
		email?: string;
		email_verified?: boolean;
	};
	if (!payload.email || !payload.email_verified) throw new Error('Google не подтвердил почту');
	return payload.email.toLowerCase();
}

export function isAllowed(email: string): boolean {
	return googleConfig().allowed.includes(email.toLowerCase());
}
