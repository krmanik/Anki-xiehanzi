/**
 * The Firebase web app this site syncs Learn progress with (Firebase console →
 * Project settings → Your apps → Config). These values are not secrets: they
 * name the project, and `firestore.rules` decides who may read what. Left
 * empty, the site has no sync and never loads Firebase.
 */
export const firebaseConfig = {
	apiKey: 'AIzaSyBfEkqNBZYvq7D-kJkZ5N4q1s0ANh7FyQs',
	authDomain: 'anki-xiehanzi.firebaseapp.com',
	projectId: 'anki-xiehanzi',
	appId: '1:734727904815:web:8fc62317f5a957698130da'
};

export const SYNC_READY = !!firebaseConfig.apiKey;
