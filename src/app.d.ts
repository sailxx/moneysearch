// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface Locals {
			/** null — не вошёл. local — открыто прямо с этого ПК, без туннеля. */
			user: { email: string; local: boolean } | null;
		}
	}
}

export {};
