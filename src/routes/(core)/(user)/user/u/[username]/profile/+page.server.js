import { redirect } from '@sveltejs/kit';

import { fetchUserDescription } from '$lib/queries.ts';
import { createUser } from '$lib/utils/factories.ts';
import { permissions } from '$lib/utils/consts.ts';

export async function load({ cookies, params, parent, request }) {
	const rv = {
		userDescription: undefined
	};
	const sessionCookie = cookies.get('session');
	// If no cookies -> anonymous user -> cannot access the resource
	if (sessionCookie === undefined) {
		redirect(307, '/');
		return rv;
	}
	const data = await parent();
	const currentUser = createUser(data.userData);
	let username = params['username'];
	// If the logged user isn't the same as the requested user and is not an admin -> cannot access the resource
	if (currentUser['username'] !== username && !currentUser.can(permissions.ADMIN)) {
		redirect(307, '/');
		return rv;
	}
	const clientSessionCookie = 'session=' + sessionCookie;
	const clientUserAgent = request.headers.get('user-agent');
	rv.userDescription = await fetchUserDescription(username, {
		headers: {
			'Cookie': clientSessionCookie,
			'User-Agent': clientUserAgent
		}
	});
	return rv;
}
