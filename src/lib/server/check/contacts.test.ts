import { describe, expect, it } from 'vitest';
import { bestEmail, contactsPageUrl, extractContacts, mergeContacts, socialLink } from './contacts.js';

describe('контакты с сайта', () => {
	it('почты, телефоны и соцсети из ссылок и текста', () => {
		const c = extractContacts(
			[
				{ href: 'mailto:Info@Zub.ru?subject=Запись', text: 'Написать' },
				{ href: 'tel:+78432000000', text: '' },
				{ href: 'https://vk.com/zub_kzn/', text: 'ВК' },
				{ href: 'https://vk.com/share.php?url=x', text: 'Поделиться' },
				{ href: 'https://api.whatsapp.com/send?phone=79001112233', text: '' },
				{ href: 'https://t.me/zubkzn', text: '' }
			],
			'Звоните 8 (843) 200-00-00 или +7 917 111-22-33, почта admin@zub.ru, logo@2x.png, user@example.com'
		);
		expect(c.emails).toEqual(['info@zub.ru', 'admin@zub.ru']);
		expect(c.phones).toEqual(['+7 (843) 200-00-00', '+7 (917) 111-22-33']);
		expect(c.socials).toEqual(['https://vk.com/zub_kzn', 'https://wa.me/79001112233', 'https://t.me/zubkzn']);
	});

	it('не путает номера с другими числами', () => {
		expect(extractContacts([], 'ИНН 1655123456, ОГРН 1171690012345, 2008-2024').phones).toEqual([]);
	});

	it('ссылки на соцсети', () => {
		expect(socialLink('https://m.vk.com/club123')).toBe('https://vk.com/club123');
		expect(socialLink('https://vk.com/')).toBe('');
		expect(socialLink('https://example.ru/vk')).toBe('');
	});

	it('страница контактов только на своём сайте', () => {
		const links = [
			{ href: 'https://other.ru/contacts', text: 'Контакты' },
			{ href: 'https://zub.ru/#top', text: 'Наверх' },
			{ href: 'https://zub.ru/kontakty/', text: 'Контакты' }
		];
		expect(contactsPageUrl(links, 'https://zub.ru/')).toBe('https://zub.ru/kontakty/');
		expect(contactsPageUrl([{ href: 'https://zub.ru/', text: 'Контакты' }], 'https://zub.ru/')).toBe('');
	});

	it('склейка и выбор почты', () => {
		const m = mergeContacts(
			{ emails: ['a@zub.ru'], phones: ['+7 (843) 200-00-00'], socials: [] },
			{ emails: ['a@zub.ru', 'b@mail.ru'], phones: ['+7 (843) 200-00-00'], socials: ['https://t.me/z'] }
		);
		expect(m).toEqual({ emails: ['a@zub.ru', 'b@mail.ru'], phones: ['+7 (843) 200-00-00'], socials: ['https://t.me/z'] });
		expect(bestEmail(['x@mail.ru', 'clinic@zub.ru'], 'https://www.zub.ru')).toBe('clinic@zub.ru');
		expect(bestEmail([], 'https://zub.ru')).toBe('');
	});
});
