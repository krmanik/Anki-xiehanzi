/**
 * The Firebase web app this site syncs Learn progress with (Firebase console →
 * Project settings → Your apps → Config). These values are not secrets: they
 * name the project, and `firestore.rules` decides who may read what. Left
 * empty, the site has no sync and never loads Firebase.
 */
export const firebaseConfig = {
	apiKey: '',
	authDomain: '',
	projectId: '',
	appId: ''
};

export const SYNC_READY = !!firebaseConfig.apiKey;
