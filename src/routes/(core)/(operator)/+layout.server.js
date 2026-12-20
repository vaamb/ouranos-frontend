import { redirect } from '@sveltejs/kit';

import { permissions } from '$lib/utils/consts.ts';
import { createUser } from '$lib/utils/factories.ts';

export async function load({ parent }) {
	const data = await parent();
	const currentUser = createUser(data.userData);

	if (!currentUser.can(permissions.OPERATE)) {
		redirect(307, '/');
	}
}
