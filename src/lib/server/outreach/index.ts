import type { Problem } from '#lib/constants.js';
import { badThreshold, getSettings } from '../settings.js';
import { DEFAULT_TEMPLATES, render, templateVars, type LeadForText, type Studio, type TemplateKey } from './templates.js';

export function studio(): Studio {
	const s = getSettings();
	return {
		studio_name: s.studio_name,
		studio_site: s.studio_site,
		sender_name: s.sender_name,
		sender_contacts: s.sender_contacts,
		offer: s.offer
	};
}

/** Шаблон из настроек или стандартный, если не задан. */
export function template(key: TemplateKey): string {
	return getSettings()[key].trim() || DEFAULT_TEMPLATES[key];
}

/** Готовые тексты обращения к лиду. */
export function outreachTexts(lead: LeadForText, problems: Problem[]) {
	const vars = templateVars(lead, problems, studio(), badThreshold());
	return {
		subject: render(template('tpl_subject'), vars),
		email: render(template('tpl_email'), vars),
		message: render(template('tpl_message'), vars),
		call: render(template('tpl_call'), vars)
	};
}
